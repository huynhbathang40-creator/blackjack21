// In-house PlayingCard (screens.md §5): CSS face always rendered, API image overlaid only once it
// loads, CSS back, 3D flip for the hole card, deal entry from the shoe (top right).
import { motion } from "motion/react";
import { memo, useState } from "react";
import type { Card } from "../../../engine";
import { cn } from "../../../lib/utils";
import { cardName, isRedSuit, rankShort, suitGlyph } from "../../game/cardText";
import { ease, TIMING, type MotionPrefs } from "../../motion/presets";

const BACK_IMAGE = "https://deckofcardsapi.com/static/img/back.png";

function FallbackFace({ card }: { readonly card: Card }) {
  const rank = rankShort(card);
  const suit = suitGlyph(card.suit);
  return (
    <div className="card-face card-fallback" data-suit={isRedSuit(card.suit) ? "red" : "black"} aria-hidden="true">
      <span className="cf-corner">
        {rank}
        <br />
        {suit}
      </span>
      <span className="cf-pip">{suit}</span>
      <span className="cf-corner cf-corner-br">
        {rank}
        <br />
        {suit}
      </span>
    </div>
  );
}

function OverlayImage({ src }: { readonly src: string }) {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  if (state === "error") return null;
  return (
    <img
      src={src}
      alt=""
      width={226}
      height={314}
      decoding="async"
      draggable={false}
      onLoad={() => setState("ok")}
      onError={() => setState("error")}
      style={{ opacity: state === "ok" ? 1 : 0 }}
    />
  );
}

export interface PlayingCardProps {
  readonly card: Card;
  readonly faceDown?: boolean;
  /** Order in the deal sequence (stagger); null = no entry delay. */
  readonly dealOrder?: number | null;
  readonly prefs: MotionPrefs;
  /** Load API images (only when the API shoe is serving; offline uses the CSS faces). */
  readonly images: boolean;
}

export const PlayingCard = memo(function PlayingCard({ card, faceDown = false, dealOrder = null, prefs, images }: PlayingCardProps) {
  const label = faceDown ? "Face-down card" : cardName(card);
  const travel = prefs.instant ? 0 : prefs.reduced ? TIMING.reducedFade / 1000 : (TIMING.dealTravel * prefs.k) / 1000;
  const stagger = prefs.instant ? 0 : prefs.reduced ? 0.05 : (TIMING.dealStagger * prefs.k) / 1000;
  const delay = (dealOrder ?? 0) * stagger;
  const flipDur = prefs.instant ? 0 : prefs.reduced ? TIMING.reducedFade / 1000 : (TIMING.flip * prefs.k) / 1000;
  const flipDelay = prefs.instant || prefs.reduced ? 0 : (TIMING.holePause * prefs.k) / 1000;

  return (
    <motion.div
      className="card card-3d"
      role="img"
      aria-label={label}
      data-testid="card"
      data-face-down={faceDown || undefined}
      initial={
        prefs.instant
          ? false
          : prefs.reduced
            ? { opacity: 0 }
            : { opacity: 0, x: 140, y: -160, rotate: -8 }
      }
      animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
      transition={{ duration: travel, delay, ease: [...ease.standard] }}
    >
      {prefs.reduced || prefs.instant ? (
        <>
          <div className="card-face">
            <FallbackFace card={card} />
            {images && card.image && !faceDown && <OverlayImage src={card.image} />}
          </div>
          <motion.div
            className="card-face card-back-fallback"
            initial={false}
            animate={{ opacity: faceDown ? 1 : 0 }}
            transition={{ duration: flipDur }}
            aria-hidden="true"
          />
        </>
      ) : (
        <motion.div
          className="card-inner"
          initial={false}
          animate={{ rotateY: faceDown ? 180 : 0 }}
          transition={{ duration: flipDur, delay: faceDown ? 0 : flipDelay, ease: [...ease.standard] }}
        >
          <div className="card-face">
            <FallbackFace card={card} />
            {images && card.image && <OverlayImage src={card.image} />}
          </div>
          <div className={cn("card-face card-face-back card-back-fallback")} aria-hidden="true">
            {images && <OverlayImage src={BACK_IMAGE} />}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
});
