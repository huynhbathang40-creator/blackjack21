import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  initialRoundState,
  needsReshuffle,
  roundReducer,
  type GameEvent,
  type PlayAction,
  type RoundState,
} from "../../engine";
import { anyJson, loadJson, saveJson, STORAGE_KEYS } from "../../lib/storage";
import { formatUnits } from "../../lib/format";
import { describeTransition } from "../game/announce";
import { parseBankroll, START_BANKROLL, EMPTY_STATS, type SessionStats } from "../game/bankrollModel";
import { coachFor, hintFor, INSURANCE_HINT, type Coach, type Hint } from "../game/coach";
import {
  commitRound,
  decksLeftDisplay,
  displayRunningCount,
  displayTrueCount,
  freshBook,
  midRoundReset,
  signed,
  type CountBook,
} from "../game/countBook";
import { actionReason, chipReason, chipStack, MAX_BET, type TableAction } from "../game/reasons";
import { TIMING } from "../motion/presets";
import { rulesEqual } from "./settingsModel";
import { useAnnouncer } from "./useAnnouncer";
import { useMotionPrefs } from "./useMotionPrefs";
import { useSettings } from "./useSettings";
import { useLatest } from "./useLatest";
import { useShoe } from "./useShoe";

export const OFFLINE_COPY = "Card server unavailable. Playing with a built-in shoe; everything else works the same.";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export type PeekCue = "checking" | "clear" | null;

/**
 * The Play table: round reducer + shoe + count + bankroll + hint/coach + pacing (overview §4).
 * The reducer moves instantly; this hook only adds Juniper's pacing between dealer draws,
 * the peek label, the reshuffle notice and the announcements.
 */
