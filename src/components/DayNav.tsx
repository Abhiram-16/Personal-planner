import Link from "next/link";
import { addDays, formatDay } from "@/lib/dates";
import { dayHref } from "@/lib/streak";
import { Icon } from "@/components/icons";

/** ‹ Saturday, December 19 › : step a page (Today by default) a day back or ahead. */
export function DayNav({
  date,
  today,
  page = "/",
}: {
  date: string;
  today: string;
  page?: string;
}) {
  const step =
    "grid size-11 place-items-center rounded-full text-mute transition-colors hover:text-ink";
  return (
    <nav
      aria-label="Day"
      className="inline-flex h-11 items-center rounded-full border border-line bg-card text-sm font-semibold"
    >
      <Link
        href={dayHref(addDays(date, -1), today, page)}
        className={step}
        aria-label="Previous day"
      >
        <Icon name="left" className="size-[18px]" />
      </Link>
      <span className="px-0.5">{formatDay(date)}</span>
      <Link href={dayHref(addDays(date, 1), today, page)} className={step} aria-label="Next day">
        <Icon name="right" className="size-[18px]" />
      </Link>
    </nav>
  );
}
