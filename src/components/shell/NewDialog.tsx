"use client";

import { useEffect, useId, useState } from "react";
import { quickAddOptionsAction } from "@/app/commands/actions";
import { addReminderAction, addTaskAction } from "@/app/today-actions";
import type { AreaOption } from "@/server/domain/areas";
import { Modal } from "./Modal";

type Kind = "task" | "reminder";
const field = "h-11 rounded-xl border border-line bg-bg px-3 font-semibold text-ink";

/** Quick add: a task (area, day and an optional time) or a reminder, from any screen. */
export function NewDialog({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: (text: string) => void;
}) {
  const id = useId();
  const [options, setOptions] = useState<{ today: string; areas: AreaOption[] } | null>(null);
  const [failed, setFailed] = useState<"load" | "save" | null>(null);
  const [kind, setKind] = useState<Kind>("task");
  const [title, setTitle] = useState("");
  const [areaId, setAreaId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    quickAddOptionsAction().then(
      (loaded) => {
        if (!live) return;
        setOptions(loaded);
        setAreaId(loaded.areas[0]?.id ?? "");
        setDate(loaded.today);
      },
      () => live && setFailed("load"),
    );
    return () => {
      live = false;
    };
  }, []);

  const noAreas = options !== null && options.areas.length === 0;
  const ready = options !== null && title.trim() !== "" && (kind === "reminder" || areaId !== "");

  async function submit() {
    if (!options || !ready || saving) return;
    setSaving(true);
    setFailed(null);
    try {
      const name = title.trim();
      if (kind === "task") {
        await addTaskAction({ areaId, date, title: name, time: time || null });
      } else {
        await addReminderAction({ date: options.today, title: name });
      }
      onAdded(`Added: ${name}`);
      onClose();
    } catch {
      setFailed("save");
      setSaving(false);
    }
  }

  return (
    <Modal label="New" onClose={onClose}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[17px]">New</h2>
          <div
            role="group"
            aria-label="Kind"
            className="flex rounded-xl border border-line bg-bg p-1"
          >
            {(["task", "reminder"] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className="h-9 rounded-lg px-3 text-sm font-semibold text-mute aria-pressed:bg-card2 aria-pressed:text-ink"
              >
                {k === "task" ? "Task" : "Reminder"}
              </button>
            ))}
          </div>
        </div>

        <label htmlFor={`${id}-title`} className="sr-only">
          {kind === "task" ? "Task" : "Reminder"}
        </label>
        <input
          id={`${id}-title`}
          className={`${field} h-12 text-lg`}
          value={title}
          maxLength={500}
          placeholder={kind === "task" ? "What needs doing?" : "What should stay on your list?"}
          onChange={(event) => setTitle(event.target.value)}
          autoFocus
        />

        {kind === "task" ? (
          <div className="flex flex-wrap gap-3">
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Area
              <select
                className={field}
                value={areaId}
                disabled={!options || noAreas}
                onChange={(event) => setAreaId(event.target.value)}
              >
                {options?.areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Day
              <input
                type="date"
                className={field}
                value={date}
                required
                disabled={!options}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Time <span className="sr-only">(optional)</span>
              <input
                type="time"
                className={field}
                value={time}
                onChange={(event) => setTime(event.target.value)}
              />
            </label>
          </div>
        ) : (
          <p className="text-sm text-mute">It shows every day from today until you tick it off.</p>
        )}

        {noAreas && kind === "task" && (
          <p className="text-sm text-mute">Add an area in Settings first.</p>
        )}
        {failed && (
          <p role="alert" className="text-sm font-semibold text-soft-ink">
            {failed === "load"
              ? "Couldn't load your areas. Check your connection and open New again."
              : "Couldn't save that. Check your connection."}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="h-11 rounded-[14px] px-4 font-semibold text-mute hover:text-ink"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!ready || saving}
            className="h-11 rounded-[14px] bg-primary px-4 font-bold text-on-primary disabled:opacity-50"
          >
            {saving ? "Adding…" : kind === "task" ? "Add task" : "Add reminder"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
