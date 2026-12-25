"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

/** How long typing must pause before a save. */
const DELAY_MS = 800;

/**
 * Saves text a moment after typing stops, and right away when asked (on
 * blur) or when the editor goes away. Only the latest text is ever sent; a
 * failed save keeps it so the next change or blur tries again.
 */
export function useAutosave(save: (text: string) => Promise<void>) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const text = pending.current;
    if (text === null) return;
    pending.current = null;
    setStatus("saving");
    try {
      await saveRef.current(text);
      setStatus(pending.current === null ? "saved" : "saving");
    } catch {
      pending.current ??= text;
      setStatus("error");
    }
  }, []);

  const change = useCallback(
    (text: string) => {
      pending.current = text;
      setStatus("saving");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, DELAY_MS);
    },
    [flush],
  );

  // Save what's left when leaving the day, and warn before closing the tab
  // while something is still unsaved.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (pending.current !== null) event.preventDefault();
    };
    addEventListener("beforeunload", warn);
    return () => {
      removeEventListener("beforeunload", warn);
      void flush();
    };
  }, [flush]);

  return { status, change, flush };
}
