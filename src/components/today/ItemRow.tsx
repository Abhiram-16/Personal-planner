"use client";

import { useRef, useState } from "react";
import { inkOn } from "@/lib/colors";
import type { DayItem } from "@/server/domain/day";
import { Icon } from "@/components/icons";

const isUnsaved = (item: DayItem) => item.id.startsWith("new-");
/** How far a finger must slide sideways to open or close a row. */
const SWIPE_PX = 30;

/**
 * One habit or task: a round tick in the area colour and the title. A task
 * row shows Remove at its right end on hover or keyboard focus, or after a
 * swipe left on touch (swipe right hides it). Nothing slides, so the tick
 * always stays where it is.
 */
export function ItemRow({
  item,
  color,
  pop,
  onTick,
  onRemove,
}: {
  item: DayItem;
  color: string;
  pop: boolean;
  onTick: (item: DayItem) => void;
  onRemove: (item: DayItem) => void;
}) {
  const unsaved = isUnsaved(item);
  const task = item.kind === "task";
  const [open, setOpen] = useState(false);
  const startX = useRef<number | null>(null);

  const swipe = task
    ? {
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
      }
    : {};

  return (
    <li className={`rounded-2xl${task ? " row-wrap" : ""}`} data-open={task ? open : undefined}>
      <div
        className="row-item flex min-h-[54px] items-center gap-3 rounded-2xl px-2 py-1"
        {...swipe}
      >
        <button
          type="button"
          className={`tick${pop ? " tick-pop" : ""}`}
          style={{ "--c": color, "--check": inkOn(color) } as React.CSSProperties}
          aria-pressed={item.done}
          aria-label={item.title}
          disabled={unsaved}
          onClick={() => onTick(item)}
        />
        <span className={`min-w-0 flex-1 font-semibold ${item.done ? "text-mute" : ""}`}>
          <span className={item.done ? "line-through decoration-mute/55 decoration-[1.5px]" : ""}>
            {item.title}
          </span>
          {task && (
            <small className="block text-[13px] font-medium text-mute">
              {unsaved ? "Saving…" : "Task for today"}
            </small>
          )}
        </span>
        {task && (
          <button
            type="button"
            className="row-remove grid size-11 flex-none place-items-center rounded-xl bg-card2 text-mute hover:text-ink disabled:opacity-40"
            aria-label={`Remove ${item.title}`}
            disabled={unsaved}
            onClick={() => onRemove(item)}
          >
            <Icon name="trash" />
          </button>
        )}
      </div>
    </li>
  );
}
