"use client";

import { useState } from "react";
import { AREA_COLORS } from "@/lib/area-colors";
import { AddButton } from "@/components/today/AddButton";
import { UndoToast } from "@/components/today/UndoToast";
import type { AreaSettings } from "@/server/domain/areas";
import { AreaCard } from "./AreaCard";
import { ColorPicker } from "./ColorPicker";
import { type AreaOps, useAreaSettings } from "./use-area-settings";
import { primaryButton, quietButton } from "./ui";

/**
 * Settings > Areas: every area as a card with its habits, a tile to add an
 * area, and the archived ones at the end. One editor is open at a time.
 */
export function AreasEditor({ settings }: { settings: AreaSettings }) {
  const { view, ops, toast, closeToast } = useAreaSettings(settings);
  const [editing, setEditing] = useState<string | null>(null);
  const open = view.areas.filter((a) => !a.archived);
  const usedColors = new Set(open.map((a) => a.color));

  return (
    <>
      {open.length === 0 && (
        <p className="card p-5 text-mute">No areas yet. Add one below to start planning.</p>
      )}
      {open.map((area, i) => (
        <AreaCard
          key={area.id}
          area={area}
          areas={open}
          dayTypes={view.dayTypes}
          first={i === 0}
          last={i === open.length - 1}
          editing={editing}
          setEditing={setEditing}
          ops={ops}
        />
      ))}
      <AddArea
        key={open.length}
        ops={ops}
        defaultColor={AREA_COLORS.find((c) => !usedColors.has(c)) ?? AREA_COLORS[0]}
      />
      <Archived settings={view} ops={ops} />
      <UndoToast message={toast} onClose={closeToast} />
    </>
  );
}

function AddArea({ ops, defaultColor }: { ops: AreaOps; defaultColor: string }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(defaultColor);
  const [saving, setSaving] = useState(false);
  const inputId = "add-area-name";

  return (
    <form
      className="flex flex-col gap-2 rounded-[24px] border-[1.5px] border-dashed border-soft-ink/35 bg-soft/55 p-3 text-soft-ink focus-within:border-solid focus-within:border-soft-ink"
      onSubmit={async (event) => {
        event.preventDefault();
        const trimmed = name.trim();
        if (!trimmed || saving) return;
        setSaving(true);
        if (await ops.addArea(trimmed, color)) setName("");
        setSaving(false);
      }}
    >
      <div className="flex min-h-[44px] items-center gap-3 pl-2.5">
        <AddButton label="Add area" inputId={inputId} empty={!name.trim()} />
        <label htmlFor={inputId} className="sr-only">
          New area
        </label>
        <input
          id={inputId}
          value={name}
          maxLength={60}
          disabled={saving}
          onChange={(event) => setName(event.target.value)}
          placeholder={saving ? "Adding…" : "Add an area, like Faith or Music"}
          className="h-11 min-w-0 flex-1 bare-input bg-transparent font-semibold placeholder:text-soft-ink"
          enterKeyHint="done"
        />
      </div>
      {name.trim() && (
        <div className="flex flex-wrap items-center gap-2 pl-1">
          <ColorPicker value={color} onChange={setColor} />
          <button type="submit" className={`${primaryButton} ml-auto`} disabled={saving}>
            {saving ? "Adding…" : "Add area"}
          </button>
        </div>
      )}
    </form>
  );
}

function Archived({ settings, ops }: { settings: AreaSettings; ops: AreaOps }) {
  const areas = settings.areas.filter((a) => a.archived);
  const habits = settings.areas
    .filter((a) => !a.archived)
    .flatMap((a) => a.habits.filter((h) => h.archived).map((h) => ({ habit: h, area: a })));
  if (areas.length === 0 && habits.length === 0) return null;

  return (
    <section className="card p-5" aria-labelledby="archived-title">
      <h2 id="archived-title" className="text-[17px]">
        Archived
      </h2>
      <p className="mt-1 text-sm text-mute">
        Off Today, with their history kept. Restore any of them.
      </p>
      <ul className="mt-2 flex flex-col">
        {areas.map((area) => (
          <li key={area.id} className="flex min-h-[54px] items-center gap-3 px-2">
            <span
              className="size-3 flex-none rounded-full"
              style={{ background: area.color }}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{area.name}</span>
              <small className="block text-[13px] font-medium text-mute">
                Area · {area.habits.length} {area.habits.length === 1 ? "habit" : "habits"}
              </small>
            </span>
            <button
              type="button"
              className={quietButton}
              onClick={() => ops.archiveArea(area, false)}
            >
              Restore
            </button>
          </li>
        ))}
        {habits.map(({ habit, area }) => (
          <li key={habit.id} className="flex min-h-[54px] items-center gap-3 px-2">
            <span
              className="size-3 flex-none rounded-full"
              style={{ background: area.color }}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{habit.title}</span>
              <small className="block text-[13px] font-medium text-mute">Habit · {area.name}</small>
            </span>
            <button
              type="button"
              className={quietButton}
              onClick={() => ops.archiveHabit(habit, false)}
            >
              Restore
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
