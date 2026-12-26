import Link from "next/link";
import { addDays, formatDayWith, weekOf } from "@/lib/dates";
import { percent } from "@/lib/progress";
import { dayHref, type DayProgress, isSummitDay } from "@/lib/streak";
import { Icon } from "@/components/icons";
import { Ring } from "./Ring";

/**
 * The week around the day on screen: a ring per day showing how much was
 * done, a flag on summit days, and arrows to the weeks before and after.
 */
export function WeekCard({
  date,
  today,
  days,
  children,
}: {
  date: string;
  today: string;
  days: DayProgress[];
  /** Shown under the week: the day's schedule. */
  children?: React.ReactNode;
}) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const arrow =
    "grid size-11 place-items-center rounded-full border border-line bg-card text-mute transition-colors hover:text-ink";

  return (
    <section className="card p-5" aria-labelledby="week-title">
      <div className="mb-3 flex items-center gap-2">
        <h2 id="week-title" className="mr-auto text-[17px]">
          {formatDayWith(date, { month: "long", year: "numeric" })}
        </h2>
        {date !== today && (
          <Link
            href="/"
            className="flex h-11 items-center rounded-full bg-soft px-4 text-sm font-bold text-soft-ink"
          >
            Today
          </Link>
        )}
        <Link href={dayHref(addDays(date, -7), today)} className={arrow} aria-label="Previous week">
          <Icon name="left" />
        </Link>
        <Link href={dayHref(addDays(date, 7), today)} className={arrow} aria-label="Next week">
          <Icon name="right" />
        </Link>
      </div>

      <ol className="m-0 grid list-none grid-cols-7 gap-0.5 p-0">
        {weekOf(date).map((day) => {
          const saved = byDate.get(day);
          const selected = day === date;
          const summit = isSummitDay(saved);
          const share = saved?.total ? saved.done / saved.total : 0;
          const label = [
            formatDayWith(day, { weekday: "long", day: "numeric", month: "long" }),
            day === today ? "today" : null,
            saved?.total ? `${percent(saved.done, saved.total)}%` : "nothing saved",
            summit ? "summit day" : null,
          ]
            .filter(Boolean)
            .join(", ");
          return (
            <li key={day}>
              <Link
                href={dayHref(day, today)}
                aria-label={label}
                aria-current={selected ? "date" : undefined}
                className="relative flex flex-col items-center gap-1 rounded-[14px] py-1 hover:bg-card2"
              >
                <span
                  className={`text-[13px] font-semibold ${day === today ? "text-ink" : "text-mute"}`}
                >
                  {formatDayWith(day, { weekday: "short" })}
                </span>
                <span className="relative grid size-10 place-items-center">
                  <Ring
                    value={share}
                    size={40}
                    stroke={4}
                    color={selected ? "var(--on-primary)" : "var(--acc-line)"}
                    track={
                      selected
                        ? "color-mix(in srgb, var(--on-primary) 25%, transparent)"
                        : "var(--line)"
                    }
                    fill={selected ? "var(--primary)" : undefined}
                  />
                  <span
                    className={`absolute font-heading text-[13px] font-bold tabular-nums ${selected ? "text-on-primary" : ""}`}
                  >
                    {Number(day.slice(8))}
                  </span>
                  {summit && (
                    <svg
                      viewBox="0 0 10 14"
                      className="absolute -top-1 -right-1.5 w-2.5"
                      aria-hidden="true"
                    >
                      <path d="M1 1V13" stroke="var(--ink)" strokeWidth={1.6} />
                      <path d="M1 1 9 3.5 1 6Z" style={{ fill: "var(--acc-line)" }} />
                    </svg>
                  )}
                </span>
                {day === today && !selected && (
                  <span className="size-1 rounded-full bg-primary" aria-hidden="true" />
                )}
              </Link>
            </li>
          );
        })}
      </ol>
      {children}
    </section>
  );
}