export function useRound(opts: { readonly paused: boolean }) {
  const { settings, update } = useSettings();
  const prefs = useMotionPrefs();
  const { announce } = useAnnouncer();

  // ---- Toast (MI-13), once per session ---------------------------------------------
  const [toast, setToast] = useState<string | null>(null);
  const toastShown = useRef(false);
  const onFallback = useCallback(() => {
    if (toastShown.current) return;
    toastShown.current = true;
    setToast(OFFLINE_COPY);
    announce(OFFLINE_COPY);
  }, [announce]);
  const { manager, info: shoe } = useShoe(settings.rules.decks, onFallback);

  // ---- Round state (ref-backed so async sequences see the latest state) -----------
  const [saved] = useState(() => parseBankroll(loadJson(STORAGE_KEYS.bankroll, anyJson, null)));
  const [state, setState] = useState<RoundState>(() => initialRoundState(settings.rules, saved.bankroll, 1));
  const ref = useRef(state);
  const [betDraft, setBetDraft] = useState(() => Math.min(saved.bet, MAX_BET));
  const betHistory = useRef<number[]>([]);
  const [betNote, setBetNote] = useState<string | null>(null);
  const [stats, setStats] = useState<SessionStats>(saved.stats);
  const [book, setBookState] = useState<CountBook>(() => freshBook(state));
  const bookRef = useRef(book);
  const setBook = useCallback((b: CountBook) => {
    bookRef.current = b;
    setBookState(b);
  }, []);

  const [hint, setHint] = useState<Hint | null>(null);
  const [coach, setCoach] = useState<Coach | null>(null);
  const [reasonFlash, setReasonFlash] = useState<{ text: string; key: number } | null>(null);
  const [peek, setPeek] = useState<PeekCue>(null);
  const [peekLock, setPeekLock] = useState(false);
  const [drawingSlow, setDrawingSlow] = useState(false);
  const [reshuffling, setReshuffling] = useState(false);
  const [newShoeLabel, setNewShoeLabel] = useState(false);
  const [cutCardReached, setCutCardReached] = useState(false);
  const [celebrate, setCelebrate] = useState<number | null>(null); // hand id
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const pendingNewShoe = useRef(false);
  const inFlight = useRef(false);
  const dealBusy = useRef(false);
  const skipDealer = useRef(false);
  const pausedRef = useLatest(opts.paused);
  const prefsRef = useLatest(prefs);
  const settingsRef = useLatest(settings);
  const betDraftRef = useLatest(betDraft);
  const statsRef = useLatest(stats);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  // ---- Persistence --------------------------------------------------------------------
  const persist = useCallback((bankroll: number | null, bet: number, s: SessionStats) => {
    saveJson(STORAGE_KEYS.bankroll, { bankroll: bankroll ?? START_BANKROLL, bet, stats: s });
  }, []);
  useEffect(() => {
    // Bet and stats changes between rounds. The bankroll itself is written only between rounds,
    // so a reload mid-round restores the pre-deal bankroll.
    const s = ref.current;
    if (s.phase === "betting" || s.phase === "roundOver") persist(s.bankroll, betDraft, stats);
  }, [betDraft, stats, persist]);

  // ---- Transitions ----------------------------------------------------------------------
  const onTransition = useCallback(
    (prev: RoundState, next: RoundState) => {
      const msg = describeTransition(prev, next);
      if (msg) announce(msg);
      const k = prefsRef.current;

      // Peek cue (MI-02a): label while the dealer checks, then "No dealer blackjack".
      if (!prev.dealer.peeked && next.dealer.peeked && next.phase === "playerTurn") {
        const dealMs = k.instant ? 0 : k.reduced ? 300 : (TIMING.dealStagger * 3 + TIMING.dealTravel) * k.k;
        const checkMs = k.instant ? 0 : TIMING.peekLabel * (k.reduced ? 1 : k.k);
        setPeek("checking");
        setPeekLock(checkMs + dealMs > 0);
        later(dealMs + checkMs, () => {
          setPeekLock(false);
          setPeek("clear");
          later(Math.max(TIMING.peekClear, TIMING.peekClear * k.k), () => setPeek((p) => (p === "clear" ? null : p)));
        });
      }

      // Hint for the next decision.
      setHint(settingsRef.current.hint ? hintFor(next) : null);

      // Round finished.
      if (next.phase === "roundOver" && prev.phase !== "roundOver") {
        skipDealer.current = false;
        const committed = commitRound(bookRef.current, next);
        setBook(committed);
        const r = next.result!;
        setStats((st) => ({ ...st, rounds: st.rounds + 1, net: st.net + r.net }));
        const bj = r.hands.find((h) => h.outcome === "blackjack" && h.net > 0);
        if (bj) {
          setCelebrate(bj.handId);
          const ms = TIMING.celebration * (k.instant || k.reduced ? 0 : k.k);
          later(Math.max(ms, 0), () => setCelebrate(null));
        }
        const bankroll = next.bankroll ?? 0;
        setBetDraft((b) => {
          if (b > bankroll && bankroll >= 1) {
            setBetNote(`Bet lowered to your ${formatUnits(bankroll)}`);
            return bankroll;
          }
          return b;
        });
        if (bankroll < 1) announce("You're out of units. It's only practice. Reset bankroll to keep playing.");
        if (settingsRef.current.count) {
          const rc = committed.committed;
          const rem = manager.current.remaining();
          announce(`Running count ${signed(rc)}, true count ${signed(displayTrueCount(rc, rem))}, ${decksLeftDisplay(rem)} decks left.`);
        }
      }
      if (next.phase === "roundOver" || prev.phase !== next.phase) {
        // Persist when the bankroll changes hands (round over).
        if (next.phase === "roundOver") persist(next.bankroll, betDraftRef.current, statsRef.current);
      }
    },
    [announce, later, manager, persist, prefsRef, settingsRef, betDraftRef, statsRef, setBook],
  );


  const dispatch = useCallback(
    (event: GameEvent): RoundState => {
      const prev = ref.current;
      const next = roundReducer(prev, event);
      ref.current = next;
      setState(next);
      if (next !== prev && !next.lastError) onTransition(prev, next);
      return next;
    },
    [onTransition],
  );

  // Hint follows the toggle immediately (F3).
  useEffect(() => {
    setHint(settings.hint ? hintFor(ref.current) : null);
    if (!settings.hint) setCoach(null);
  }, [settings.hint]);

  // ---- Draw loop ------------------------------------------------------------------------
  useEffect(() => {
    const pd = state.pendingDraw;
    if (!pd || inFlight.current) return;
    inFlight.current = true;
    const roundAtStart = state.roundNumber;
    void (async () => {
      try {
        if (pd.target === "dealer") {
          const p = prefsRef.current;
          const first = ref.current.dealer.cards.length === 2;
          const normal = first ? TIMING.holePause + TIMING.flip : TIMING.dealerGap;
          const ms = p.instant ? 0 : p.reduced ? TIMING.reducedDealerGap : normal * p.k;
          const until = performance.now() + ms;
          while (performance.now() < until && !skipDealer.current) await sleep(Math.min(50, until - performance.now()));
          while (pausedRef.current) await sleep(100);
        }
        const slow = setTimeout(() => setDrawingSlow(true), TIMING.skeletonAfter);
        const genBefore = manager.generation();
        const before = ref.current;
        let cards;
        try {
          cards = await manager.draw(pd.count);
        } finally {
          clearTimeout(slow);
          setDrawingSlow(false);
        }
        inFlight.current = false;
        const now = ref.current;
        if (now.pendingDraw !== pd || now.roundNumber !== roundAtStart) return; // stale
        if (manager.generation() !== genBefore && pd.target !== "initial") {
          const source = manager.current.source;
          setBook(midRoundReset(before, source));
          announce(
            source === "local"
              ? "The shoe ran out mid-round, so the discards were shuffled. The count restarts from the cards on the table."
              : "The shoe ran out mid-round, so a new shoe was shuffled. Count reset to zero.",
          );
        } else if (manager.generation() !== genBefore) {
          setBook({ ...freshBook(before), committedRound: -1 });
        }
        dispatch({ type: "CARDS_DRAWN", cards });
        setError(null);
        const sh = manager.current;
        if (needsReshuffle(sh.remaining(), sh.totalCards, ref.current.rules.penetration)) {
          setCutCardReached((was) => {
            if (!was) announce("Cut card reached. Shuffling after this round.");
            return true;
          });
        }
      } catch (e) {
        inFlight.current = false;
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, [state.pendingDraw, state.roundNumber, retryTick, dispatch, manager, announce, prefsRef, pausedRef, setBook]);

  // Dealer turn is skippable with any key/click (jumps to the final state).
  useEffect(() => {
    if (state.phase !== "dealerTurn") return;
    const skip = () => {
      skipDealer.current = true;
    };
    window.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip);
    return () => {
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [state.phase]);

  // ---- Derived --------------------------------------------------------------------------
  const runningCount = displayRunningCount(book, state);
  const trueCountValue = displayTrueCount(runningCount, shoe.remaining);
  const busy: string | null = reshuffling
    ? "Shuffling…"
    : peekLock
      ? "Dealer checks for blackjack…"
      : state.pendingDraw
        ? state.phase === "dealing"
          ? "Dealing…"
          : "Drawing a card…"
        : null;
  const reasonOf = useCallback(
    (a: TableAction) => actionReason(state, a, { busy, bet: betDraft }),
    [state, busy, betDraft],
  );

  const flash = useCallback(
    (text: string) => {
      setReasonFlash({ text, key: performance.now() });
      announce(text);
      later(TIMING.reasonFlash, () => setReasonFlash((f) => (f && f.text === text ? null : f)));
    },
    [announce, later],
  );

  // ---- Commands ---------------------------------------------------------------------------
  /** Shows the reshuffle (MI-11) while `work` runs; the count resets to 0. */
  const doReshuffle = useCallback(
    async (work: () => Promise<void>) => {
      setReshuffling(true);
      announce("Shuffling a new shoe. Count reset to zero.");
      const p = prefsRef.current;
      const minShow = p.instant ? 0 : p.reduced ? TIMING.reshuffleMin : Math.max(TIMING.reshuffleMinFast, TIMING.reshuffleMin * p.k);
      await Promise.all([work(), sleep(minShow)]);
      setBook(freshBook(ref.current));
      setCutCardReached(false);
      setReshuffling(false);
      setNewShoeLabel(true);
      later(TIMING.newShoeLabel, () => setNewShoeLabel(false));
    },
    [announce, later, prefsRef, setBook],
  );

  const deal = useCallback(async () => {
    if (dealBusy.current) return;
    const reason = actionReason(ref.current, "DEAL", { busy, bet: betDraftRef.current });
    if (reason) {
      flash(reason);
      return;
    }
    dealBusy.current = true;
    setCelebrate(null);
    setCoach(null);
    setBetNote(null);
    try {
      if (ref.current.phase === "roundOver") dispatch({ type: "NEXT_ROUND" });
      const rules = settingsRef.current.rules;
      const fresh = pendingNewShoe.current;
      pendingNewShoe.current = false;
      // Shared between-rounds helper (BUG-001): cut card, emergency reshuffle last round, deck change.
      if (manager.needsShuffle(rules.decks, fresh, rules.penetration)) {
        await doReshuffle(() => manager.prepareRound(rules.decks, fresh, rules.penetration));
      } else {
        await manager.prepareRound(rules.decks, false, rules.penetration); // marks the round start
      }
      if (!rulesEqual(ref.current.rules, rules)) dispatch({ type: "SET_RULES", rules });
      const bankroll = ref.current.bankroll ?? Infinity;
      const bet = Math.max(1, Math.min(betDraftRef.current, bankroll, MAX_BET));
      dispatch({ type: "PLACE_BET", amount: bet });
      dispatch({ type: "DEAL" });
      if (!settingsRef.current.firstRunDone) update({ firstRunDone: true });
    } finally {
      dealBusy.current = false;
    }
  }, [busy, dispatch, doReshuffle, flash, manager, update, betDraftRef, settingsRef]);

  const act = useCallback(
    (action: PlayAction) => {
      const s = ref.current;
      const reason = actionReason(s, action, { busy, bet: betDraftRef.current });
      if (reason) {
        flash(reason);
        return;
      }
      const h = hintFor(s);
      if (h) {
        const c = coachFor(s, action, h);
        setStats((st) => ({ ...st, decisions: st.decisions + 1, matched: st.matched + (c.kind === "match" ? 1 : 0) }));
        if (settingsRef.current.hint) {
          setCoach(c);
          announce(c.kind === "match" ? "Matches basic strategy." : c.text);
          if (c.kind === "match") {
            const at = c;
            later(TIMING.coachMatchFade, () => setCoach((cur) => (cur === at ? null : cur)));
          }
        }
      }
      dispatch({ type: action });
    },
    [announce, busy, dispatch, flash, later, betDraftRef, settingsRef],
  );

  const insurance = useCallback(
    (take: boolean) => {
      const s = ref.current;
      const a = take ? "TAKE_INSURANCE" : "DECLINE_INSURANCE";
      const reason = actionReason(s, a, { busy, bet: betDraftRef.current });
      if (reason) {
        flash(reason);
        return;
      }
      setStats((st) => ({ ...st, decisions: st.decisions + 1, matched: st.matched + (take ? 0 : 1) }));
      if (settingsRef.current.hint) {
        const c: Coach = take
          ? { kind: "mismatch", text: "You took insurance. Basic strategy declines insurance." }
          : { kind: "match", text: "Matches basic strategy" };
        setCoach(c);
        announce(c.kind === "match" ? "Matches basic strategy." : c.text);
        if (c.kind === "match") later(TIMING.coachMatchFade, () => setCoach((cur) => (cur === c ? null : cur)));
      }
      dispatch({ type: a });
    },
    [announce, busy, dispatch, flash, later, betDraftRef, settingsRef],
  );

  const betLocked = state.phase !== "betting" && state.phase !== "roundOver";
  const bankrollNow = state.bankroll ?? Infinity;

  const addChip = useCallback(
    (value: number) => {
      const r = chipReason(value, betDraftRef.current, bankrollNow, betLocked);
      if (r) {
        flash(r);
        return;
      }
      betHistory.current.push(value);
      setBetNote(null);
      setBetDraft((b) => b + value);
    },
    [bankrollNow, betLocked, flash, betDraftRef],
  );

  const removeChip = useCallback(() => {
    if (betLocked) return;
    setBetDraft((b) => {
      if (b <= 0) return b;
      const last = betHistory.current.pop() ?? chipStack(b).at(-1) ?? b;
      return Math.max(0, b - last);
    });
  }, [betLocked]);

  const clearBet = useCallback(() => {
    if (betLocked) return;
    betHistory.current = [];
    setBetDraft(0);
  }, [betLocked]);

  const resetBankroll = useCallback((): boolean => {
    const s = ref.current;
    if (s.phase !== "betting" && s.phase !== "roundOver") return false;
    dispatch({ type: "SET_BANKROLL", bankroll: START_BANKROLL });
    setStats(EMPTY_STATS);
    setBetDraft((b) => (b < 1 ? 10 : b));
    persist(START_BANKROLL, betDraftRef.current < 1 ? 10 : betDraftRef.current, EMPTY_STATS);
    announce(`Bankroll reset to ${formatUnits(START_BANKROLL)}.`);
    return true;
  }, [announce, dispatch, persist, betDraftRef]);

  const newShoe = useCallback(() => {
    const s = ref.current;
    if ((s.phase === "betting" || s.phase === "roundOver") && !dealBusy.current) {
      void doReshuffle(() => manager.reshuffle(settingsRef.current.rules.decks, true));
    } else {
      pendingNewShoe.current = true;
      announce("A new shoe will be shuffled after this round.");
    }
  }, [announce, doReshuffle, manager, settingsRef]);

  const readCount = useCallback(() => {
    const rem = manager.current.remaining();
    announce(`Running count ${signed(runningCount)}, true count ${signed(displayTrueCount(runningCount, rem))}, ${decksLeftDisplay(rem)} decks left.`);
  }, [announce, manager, runningCount]);

  const insuranceHint = settings.hint && state.phase === "insurance" ? INSURANCE_HINT : null;

  return useMemo(
    () => ({
      state,
      shoe,
      betDraft,
      betNote,
      stats,
      runningCount,
      trueCount: trueCountValue,
      decksLeft: decksLeftDisplay(shoe.remaining),
      hint: settings.hint ? hint : null,
      insuranceHint,
      coach: settings.hint ? coach : null,
      reasonFlash,
      peek,
      busy,
      drawingSlow,
      reshuffling,
      newShoeLabel,
      cutCardReached,
      celebrate,
      error,
      toast,
      dismissToast: () => setToast(null),
      retry: () => setRetryTick((t) => t + 1),
      reasonOf,
      flash,
      deal,
      act,
      insurance,
      addChip,
      removeChip,
      clearBet,
      resetBankroll,
      newShoe,
      readCount,
      tryOnlineAgain: () => manager.tryOnlineAgain(),
      endCelebration: () => setCelebrate(null),
    }),
    [
      state, shoe, betDraft, betNote, stats, runningCount, trueCountValue, settings.hint, hint, insuranceHint, coach,
      reasonFlash, peek, busy, drawingSlow, reshuffling, newShoeLabel, cutCardReached, celebrate, error, toast,
      reasonOf, flash, deal, act, insurance, addChip, removeChip, clearBet, resetBankroll, newShoe, readCount, manager,
    ],
  );
}

export type Game = ReturnType<typeof useRound>;
