import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/**
 * false during prerender and the hydration pass, true afterwards. Lets
 * client-only values (current time, URL query) render without hydration
 * mismatches.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

const MINUTE = 60_000;

function subscribeMinute(cb: () => void) {
  const id = window.setInterval(cb, MINUTE);
  return () => window.clearInterval(id);
}

/** Current time, rounded to the minute; null until hydrated. */
export function useNow(): Date | null {
  const minute = useSyncExternalStore(
    subscribeMinute,
    () => Math.floor(Date.now() / MINUTE),
    () => null,
  );
  return minute === null ? null : new Date(minute * MINUTE);
}

export function withUtm(url: string, campaign: string): string {
  const u = new URL(url);
  u.searchParams.set("utm_source", "pitchbookng.com");
  u.searchParams.set("utm_medium", "venue_page");
  u.searchParams.set("utm_campaign", campaign);
  return u.toString();
}
