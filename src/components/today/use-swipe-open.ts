"use client";

import { useRef, useState } from "react";

/** How far a finger must slide sideways to open or close a row. */
const SWIPE_PX = 30;

/**
 * Swipe left on touch to open a row's actions, right to close them. Mouse
 * users get the actions on hover instead (see .row-remove in globals.css).
 */
export function useSwipeOpen() {
  const [open, setOpen] = useState(false);
  const startX = useRef<number | null>(null);
  const handlers = {
    onPointerDown: (event: React.PointerEvent) => {
      if (event.pointerType !== "mouse") startX.current = event.clientX;
    },
    onPointerUp: (event: React.PointerEvent) => {
      if (startX.current === null) return;
      const dx = event.clientX - startX.current;
      startX.current = null;
      if (dx < -SWIPE_PX) setOpen(true);
      else if (dx > SWIPE_PX) setOpen(false);
    },
    onPointerCancel: () => {
      startX.current = null;
    },
  };
  return { open, handlers };
}
