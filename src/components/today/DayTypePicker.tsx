"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { DayType } from "@/server/domain/day";
import { Icon } from "@/components/icons";

/**
 * The day-type chip in the hero. It opens a short list (Gym day, Rest day...)
 * and picking one changes which habits apply that day.
 */
export function DayTypePicker({
  current,
  options,
  onPick,
}: {
  current: DayType | null;
  options: DayType[];
  onPick: (dayType: DayType | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();

  // Close on a tap outside or on Escape (which returns focus to the chip).
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (options.length === 0 && !current) return null;

  const pick = (dayType: DayType | null) => {
    setOpen(false);
    button.current?.focus();
    onPick(dayType);
  };
  const row =
    "flex h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left font-semibold hover:bg-card2";

  return (
    <div ref={wrap} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Day type: ${current?.name ?? "none"}. Change`}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex h-11 items-center gap-[7px] rounded-full border border-line bg-card pr-3 pl-3.5 text-sm font-semibold ${current ? "" : "text-mute"}`}
      >
        {current && (
          <span
            className="size-2.5 rounded-full"
            style={{ background: current.color }}
            aria-hidden="true"
          />
        )}
        {current?.name ?? "Set day type"}
        <Icon name="down" className="size-4 text-mute" />
      </button>
      {open && (
        <div
          id={listId}
          role="group"
          aria-label="Day type"
          className="card absolute top-full left-0 z-30 mt-2 w-60 p-1.5"
        >
          {options.map((option) => {
            const chosen = option.id === current?.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={chosen}
                onClick={() => pick(option)}
                className={`${row} ${chosen ? "bg-soft text-soft-ink hover:bg-soft" : ""}`}
              >
                <span
                  className="size-2.5 flex-none rounded-full"
                  style={{ background: option.color }}
                  aria-hidden="true"
                />
                {option.name}
                {chosen && <Icon name="check" className="ml-auto size-[18px]" />}
              </button>
            );
          })}
          {current && (
            <button type="button" onClick={() => pick(null)} className={`${row} text-mute`}>
              <span
                className="size-2.5 flex-none rounded-full border border-mute"
                aria-hidden="true"
              />
              No day type
            </button>
          )}
        </div>
      )}
    </div>
  );
}
