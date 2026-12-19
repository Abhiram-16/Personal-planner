"use client";

import Link from "next/link";
import { useEffect } from "react";
import { inkOn } from "@/lib/colors";
import { addDays, formatDay, formatTime } from "@/lib/dates";
import { greeting } from "@/lib/greeting";
import { daySummary, nextStep, percent } from "@/lib/progress";
import { skyAt } from "@/lib/sky";
import { dayHref } from "@/lib/streak";
import type { DayItem, DayView } from "@/server/domain/day";
import { Icon } from "@/components/icons";
import { useNow } from "@/components/use-now";
import { allItems, progress } from "./apply-change";
import { Mountain, type Step } from "./Mountain";
import { Ring } from "./Ring";

const GLASS_INK = "#16252e";
export const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/**
 * The top of Today: the greeting and a summary of the day beside the
 * mountain scene, whose sky follows the clock. The overall progress and the
 * next step sit on the scene in frosted glass.
 */
export function TodayHero({
  view,
  today,
  name,
  streak,
  onTick,
}: {
  view: DayView;
  today: string;
  name: string | null;
  streak: number;
  onTick: (item: DayItem) => void;
}) {
  const isToday = view.date === today;
  const now = useNow();
  const hours = now ? now.getHours() + now.getMinutes() / 60 : null;
  const sky = hours === null ? null : skyAt(hours);

  const items = allItems(view);
  // Done steps first, so the lit part of the trail is the path behind the climber.
  const steps: Step[] = [...items.filter((i) => i.done), ...items.filter((i) => !i.done)];
  const { done, total } = progress(items);
  // On another day the clock doesn't apply, so the next step is the earliest open one.
  const next = nextStep(items, isToday && now ? hhmm(now) : "00:00");

  useSkyGlow(sky?.top ?? null, sky?.bottom ?? null);

  return (
    <section
      className="grid grid-cols-1 items-stretch gap-[18px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]"
      aria-label="Today's climb"
    >
      <div className="flex flex-col justify-center gap-3.5 px-0.5 py-0.5 lg:px-1 lg:py-1.5">
        <h1 className="text-[32px] leading-[1.12] font-semibold tracking-[-0.02em] lg:text-[clamp(32px,2.6vw,42px)]">
          {isToday ? (
            <>
              {hours === null ? "\u00a0" : `${greeting(Math.floor(hours), name ?? undefined)}.`}
              <span className="block font-medium text-mute">What&apos;s the climb today?</span>
            </>
          ) : (
            <>
              {formatDay(view.date)}.
              <span className="block font-medium text-mute">
                {view.date < today ? "Looking back." : "Planning ahead."}
              </span>
            </>
          )}
        </h1>
        <p className="max-w-[34ch] text-[17px]">{daySummary(items)}</p>
        <div className="flex flex-wrap items-center gap-2.5">
          <nav
            aria-label="Day"
            className="inline-flex h-11 items-center rounded-full border border-line bg-card text-sm font-semibold"
          >
            <Link
              href={dayHref(addDays(view.date, -1), today)}
              className="grid size-11 place-items-center rounded-full text-mute hover:text-ink"
              aria-label="Previous day"
            >
              <Icon name="left" className="size-[18px]" />
            </Link>
            <span className="px-0.5">{formatDay(view.date)}</span>
            <Link
              href={dayHref(addDays(view.date, 1), today)}
              className="grid size-11 place-items-center rounded-full text-mute hover:text-ink"
              aria-label="Next day"
            >
              <Icon name="right" className="size-[18px]" />
            </Link>
          </nav>
          {view.dayType && (
            <Chip>
              <span
                className="size-2.5 rounded-full"
                style={{ background: view.dayType.color }}
                aria-hidden="true"
              />
              {view.dayType.name}
            </Chip>
          )}
          {streak > 0 && (
            <Chip>
              <Icon name="flag" className="size-4 text-acc" />
              {streak}-day summit streak
            </Chip>
          )}
        </div>
      </div>

      <div className="relative min-h-[270px] overflow-hidden rounded-hero bg-card lg:min-h-[300px]">
        <Mountain steps={steps} sky={sky} hours={hours} className="absolute inset-0 size-full" />
        <div className="absolute inset-x-3.5 bottom-3.5 flex items-end gap-2.5 lg:gap-3 lg:inset-x-[18px] lg:bottom-[18px]">
          <div className="glass flex flex-none items-center gap-2.5 py-2.5 pr-3.5 pl-2.5 lg:gap-3 lg:pr-4">
            <Ring
              value={total ? done / total : 0}
              size={48}
              stroke={6}
              color="var(--acc)"
              track="rgb(22 37 46 / 0.12)"
            />
            <span>
              <b className="block font-heading text-[15px] font-bold tabular-nums">
                {percent(done, total)}%
              </b>
              <small className="block text-[13px] font-semibold text-[#4f6170]">
                {done} of {total}
                <span className="hidden lg:inline"> steps</span>
              </small>
            </span>
          </div>
          {next ? (
            <button
              type="button"
              className="glass flex max-w-[360px] min-w-0 flex-1 items-center lg:flex-initial gap-3 py-2.5 pr-4 pl-2.5 text-left transition hover:bg-white/90"
              aria-label={`Complete next step: ${next.title}`}
              onClick={() => onTick(next)}
            >
              <span
                className="tick"
                style={
                  {
                    "--c": next.color,
                    "--check": inkOn(next.color),
                    "--ink": GLASS_INK,
                  } as React.CSSProperties
                }
                aria-hidden="true"
              />
              <span className="min-w-0">
                <small className="block text-[13px] font-semibold text-[#4f6170]">
                  Next step{next.time ? ` · ${formatTime(next.time)}` : ""}
                </small>
                <b className="block truncate font-semibold">{next.title}</b>
              </span>
            </button>
          ) : (
            total > 0 && (
              <p className="glass px-4 py-3 font-semibold">Everything done. Enjoy the view.</p>
            )
          )}
        </div>
      </div>
    </section>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-[34px] items-center gap-[7px] rounded-full border border-line bg-card px-3 text-sm font-semibold">
      {children}
    </span>
  );
}

/** Tints the frame's glow with the sky, as the design asks. */
function useSkyGlow(top: string | null, bottom: string | null) {
  useEffect(() => {
    if (!top || !bottom) return;
    const root = document.documentElement.style;
    root.setProperty("--glow", top);
    root.setProperty("--glow-2", bottom);
  }, [top, bottom]);
}
