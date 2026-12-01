import { createContext, useContext } from "react";

export type LiveChannel = "game" | "sim";

export interface AnnouncerApi {
  announce(message: string, channel?: LiveChannel): void;
}

export const AnnouncerContext = createContext<AnnouncerApi | null>(null);

export function useAnnouncer(): AnnouncerApi {
  const ctx = useContext(AnnouncerContext);
  if (!ctx) throw new Error("useAnnouncer must be used inside <AnnouncerProvider>");
  return ctx;
}
