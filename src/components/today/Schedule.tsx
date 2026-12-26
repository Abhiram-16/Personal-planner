"use client";

import { Fragment } from "react";
import { inkOn } from "@/lib/colors";
import { formatTime } from "@/lib/dates";
import { nowIndex, schedule } from "@/lib/progress";
import type { DayItem, DayView } from "@/server/domain/day";
import { useNow } from "@/components/use-now";
import { allItems } from "./apply-change";
import { hhmm } from "./TodayHero";

/**
 * The day's timed habits and tasks in time order, each tickable, with a
 * "Now" line on today. Items without a time stay in the lists only.
 */
export function Schedule({
  view,
  isToday,
  onTick,
}: {
  view: DayView;
  isToday: boolean;
  onTick: (item: DayItem) => void;
}) {
  const now = useNow();
  const slots = schedule(allItems(view));
  const nowAt = isToday && now ? nowIndex(slots, hhmm(now)) : null;
  const nowLine = now && (
    <li className="my-1 flex items-center gap-2 text-[13px] font-bold after:h-0.5 after:flex-1 after:rounded-full after:bg-[var(--acc-line)]">
      Now · {formatTime(hhmm(now))}
    </li>
  );

  return (
    <div className="mt-4 border-t border-line pt-3.5">
      <h3 className="mb-1 font-sans text-xs font-bold tracking-[0.08em] text-mute uppercase">
        {isToday ? "Today's schedule" : "Schedule"}
      </h3>
      {slots.length === 0 ? (
        <p className="py-1.5 text-[15px] text-mute">
          Nothing at a set time. Habits and tasks with a time show up here.
        </p>
      ) : (
        <ol className="m-0 list-none p-0">
          {slots.map((item, i) => (
            <Fragment key={item.id}>
              {nowAt === i && nowLine}
              <li className="grid grid-cols-[62px_minmax(0,1fr)] items-center gap-2.5 border-t border-dashed border-line py-1.5 first:border-t-0">
                <span className="text-[13px] font-bold text-mute tabular-nums">
                  {formatTime(item.time)}
                </span>
                <div
                  className="flex min-h-[52px] items-center gap-3 rounded-2xl px-2.5 py-1.5"
                  style={{ background: `color-mix(in srgb, ${item.color} 9%, var(--card))` }}
                >
                  <button
                    type="button"
                    className="tick"
                    style={
                      { "--c": item.color, "--check": inkOn(item.color) } as React.CSSProperties
                    }
                    aria-pressed={item.done}
                    aria-label={`${item.title} at ${formatTime(item.time)}`}
                    disabled={item.id.startsWith("new-")}
                    onClick={() => onTick(item)}
                  />
                  <span className="min-w-0">
                    <b
                      className={`block truncate font-semibold ${item.done ? "text-mute line-through decoration-mute/55" : ""}`}
                    >
                      {item.title}
                    </b>
                    <small className="block text-[13px] text-mute">{item.areaName}</small>
                  </span>
                </div>
              </li>
            </Fragment>
          ))}
          {nowAt === slots.length && nowLine}
        </ol>
      )}
    </div>
  );
}
