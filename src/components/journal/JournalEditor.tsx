"use client";

import { useId, useState } from "react";
import { saveJournalAction } from "@/app/journal/actions";
import type { Journal } from "@/server/domain/journal";
import { type SaveStatus, useAutosave } from "./use-autosave";

const WIN_MAX = 500;
const NOTE_MAX = 10_000;

/** The day's win and notes, saved as you type. */
export function JournalEditor({
  date,
  isToday,
  initial,
}: {
  date: string;
  isToday: boolean;
  initial: Journal;
}) {
  const [win, setWin] = useState(initial.win);
  const [note, setNote] = useState(initial.note);
  const winSave = useAutosave((text) => saveJournalAction({ date, win: text }));
  const noteSave = useAutosave((text) => saveJournalAction({ date, note: text }));
  const id = useId();
  const field =
    "w-full resize-y rounded-2xl border border-line bg-card2/60 px-4 py-3 text-[17px] leading-relaxed placeholder:text-mute focus:border-mute focus:outline-none";

  return (
    <div className="grid max-w-[880px] gap-[18px]">
      <section className="card p-5" aria-labelledby={`${id}-win`}>
        <div className="mb-2 flex items-baseline gap-2.5">
          <h2 id={`${id}-win`} className="text-[17px]">
            <label htmlFor={`${id}-win-text`}>{isToday ? "Today's win" : "The day's win"}</label>
          </h2>
          <span className="text-sm text-mute">One thing you&apos;re proud of.</span>
          <Status status={winSave.status} />
        </div>
        <textarea
          id={`${id}-win-text`}
          className={`${field} min-h-[88px]`}
          rows={2}
          maxLength={WIN_MAX}
          value={win}
          placeholder="Went for the run even though it was cold."
          onChange={(event) => {
            setWin(event.target.value);
            winSave.change(event.target.value);
          }}
          onBlur={() => void winSave.flush()}
        />
      </section>

      <section className="card p-5" aria-labelledby={`${id}-note`}>
        <div className="mb-2 flex items-baseline gap-2.5">
          <h2 id={`${id}-note`} className="text-[17px]">
            <label htmlFor={`${id}-note-text`}>Notes</label>
          </h2>
          <Status status={noteSave.status} />
        </div>
        <textarea
          id={`${id}-note-text`}
          className={`${field} min-h-[300px]`}
          maxLength={NOTE_MAX}
          value={note}
          placeholder="How did the day go? What would make tomorrow easier?"
          onChange={(event) => {
            setNote(event.target.value);
            noteSave.change(event.target.value);
          }}
          onBlur={() => void noteSave.flush()}
        />
      </section>
    </div>
  );
}

const STATUS_TEXT: Record<SaveStatus, string> = {
  idle: "",
  saving: "Saving…",
  saved: "Saved",
  error: "Not saved yet. Check your connection.",
};

function Status({ status }: { status: SaveStatus }) {
  return (
    <span
      role="status"
      className={`ml-auto text-sm font-semibold ${status === "error" ? "text-ink" : "text-mute"}`}
    >
      {STATUS_TEXT[status]}
    </span>
  );
}
