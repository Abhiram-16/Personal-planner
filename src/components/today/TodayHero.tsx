"use client";

import { useEffect } from "react";
import { inkOn } from "@/lib/colors";
import { formatDay } from "@/lib/dates";
import { greeting } from "@/lib/greeting";
import { nextStep, percent, progressMessage } from "@/lib/progress";
import { skyAt } from "@/lib/sky";
import type { DayItem, DayView } from "@/server/domain/day";
import { useNow } from "@/components/use-now";
import { progress } from "./apply-change";
import { Mountain, type Step } from "./Mountain";

const DARK_TEXT = "#10202c";
const LIGHT_TEXT = "#f1ebe5";
const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/**
 * The top of Today: a mountain scene whose sky follows the clock, with the
 * greeting, date, day type and the next step on it; beside it the overall
 * progress and a row per area.
 */
export function TodayHero({
  view,
  name,
  onTick,
}: {
  view: DayView;
  name: string | null;
  onTick: (item: DayItem) => void;
}) {
  const now = useNow();
  const hours = now ? now.getHours() + now.getMinutes() / 60 : null;
  const sky = hours === null ? null : skyAt(hours);
  const sceneText = sky && sky.night > 0.5 ? LIGHT_TEXT : DARK_TEXT;

  const withColor = [
    ...view.areas.flatMap((a) => a.items.map((item) => ({ item, color: a.color }))),
    ...view.otherTasks.map((item) => ({ item, color: "#8a6d55" })),
  ];
  const steps: Step[] = [
    ...withColor.filter((s) => s.item.done),
    ...withColor.filter((s) => !s.item.done),
  ].map((s) => ({ color: s.color, done: s.item.done }));
  const { done, total } = progress(withColor.map((s) => s.item));
  const next = nextStep(
    withColor.map((s) => ({ ...s.item, color: s.color })),
    now ? hhmm(now) : "00:00",
  );

  useSkyGlow(sky?.top ?? null, sky?.bottom ?? null);

  return (
    <section
      className="grid overflow-hidden rounded-hero border border-line/70 bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(16_32_44/0.18)] lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]"
      aria-label="Today's climb"
    >
      {/* On laptop the text sits on the sky, so its colour follows the sky. On
          phone it sits on the card above the mountain, so it stays ink. */}
      <div
        className="relative flex flex-col text-ink lg:min-h-[300px] lg:text-(--scene-ink)"
        style={{ "--scene-ink": sceneText } as React.CSSProperties}
      >
        <Mountain
          steps={steps}
          sky={sky}
          hours={hours}
          className="order-2 h-[220px] w-full lg:absolute lg:inset-0 lg:order-none lg:h-full"
        />
        <div className="relative flex flex-col gap-2.5 px-5 pt-[22px] pb-3.5 lg:max-w-[62%] lg:px-7 lg:pt-[26px]">
          <h1 className="min-h-[1.1em] text-[clamp(28px,3.4vw,40px)] font-bold transition-colors duration-700">
            {hours === null ? " " : greeting(Math.floor(hours), name ?? undefined)}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <span className="scene-chip">{formatDay(view.date)}</span>
            {view.dayType && (
              <span className="scene-chip">
                <span
                  className="size-2.5 rounded-full"
                  style={{ background: view.dayType.color }}
                  aria-hidden="true"
                />
                {view.dayType.name}
              </span>
            )}
          </div>
          {next ? (
            <button
              type="button"
              className="mt-1.5 flex max-w-[420px] items-center gap-3 rounded-[18px] bg-white/75 py-2.5 pr-3.5 pl-2.5 text-left text-[#10202c] backdrop-blur-md transition hover:bg-white/90"
              aria-label={`Complete next step: ${next.title}`}
              onClick={() => onTick(next)}
            >
              <span
                className="tick"
                style={
                  {
                    "--c": next.color,
                    "--check": inkOn(next.color),
                    "--ink": DARK_TEXT,
                  } as React.CSSProperties
                }
                aria-hidden="true"
              />
              <span className="min-w-0">
                <small className="block text-[13px] font-semibold text-[#4f6170]">
                  Next step{next.time ? ` · ${next.time}` : ""}
                </small>
                <b className="block truncate">{next.title}</b>
              </span>
            </button>
          ) : (
            total > 0 && (
              <p className="mt-1.5 max-w-[420px] rounded-[18px] bg-white/75 px-3.5 py-2.5 font-semibold text-[#10202c] backdrop-blur-md">
                Everything done. Enjoy the view.
              </p>
            )
          )}
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-line px-[22px] py-6 lg:border-t-0 lg:border-l lg:px-[26px]">
        <div>
          <p className="font-heading text-[52px] leading-none font-bold tracking-tight tabular-nums lg:text-[64px]">
            {percent(done, total)}
            <small className="text-[0.45em]">%</small>
          </p>
          <p className="mt-2 text-mute">
            {done} of {total} steps done
          </p>
          <p className="mt-1 font-bold">{progressMessage(done, total)}</p>
        </div>
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {view.areas
            .filter((a) => a.items.length > 0)
            .map((area) => {
              const p = progress(area.items);
              return (
                <li
                  key={area.id}
                  className="grid min-h-[30px] grid-cols-[12px_1fr_auto_70px] items-center gap-2.5 text-[15px]"
                >
                  <span className="size-2.5 rounded-full" style={{ background: area.color }} />
                  <span className="truncate">{area.name}</span>
                  <span className="font-bold text-mute tabular-nums">
                    {p.done}/{p.total}
                  </span>
                  <span className="h-[5px] overflow-hidden rounded-full bg-line" aria-hidden="true">
                    <span
                      className="block h-full rounded-full transition-[width] duration-500"
                      style={{ width: `${(p.done / p.total) * 100}%`, background: area.color }}
                    />
                  </span>
                </li>
              );
            })}
        </ul>
      </div>
    </section>
  );
}

/** Tints the page's background glow with the sky, as the design asks. */
function useSkyGlow(top: string | null, bottom: string | null) {
  useEffect(() => {
    if (!top || !bottom) return;
    const root = document.documentElement.style;
    root.setProperty("--glow", top);
    root.setProperty("--glow-2", bottom);
  }, [top, bottom]);
}
