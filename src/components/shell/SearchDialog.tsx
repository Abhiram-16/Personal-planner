"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { searchAction } from "@/app/commands/actions";
import { formatDayWith } from "@/lib/dates";
import { Icon } from "@/components/icons";
import type { SearchResults } from "@/server/domain/search";
import { Modal } from "./Modal";

const WAIT_MS = 250;
const shortDay = (day: string) =>
  formatDayWith(day, { weekday: "short", month: "short", day: "numeric" });

/** Search habits, tasks, wins and notes. Results update as you type. */
export function SearchDialog({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(0);

  function change(value: string) {
    setQuery(value);
    clearTimeout(timer.current);
    const asked = ++latest.current;
    if (value.trim().length < 2) {
      setResults(null);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    timer.current = setTimeout(async () => {
      try {
        const found = await searchAction({ query: value });
        if (asked === latest.current) {
          setResults(found);
          setStatus("idle");
        }
      } catch {
        if (asked === latest.current) setStatus("error");
      }
    }, WAIT_MS);
  }

  const empty =
    results &&
    results.habits.length === 0 &&
    results.tasks.length === 0 &&
    results.journal.length === 0;

  return (
    <Modal label="Search" onClose={onClose}>
      <div className="field-shell flex items-center gap-2 rounded-[14px] border border-line bg-bg px-3">
        <Icon name="search" className="size-5 text-mute" />
        <input
          type="search"
          value={query}
          onChange={(event) => change(event.target.value)}
          placeholder="Search habits, tasks, wins and notes"
          aria-label="Search habits, tasks, wins and notes"
          className="bare-input h-12 min-w-0 flex-1 bg-transparent font-semibold"
          autoFocus
          maxLength={100}
        />
      </div>

      <div className="mt-2 max-h-[55vh] overflow-y-auto" aria-live="polite">
        {status === "loading" && <p className="px-2 py-3 text-mute">Searching…</p>}
        {status === "error" && (
          <p className="px-2 py-3 text-mute">Couldn&apos;t search. Check your connection.</p>
        )}
        {status === "idle" && !results && (
          <p className="px-2 py-3 text-sm text-mute">Type at least two letters.</p>
        )}
        {status === "idle" && empty && (
          <p className="px-2 py-3 text-mute">Nothing matches &ldquo;{query.trim()}&rdquo;.</p>
        )}
        {status === "idle" && results && results.habits.length > 0 && (
          <Group title="Habits">
            {results.habits.map((habit) => (
              <Hit
                key={habit.id}
                href="/settings"
                onClose={onClose}
                title={habit.title}
                meta={["Habit", habit.archived ? "Archived" : null, "Edit in Settings"]}
              />
            ))}
          </Group>
        )}
        {status === "idle" && results && results.tasks.length > 0 && (
          <Group title="Tasks">
            {results.tasks.map((task) => (
              <Hit
                key={task.id}
                href={task.date ? `/?date=${task.date}` : "/"}
                onClose={onClose}
                title={task.title}
                meta={[
                  task.reminder ? "Reminder" : "Task",
                  task.date ? shortDay(task.date) : "No date",
                  task.done ? "Done" : null,
                ]}
              />
            ))}
          </Group>
        )}
        {status === "idle" && results && results.journal.length > 0 && (
          <Group title="Journal">
            {results.journal.map((hit) => (
              <Hit
                key={`${hit.date}-${hit.field}`}
                href={`/journal?date=${hit.date}`}
                onClose={onClose}
                title={hit.text}
                meta={[hit.field === "win" ? "Win" : "Notes", shortDay(hit.date)]}
              />
            ))}
          </Group>
        )}
      </div>
    </Modal>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="py-1">
      <h2 className="px-2 py-1.5 text-[13px] font-semibold tracking-wide text-mute uppercase">
        {title}
      </h2>
      <ul>{children}</ul>
    </section>
  );
}

function Hit({
  href,
  title,
  meta,
  onClose,
}: {
  href: string;
  title: string;
  meta: (string | null)[];
  onClose: () => void;
}) {
  return (
    <li>
      <Link
        href={href}
        onClick={onClose}
        className="flex min-h-[52px] flex-col justify-center rounded-xl px-2 py-1.5 hover:bg-card2 focus-visible:bg-card2"
      >
        <span className="truncate font-semibold">{title}</span>
        <small className="text-[13px] font-medium text-mute">
          {meta.filter(Boolean).join(" · ")}
        </small>
      </Link>
    </li>
  );
}
