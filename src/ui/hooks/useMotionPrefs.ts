import { useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { SPEED_FACTOR, type MotionPrefs } from "../motion/presets";
import { useSettings } from "./useSettings";

/** Combines the game speed setting with the OS reduced-motion preference. Instant wins over reduced. */
export function useMotionPrefs(): MotionPrefs {
  const { settings } = useSettings();
  const reduced = useReducedMotion() ?? false;
  return useMemo(() => {
    const k = SPEED_FACTOR[settings.speed];
    return { k, reduced, instant: k === 0 };
  }, [settings.speed, reduced]);
}
