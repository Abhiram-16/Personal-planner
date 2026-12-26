"use client";

import { startTransition, useId, useOptimistic, useState } from "react";
import {
  addReminderAction,
  removeTaskAction,
  restoreTaskAction,
  toggleTaskAction,
} from "@/app/today-actions";
import { inkOn } from "@/lib/colors";
import { formatDayWith } from "@/lib/dates";
import type { Reminder } from "@/server/domain/tasks";
import { Icon } from "@/components/icons";
import { applyReminderChange, type ReminderChange } from "./card-changes";
import { useSwipeOpen } from "./use-swipe-open";
import { AddButton } from "./AddButton";

const REMINDER_COLOR = "#8a6d55";

/**
 * Reminders: tasks that show every day from the day they were added until
 * they're done. They sit apart from the day's steps.
 */
export function RemindersCard({
  reminders,
  date,
  notify,
}: {
  reminders: Reminder[];
  date: string;
  notify: (text: string, undo?: () => void) => void;
}) {
  const [list, show] = useOptimistic(reminders, applyReminderChange);
  const open = list.filter((r) => !r.done).length;

  function save(change: ReminderChange, write: () => Promise<unknown>) {
    startTransition(async () => {
      show(change);
      try {
        await write();
      } catch {
        notify("Couldn't save that. Check your connection.");
      }
    });
  }

  function setDone(reminder: Reminder, done: boolean) {
    save({ type: "set-done", id: reminder.id, done }, () =>
      toggleTaskAction(date, { taskId: reminder.id, done }),
    );
  }

  function tick(reminder: Reminder) {
    const done = !reminder.done;
    setDone(reminder, done);
    notify(`${done ? "Done" : "Unticked"}: ${reminder.title}`, () => setDone(reminder, !done));
  }

  function remove(reminder: Reminder) {
    const index = list.findIndex((r) => r.id === reminder.id);
    save({ type: "remove", id: reminder.id }, () =>
      removeTaskAction(date, { taskId: reminder.id }),
    );
    notify(`Removed: ${reminder.title}`, () =>
      save({ type: "restore", reminder, index }, () =>
        restoreTaskAction(date, { taskId: reminder.id }),
      ),
    );
  }

  function add(title: string) {
    const reminder: Reminder = {
      id: `new-${crypto.randomUUID()}`,
      title,
      since: date,
      done: false,
    };
    save({ type: "add", reminder }, () => addReminderAction({ date, title }));
  }

  return (
    <section className="card p-5" aria-labelledby="reminders-title">
      <div className="mb-2 flex items-center gap-2.5">
        <h2 id="reminders-title" className="text-[17px]">
          Reminders
        </h2>
        {list.length > 0 && <span className="text-sm font-semibold text-mute">{open} open</span>}
      </div>
      {list.length === 0 && (
        <p className="mb-1 text-[15px] text-mute">
          A reminder stays here every day until it&apos;s done.
        </p>
      )}
      <ul className="m-0 list-none p-0">
        {list.map((reminder) => (
          <ReminderRow
            key={reminder.id}
            reminder={reminder}
            date={date}
            onTick={() => tick(reminder)}
            onRemove={() => remove(reminder)}
          />
        ))}
      </ul>
      <AddReminder onAdd={add} />
    </section>
  );
}

function ReminderRow({
  reminder,
  date,
  onTick,
  onRemove,
}: {
  reminder: Reminder;
  date: string;
  onTick: () => void;
  onRemove: () => void;
}) {
  const { open, handlers } = useSwipeOpen();
  const unsaved = reminder.id.startsWith("new-");
  const since =
    reminder.since === date
      ? "Added this day"
      : `Since ${formatDayWith(reminder.since, { weekday: "short", day: "numeric", month: "short" })}`;

  return (
    <li className="row-wrap rounded-2xl" data-open={open}>
      <div className="row-item flex min-h-[54px] items-center gap-3 px-2 py-1" {...handlers}>
        <button
          type="button"
          className="tick"
          style={{ "--c": REMINDER_COLOR, "--check": inkOn(REMINDER_COLOR) } as React.CSSProperties}
          aria-pressed={reminder.done}
          aria-label={reminder.title}
          disabled={unsaved}
          onClick={onTick}
        />
        <span className={`min-w-0 flex-1 font-semibold ${reminder.done ? "text-mute" : ""}`}>
          <span
            className={reminder.done ? "line-through decoration-mute/55 decoration-[1.5px]" : ""}
          >
            {reminder.title}
          </span>
          <small className="block text-[13px] font-medium text-mute">
            {unsaved ? "Saving…" : since}
          </small>
        </span>
        <button
          type="button"
          className="row-remove grid size-11 flex-none place-items-center rounded-xl bg-card2 text-mute hover:text-ink disabled:opacity-40"
          aria-label={`Remove ${reminder.title}`}
          disabled={unsaved}
          onClick={onRemove}
        >
          <Icon name="trash" />
        </button>
      </div>
    </li>
  );
}

function AddReminder({ onAdd }: { onAdd: (title: string) => void }) {
  const [title, setTitle] = useState("");
  const id = useId();
  return (
    <form
      className="mt-2 flex min-h-[54px] items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-soft-ink/35 bg-soft/55 py-1 pr-1.5 pl-2.5 text-soft-ink focus-within:border-solid focus-within:border-soft-ink"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = title.trim();
        if (!trimmed) return;
        onAdd(trimmed);
        setTitle("");
      }}
    >
      <AddButton label="Add reminder" inputId={id} empty={!title.trim()} />
      <label htmlFor={id} className="sr-only">
        New reminder
      </label>
      <input
        id={id}
        value={title}
        maxLength={500}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setTitle("");
        }}
        placeholder="Add a reminder"
        className="h-11 min-w-0 flex-1 bare-input bg-transparent font-semibold placeholder:text-soft-ink"
        enterKeyHint="done"
      />
    </form>
  );
}
