"use client";

import { useEffect } from "react";

export type ToastMessage = { id: number; text: string; undo?: () => void };

const SHOW_FOR_MS = 5000;

/** A short message at the bottom of the screen, with Undo when the change can be reversed. */
export function UndoToast({
  message,
  onClose,
}: {
  message: ToastMessage | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onClose, SHOW_FOR_MS);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-30 lg:bottom-6 flex justify-center px-4"
    >
      {message && (
        <div className="toast-in pointer-events-auto flex max-w-full items-center gap-3.5 rounded-[14px] bg-ink py-2.5 pr-2.5 pl-4 font-semibold text-bg shadow-lg">
          <span className="truncate">{message.text}</span>
          {message.undo && (
            <button
              type="button"
              className="h-11 flex-none rounded-[10px] bg-acc px-3.5 font-bold text-[#1d1a17]"
              onClick={() => {
                message.undo?.();
                onClose();
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
