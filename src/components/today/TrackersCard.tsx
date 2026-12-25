"use client";

import { startTransition, useId, useOptimistic, useState } from "react";
import {
  addTrackerAction,
  removeTrackerAction,
  restoreTrackerAction,
  setTrackerValueAction,
} from "@/app/today-actions";
import { inkOn } from "@/lib/colors";
import type { Tracker, TrackerKind } from "@/server/domain/trackers";
import { Icon } from "@/components/icons";
import { applyTrackerChange, stepCounter, type TrackerChange } from "./card-changes";
import { useSwipeOpen } from "./use-swipe-open";

/** Trackers aren't tied to an area, so they share one calm colour. */
const TRACKER_COLOR = "#1f9e8f";

/**
 * Things kept track of outside the day's steps: a check ("Magnesium") or a
 * counter ("Water, litres"), each with a day number that counts up from its
 * start. Changes show at once and save in the background.
 */
export function TrackersCard({
  trackers,
  date,
  notify,
}: {
  trackers: Tracker[];
  date: string;
  notify: (text: string, undo?: () => void) => void;
}) {
  const [list, show] = useOptimistic(trackers, applyTrackerChange);

  function save(change: TrackerChange, write: () => Promise<unknown>) {
    startTransition(async () => {
      show(change);
      try {
        await write();
      } catch {
        notify("Couldn't save that. Check your connection.");
      }
    });
  }

  const setValue = (tracker: Tracker, value: number) =>
    save({ type: "set", id: tracker.id, value }, () =>
      setTrackerValueAction({ trackerId: tracker.id, date, value }),
    );

  function remove(tracker: Tracker) {
    save({ type: "remove", id: tracker.id }, () => removeTrackerAction({ trackerId: tracker.id }));
    notify(`Removed: ${tracker.name}`, () =>
      startTransition(async () => {
        await restoreTrackerAction({ trackerId: tracker.id });
      }),
    );
  }

  return (
    <section className="card p-5" aria-labelledby="trackers-title">
      <div className="mb-2 flex items-center gap-2.5">
        <h2 id="trackers-title" className="text-[17px]">
          Trackers
        </h2>
        {list.length > 0 && (
          <span className="text-sm font-semibold text-mute tabular-nums">
            {list.filter((t) => t.value > 0).length}/{list.length}
          </span>
        )}
      </div>
      {list.length === 0 && (
        <p className="mb-1 text-[15px] text-mute">
          Track anything outside your habits, like a supplement or a 100-day challenge.
        </p>
      )}
      <ul className="m-0 list-none p-0">
        {list.map((tracker) => (
          <TrackerRow
            key={tracker.id}
            tracker={tracker}
            onSet={(value) => setValue(tracker, value)}
            onRemove={() => remove(tracker)}
          />
        ))}
      </ul>
      <AddTracker date={date} notify={notify} />
    </section>
  );
}

function TrackerRow({
  tracker,
  onSet,
  onRemove,
}: {
  tracker: Tracker;
  onSet: (value: number) => void;
  onRemove: () => void;
}) {
  const { open, handlers } = useSwipeOpen();
  const detail =
    tracker.kind === "counter" && tracker.unit
      ? `Day ${tracker.dayNumber} · ${tracker.unit}`
      : `Day ${tracker.dayNumber}`;

  return (
    <li className="row-wrap rounded-2xl" data-open={open}>
      <div className="row-item flex min-h-[54px] items-center gap-3 px-2 py-1" {...handlers}>
        {tracker.kind === "counter" && (
          // Lines counters up with the ticks above; filled once the count is above zero.
          <span
            className="size-[30px] flex-none rounded-full border-2"
            style={{
              borderColor: TRACKER_COLOR,
              background:
                tracker.value > 0
                  ? `color-mix(in srgb, ${TRACKER_COLOR} 30%, transparent)`
                  : undefined,
            }}
            aria-hidden="true"
          />
        )}
        {tracker.kind === "check" && (
          <button
            type="button"
            className="tick"
            style={{ "--c": TRACKER_COLOR, "--check": inkOn(TRACKER_COLOR) } as React.CSSProperties}
            aria-pressed={tracker.value > 0}
            aria-label={tracker.name}
            onClick={() => onSet(tracker.value > 0 ? 0 : 1)}
          />
        )}
        <span className="min-w-0 flex-1 font-semibold">
          {tracker.name}
          <small className="block text-[13px] font-medium text-mute">{detail}</small>
        </span>
        {tracker.kind === "counter" && (
          <span
            className="flex flex-none items-center gap-1"
            role="group"
            aria-label={tracker.name}
          >
            <button
              type="button"
              className="grid size-11 place-items-center rounded-xl bg-card2 text-lg font-bold disabled:opacity-40"
              aria-label={`Less ${tracker.name}`}
              disabled={tracker.value === 0}
              onClick={() => onSet(stepCounter(tracker.value, -1))}
            >
              −
            </button>
            <b className="min-w-9 text-center font-heading text-lg tabular-nums" aria-live="polite">
              {tracker.value}
            </b>
            <button
              type="button"
              className="grid size-11 place-items-center rounded-xl bg-card2 text-lg font-bold"
              aria-label={`More ${tracker.name}`}
              onClick={() => onSet(stepCounter(tracker.value, 1))}
            >
              +
            </button>
          </span>
        )}
        <button
          type="button"
          className="row-remove grid size-11 flex-none place-items-center rounded-xl bg-card2 text-mute hover:text-ink"
          aria-label={`Remove ${tracker.name}`}
          onClick={onRemove}
        >
          <Icon name="trash" />
        </button>
      </div>
    </li>
  );
}

