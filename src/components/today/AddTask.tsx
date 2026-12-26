"use client";

import { useId, useState } from "react";
import type { DayArea } from "@/server/domain/day";
import { AddButton } from "./AddButton";

/** The dashed "Add a task" tile: a title and the area it belongs to. Enter or + adds. */
export function AddTask({
  areas,
  onAdd,
}: {
  areas: DayArea[];
  onAdd: (area: DayArea, title: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [areaId, setAreaId] = useState(areas[0]?.id ?? "");
  const id = useId();
  const area = areas.find((a) => a.id === areaId) ?? areas[0];
  if (!area) return null;

  return (
    <form
      className="mt-2 flex min-h-[54px] items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-soft-ink/35 bg-soft/55 py-1 pr-1.5 pl-2.5 text-soft-ink focus-within:border-solid focus-within:border-soft-ink"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = title.trim();
        if (!trimmed) return;
        onAdd(area, trimmed);
        setTitle("");
      }}
    >
      <AddButton label="Add task" inputId={`${id}-title`} empty={!title.trim()} />
      <label htmlFor={`${id}-title`} className="sr-only">
        New task
      </label>
      <input
        id={`${id}-title`}
        value={title}
        maxLength={500}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setTitle("");
        }}
        placeholder="Add a task"
        className="h-11 min-w-0 flex-1 bare-input bg-transparent font-semibold placeholder:text-soft-ink"
        enterKeyHint="done"
      />
      <label htmlFor={`${id}-area`} className="sr-only">
        Area
      </label>
      <select
        id={`${id}-area`}
        value={area.id}
        onChange={(event) => setAreaId(event.target.value)}
        className="h-11 max-w-[42%] flex-none rounded-xl border border-line bg-card px-2.5 text-sm font-semibold text-ink"
      >
        {areas.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
    </form>
  );
}
