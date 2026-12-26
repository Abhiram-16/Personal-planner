"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import { type ToastMessage, UndoToast } from "@/components/today/UndoToast";
import { NewDialog } from "./NewDialog";
import { SearchDialog } from "./SearchDialog";

/** True while focus is somewhere the user types, where single-key shortcuts must not fire. */
function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

const noop = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

/**
 * Search and New in the top bar, with keyboard shortcuts on laptop:
 * ⌘K (Ctrl K) or / opens search, N opens New.
 */
export function Commands() {
  const [open, setOpen] = useState<"search" | "new" | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  // Null on the server and until hydrated: the hint depends on the device.
  const mac = useSyncExternalStore(noop, isMac, () => null);
  const close = useCallback(() => setOpen(null), []);
  const closeToast = useCallback(() => setToast(null), []);
  const added = useCallback((text: string) => setToast({ id: Date.now(), text }), []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen("search");
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (isTyping(event.target) || document.querySelector("dialog[open]")) return;
      if (event.key === "/") {
        event.preventDefault();
        setOpen("search");
      } else if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        setOpen("new");
      }
    }
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const kbd =
    "ml-auto hidden rounded-md border border-current/40 px-1.5 text-[13px] font-semibold opacity-80 lg:inline";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen("search")}
        aria-keyshortcuts={mac ? "Meta+K /" : "Control+K /"}
        className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-[14px] border border-line bg-card px-3 text-mute transition-colors hover:text-ink lg:w-64 lg:justify-start"
      >
        <Icon name="search" />
        <span className="sr-only lg:not-sr-only">Search</span>
        {mac !== null && <span className={kbd}>{mac ? "⌘K" : "Ctrl K"}</span>}
      </button>
      <button
        type="button"
        onClick={() => setOpen("new")}
        aria-keyshortcuts="N"
        className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-[14px] bg-primary px-3 font-bold text-on-primary"
      >
        <Icon name="plus" />
        <span className="sr-only lg:not-sr-only">New</span>
        <span className={kbd}>N</span>
      </button>
      {open === "search" && <SearchDialog onClose={close} />}
      {open === "new" && <NewDialog onClose={close} onAdded={added} />}
      <UndoToast message={toast} onClose={closeToast} />
    </>
  );
}
