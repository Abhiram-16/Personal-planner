"use client";

import { useEffect, useRef } from "react";

/**
 * A modal dialog that opens when mounted. The browser keeps focus inside it,
 * Escape closes it, and so does a click on the dimmed page around it.
 */
export function Modal({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="m-auto mt-[12vh] w-[min(36rem,calc(100%-24px))] rounded-[22px] bg-card p-0 text-ink shadow-[0_30px_80px_-30px_rgb(0_0_0/0.5)] backdrop:bg-[rgb(20_17_16/0.45)] backdrop:backdrop-blur-[2px]"
    >
      <div className="p-4">{children}</div>
    </dialog>
  );
}
