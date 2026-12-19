"use client";

import { useSyncExternalStore } from "react";

// The viewer's clock, to the minute. Read in the browser only: the server
// snapshot is null, so nothing time-based is baked into prerendered HTML.

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 15_000);
  return () => clearInterval(id);
}

const getSnapshot = () => Math.floor(Date.now() / 60_000);
const getServerSnapshot = () => null;

/** The current local time, updated each minute, or null before the page is live. */
export function useNow(): Date | null {
  const minute = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return minute === null ? null : new Date(minute * 60_000);
}