/** A dashed "Add a tracker" tile that opens into a short form. */
function AddTracker({
  date,
  notify,
}: {
  date: string;
  notify: (text: string, undo?: () => void) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<TrackerKind>("check");
  const [unit, setUnit] = useState("");
  const [startDate, setStartDate] = useState(date);
  const [saving, setSaving] = useState(false);
  const id = useId();

  const tile =
    "mt-2 flex min-h-[54px] w-full items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-soft-ink/35 bg-soft/55 px-2.5 text-soft-ink";
  const plus = (
    <span
      className="grid size-7 flex-none place-items-center rounded-[9px] bg-primary text-lg leading-none font-bold text-on-primary"
      aria-hidden="true"
    >
      +
    </span>
  );

  if (!open) {
    return (
      <button type="button" className={`${tile} font-semibold`} onClick={() => setOpen(true)}>
        {plus}
        Add a tracker
      </button>
    );
  }

  const field = "h-11 rounded-xl border border-line bg-card px-3 font-semibold text-ink";
  return (
    <form
      className={`${tile} flex-col items-stretch gap-2.5 py-2.5`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim() || saving) return;
        setSaving(true);
        startTransition(async () => {
          try {
            await addTrackerAction({ name, kind, unit, startDate });
            setOpen(false);
            setName("");
            setUnit("");
          } catch {
            notify("Couldn't add that tracker. Check your connection.");
          } finally {
            setSaving(false);
          }
        });
      }}
    >
      <label htmlFor={`${id}-name`} className="sr-only">
        Tracker name
      </label>
      <input
        id={`${id}-name`}
        className={field}
        value={name}
        maxLength={60}
        placeholder="Name, like Magnesium or Yoga"
        onChange={(event) => setName(event.target.value)}
        autoFocus
      />
      <div className="flex flex-wrap items-center gap-2.5">
        <div
          role="group"
          aria-label="Kind"
          className="flex rounded-xl border border-line bg-card p-1"
        >
          {(["check", "counter"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className="h-9 rounded-lg px-3 text-sm font-semibold text-mute aria-pressed:bg-card2 aria-pressed:text-ink"
            >
              {k === "check" ? "Check" : "Counter"}
            </button>
          ))}
        </div>
        {kind === "counter" && (
          <>
            <label htmlFor={`${id}-unit`} className="sr-only">
              Unit
            </label>
            <input
              id={`${id}-unit`}
              className={`${field} w-32`}
              value={unit}
              maxLength={20}
              placeholder="Unit (optional)"
              onChange={(event) => setUnit(event.target.value)}
            />
          </>
        )}
        <label className="flex items-center gap-2 text-sm font-semibold">
          Started
          <input
            type="date"
            className={field}
            value={startDate}
            max={date}
            required
            onChange={(event) => setStartDate(event.target.value)}
          />
        </label>
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={!name.trim() || saving}
          className="h-11 rounded-[14px] bg-primary px-4 font-bold text-on-primary disabled:opacity-50"
        >
          {saving ? "Adding…" : "Add tracker"}
        </button>
        <button
          type="button"
          className="h-11 rounded-[14px] px-4 font-semibold text-mute hover:text-ink"
          onClick={() => setOpen(false)}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
