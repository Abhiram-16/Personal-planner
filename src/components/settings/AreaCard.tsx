"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { AddButton } from "@/components/today/AddButton";
import type { DayType } from "@/server/domain/day";
import type { AreaSetting } from "@/server/domain/areas";
import { ColorPicker } from "./ColorPicker";
import { HabitRow } from "./HabitRow";
import type { AreaOps } from "./use-area-settings";
import { field, iconButton, primaryButton, quietButton } from "./ui";

/** One area in Settings: its name and colour, then its habits and a way to add one. */
export function AreaCard({
  area,
  areas,
  dayTypes,
  first,
  last,
  editing,
  setEditing,
  ops,
}: {
  area: AreaSetting;
  /** Every open area, for moving a habit. */
  areas: AreaSetting[];
  dayTypes: DayType[];
  first: boolean;
  last: boolean;
  editing: string | null;
  setEditing: (key: string | null) => void;
  ops: AreaOps;
}) {
  const key = `area:${area.id}`;
  const open = editing === key;
  const habits = area.habits.filter((h) => !h.archived);
  const titleId = `area-${area.id}`;

  return (
    <section className="card p-5" aria-labelledby={titleId}>
      <div className="flex items-center gap-3">
        <span
          className="size-3.5 flex-none rounded-full"
          style={{ background: area.color }}
          aria-hidden="true"
        />
        <h2 id={titleId} className="min-w-0 flex-1 truncate text-[17px]">
          {area.name}
        </h2>
        <span className="text-sm font-semibold text-mute tabular-nums">
          {habits.length} {habits.length === 1 ? "habit" : "habits"}
        </span>
        <button
          type="button"
          className={iconButton}
          aria-label={`Edit ${area.name}`}
          aria-expanded={open}
          onClick={() => setEditing(open ? null : key)}
        >
          <Icon name={open ? "close" : "edit"} />
        </button>
      </div>

      {open && (
        <AreaForm
          area={area}
          first={first}
          last={last}
          ops={ops}
          onClose={() => setEditing(null)}
        />
      )}

      {habits.length > 0 && (
        <ul className="mt-2 flex flex-col">
          {habits.map((habit, i) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              areas={areas}
              dayTypes={dayTypes}
              first={i === 0}
              last={i === habits.length - 1}
              editing={editing === `habit:${habit.id}`}
              onEdit={(on) => setEditing(on ? `habit:${habit.id}` : null)}
              ops={ops}
            />
          ))}
        </ul>
      )}

      <AddHabit area={area} ops={ops} />
    </section>
  );
}

function AreaForm({
  area,
  first,
  last,
  ops,
  onClose,
}: {
  area: AreaSetting;
  first: boolean;
  last: boolean;
  ops: AreaOps;
  onClose: () => void;
}) {
  const [name, setName] = useState(area.name);
  const [color, setColor] = useState(area.color);

  return (
    <form
      className="mt-3 flex flex-col gap-3 rounded-2xl border border-line bg-card2/40 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = name.trim();
        const change = {
          ...(trimmed && trimmed !== area.name ? { name: trimmed } : {}),
          ...(color !== area.color ? { color } : {}),
        };
        if (Object.keys(change).length > 0) ops.updateArea(area, change);
        onClose();
      }}
    >
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Name
        <input
          className={field}
          value={name}
          maxLength={60}
          required
          onChange={(event) => setName(event.target.value)}
          autoFocus
        />
      </label>
      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Colour</span>
        <ColorPicker value={color} onChange={setColor} />
      </div>
      <div className="flex flex-wrap items-center gap-1 border-t border-line pt-3">
        <button
          type="button"
          className={iconButton}
          aria-label={`Move ${area.name} up`}
          disabled={first}
          onClick={() => ops.moveArea(area, -1)}
        >
          <Icon name="up" />
        </button>
        <button
          type="button"
          className={iconButton}
          aria-label={`Move ${area.name} down`}
          disabled={last}
          onClick={() => ops.moveArea(area, 1)}
        >
          <Icon name="down" />
        </button>
        <button
          type="button"
          className={quietButton}
          onClick={() => {
            ops.archiveArea(area, true);
            onClose();
          }}
        >
          <Icon name="archive" />
          Archive area
        </button>
        <span className="ml-auto flex gap-1">
          <button type="button" className={quietButton} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={primaryButton} disabled={!name.trim()}>
            Save
          </button>
        </span>
      </div>
    </form>
  );
}

function AddHabit({ area, ops }: { area: AreaSetting; ops: AreaOps }) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const inputId = `add-habit-${area.id}`;

  return (
    <form
      className="mt-2 flex min-h-[54px] items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-soft-ink/35 bg-soft/55 py-1 pr-1.5 pl-2.5 text-soft-ink focus-within:border-solid focus-within:border-soft-ink"
      onSubmit={async (event) => {
        event.preventDefault();
        const trimmed = title.trim();
        if (!trimmed || saving) return;
        setSaving(true);
        if (await ops.addHabit(area, trimmed)) setTitle("");
        setSaving(false);
      }}
    >
      <AddButton label={`Add habit to ${area.name}`} inputId={inputId} empty={!title.trim()} />
      <label htmlFor={inputId} className="sr-only">
        New habit in {area.name}
      </label>
      <input
        id={inputId}
        value={title}
        maxLength={200}
        disabled={saving}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setTitle("");
        }}
        placeholder={saving ? "Adding…" : "Add a habit"}
        className="h-11 min-w-0 flex-1 bare-input bg-transparent font-semibold placeholder:text-soft-ink"
        enterKeyHint="done"
      />
    </form>
  );
}
