"use client";

import { formatTime } from "@/lib/dates";
import { upNext } from "@/lib/progress";
import type { DayItem, DayView } from "@/server/domain/day";
import { Icon } from "@/components/icons";
import { useNow } from "@/components/use-now";
import { allItems } from "./apply-change";
import { hhmm } from "./TodayHero";

const LATER_COUNT = 3;

/** A small deck: the next step on top, ready to tick, and what follows it. */
export function UpNext({
  view,
  isToday,
  onTick,
}: {
  view: DayView;
  isToday: boolean;
  onTick: (item: DayItem) => void;
}) {
  const now = useNow();
  // On another day the clock doesn't apply, so items simply run in time order.
  const ordered = upNext(allItems(view), isToday && now ? hhmm(now) : "00:00");
  const [first, ...rest] = ordered;

  return (
    <section className="card p-5" aria-labelledby="up-next-title">
      <div className="mb-3 flex items-center gap-2.5">
        <h2 id="up-next-title" className="text-[17px]">
          Up next
        </h2>
        <span className="text-sm font-semibold text-mute">{ordered.length} open</span>
      </div>

      {first ? (
        <div className="relative pb-4">
          <div className="absolute inset-x-7 -bottom-2 h-10 rounded-[18px] bg-card2 opacity-60" />
          <div className="absolute inset-x-3.5 bottom-0 h-10 rounded-[18px] bg-card2" />
          <div className="relative flex flex-col gap-3 rounded-[20px] border border-line bg-card p-4 shadow-[0_14px_26px_-20px_color-mix(in_srgb,var(--ink)_40%,transparent)]">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex h-[26px] items-center gap-1.5 rounded-full px-2.5 text-[13px] font-bold"
                style={{ background: `color-mix(in srgb, ${first.color} 16%, var(--card))` }}
              >
                <span className="size-2 rounded-full" style={{ background: first.color }} />
                {first.areaName}
              </span>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-mute">
                <Icon name="clock" className="size-4" />
                {first.time ? formatTime(first.time) : "Any time"}
              </span>
            </div>
            <h3 className="text-[19px]">{first.title}</h3>
            <div>
              <button
                type="button"
                className="inline-flex h-11 items-center gap-2 rounded-[14px] bg-soft px-4 font-bold text-soft-ink transition-opacity hover:opacity-90 disabled:opacity-50"
                disabled={first.id.startsWith("new-")}
                onClick={() => onTick(first)}
              >
                <Icon name="check" className="size-[18px]" />
                Mark done
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-mute">Nothing left. Well climbed.</p>
      )}

      {rest.length > 0 && (
        <>
          <p className="mt-5 mb-0.5 text-xs font-bold tracking-[0.08em] text-mute uppercase">
            After that
          </p>
          <ul className="m-0 list-none p-0">
            {rest.slice(0, LATER_COUNT).map((item) => (
              <li
                key={item.id}
                className="flex min-h-[46px] items-center gap-2.5 border-t border-line text-[15px] first:border-t-0"
              >
                <span
                  className="size-2.5 flex-none rounded-full"
                  style={{ background: item.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{item.title}</span>
                <span className="ml-auto flex-none text-sm font-semibold text-mute tabular-nums">
                  {item.time ? formatTime(item.time) : "any time"}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
