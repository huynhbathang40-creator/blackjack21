import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type LiveChannel = "game" | "sim";

interface AnnouncerApi {
  announce(message: string, channel?: LiveChannel): void;
}

const AnnouncerContext = createContext<AnnouncerApi | null>(null);

/**
 * One polite live region per channel (Juniper: one for the game, one for simulate). Messages
 * posted in the same tick are joined into one announcement, so a burst never floods the reader.
 */
export function AnnouncerProvider({ children }: { readonly children: ReactNode }) {
  const [text, setText] = useState<Record<LiveChannel, string>>({ game: "", sim: "" });
  const buffer = useRef<Record<LiveChannel, string[]>>({ game: [], sim: [] });
  const timer = useRef<Partial<Record<LiveChannel, ReturnType<typeof setTimeout>>>>({});
  const flip = useRef(false);

  useEffect(() => {
    const t = timer.current;
    return () => Object.values(t).forEach((id) => clearTimeout(id));
  }, []);

  const announce = useCallback((message: string, channel: LiveChannel = "game") => {
    if (!message) return;
    buffer.current[channel].push(message);
    if (timer.current[channel] !== undefined) return;
    timer.current[channel] = setTimeout(() => {
      timer.current[channel] = undefined;
      const msg = buffer.current[channel].join(" ");
      buffer.current[channel] = [];
      // A trailing invisible toggle makes a repeated message still count as a change.
      flip.current = !flip.current;
      setText((t) => ({ ...t, [channel]: msg + (flip.current ? "​" : "") }));
    }, 60);
  }, []);

  const api = useMemo(() => ({ announce }), [announce]);
  return (
    <AnnouncerContext.Provider value={api}>
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true" data-testid="live-game">
        {text.game}
      </div>
      <div className="sr-only" aria-live="polite" aria-atomic="true" data-testid="live-sim">
        {text.sim}
      </div>
    </AnnouncerContext.Provider>
  );
}

export function useAnnouncer(): AnnouncerApi {
  const ctx = useContext(AnnouncerContext);
  if (!ctx) throw new Error("useAnnouncer must be used inside <AnnouncerProvider>");
  return ctx;
}
