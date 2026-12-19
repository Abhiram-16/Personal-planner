"use client";

import { useId, useState } from "react";

/** A quiet "Add a task" field at the end of an area. Enter adds, Escape clears. */
export function AddTask({ areaName, onAdd }: { areaName: string; onAdd: (title: string) => void }) {
  const [title, setTitle] = useState("");
  const id = useId();

  return (
    <li className="flex min-h-[52px] items-center gap-3 border-t border-line/70 py-1 first:border-t-0">
      <form
        className="flex flex-1 items-center gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const trimmed = title.trim();
          if (!trimmed) return;
          onAdd(trimmed);
          setTitle("");
        }}
      >
        <span
          className="grid size-[30px] flex-none place-items-center rounded-full border-2 border-dashed border-line text-lg leading-none text-mute"
          aria-hidden="true"
        >
          +
        </span>
        <label htmlFor={id} className="sr-only">
          Add a task to {areaName}
        </label>
        <input
          id={id}
          value={title}
          maxLength={500}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setTitle("");
          }}
          placeholder={`Add a task to ${areaName}`}
          className="h-11 min-w-0 flex-1 rounded-xl bg-transparent px-2 -mx-2 font-medium placeholder:text-mute focus:bg-bg/60"
          enterKeyHint="done"
        />
      </form>
    </li>
  );
}
