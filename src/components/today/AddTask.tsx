"use client";

import { useId, useState } from "react";
import type { DayArea } from "@/server/domain/day";

/** The dashed "Add a task" tile: a title and the area it belongs to. Enter adds. */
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
      className="mt-2 flex min-h-[54px] items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-soft-ink/35 bg-soft/55 py-1 pr-1.5 pl-2.5 text-soft-ink focus-within:border-soft-ink/70"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = title.trim();
        if (!trimmed) return;
        onAdd(area, trimmed);
        setTitle("");
      }}
    >
      <span
        className="grid size-7 flex-none place-items-center rounded-[9px] bg-primary text-lg leading-none font-bold text-on-primary"
        aria-hidden="true"
      >
        +
      </span>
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
        className="h-11 min-w-0 flex-1 bg-transparent font-semibold placeholder:text-soft-ink focus:outline-none"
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
