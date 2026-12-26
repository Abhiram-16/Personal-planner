"use client";

import { useId, useState } from "react";
import { formatTime } from "@/lib/dates";
import { Icon } from "@/components/icons";
import type { DayType } from "@/server/domain/day";
import type { AreaSetting, HabitSetting } from "@/server/domain/areas";
import type { AreaOps, HabitChange } from "./use-area-settings";
import { field, iconButton, primaryButton, quietButton } from "./ui";

/** "7:00 AM · Gym day" or "Any time · Every day". */
export function habitMeta(habit: HabitSetting, dayTypes: DayType[]): string {
  const time = habit.time ? formatTime(habit.time) : "Any time";
  const days =
    habit.dayTypeIds === null
      ? "Every day"
      : dayTypes
          .filter((t) => habit.dayTypeIds!.includes(t.id))
          .map((t) => t.name)
          .join(", ") || "Every day";
  return `${time} · ${days}`;
}

/** One habit in Settings: its name and when it runs, with an editor behind Edit. */
export function HabitRow({
  habit,
  areas,
  dayTypes,
  first,
  last,
  editing,
  onEdit,
  ops,
}: {
  habit: HabitSetting;
  areas: AreaSetting[];
  dayTypes: DayType[];
  first: boolean;
  last: boolean;
  editing: boolean;
  onEdit: (open: boolean) => void;
  ops: AreaOps;
}) {
  return (
    <li className="rounded-2xl border border-transparent has-[form]:border-line has-[form]:bg-card2/40">
      <div className="flex min-h-[54px] items-center gap-3 px-2 py-1">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{habit.title}</span>
          <small className="block text-[13px] font-medium text-mute">
            {habitMeta(habit, dayTypes)}
          </small>
        </span>
        <button
          type="button"
          className={iconButton}
          aria-label={`Edit ${habit.title}`}
          aria-expanded={editing}
          onClick={() => onEdit(!editing)}
        >
          <Icon name={editing ? "close" : "edit"} />
        </button>
      </div>
      {editing && (
        <HabitForm
          habit={habit}
          areas={areas}
          dayTypes={dayTypes}
          first={first}
          last={last}
          ops={ops}
          onClose={() => onEdit(false)}
        />
      )}
    </li>
  );
}

function HabitForm({
  habit,
  areas,
  dayTypes,
  first,
  last,
  ops,
  onClose,
}: {
  habit: HabitSetting;
  areas: AreaSetting[];
  dayTypes: DayType[];
  first: boolean;
  last: boolean;
  ops: AreaOps;
  onClose: () => void;
}) {
  const id = useId();
  const [title, setTitle] = useState(habit.title);
  const [areaId, setAreaId] = useState(habit.areaId);
  const [time, setTime] = useState(habit.time ?? "");
  const [days, setDays] = useState<string[] | null>(habit.dayTypeIds);

  function toggleDay(dayTypeId: string) {
    const list = days ?? [];
    const next = list.includes(dayTypeId)
      ? list.filter((d) => d !== dayTypeId)
      : [...list, dayTypeId];
    setDays(next.length > 0 ? next : null);
  }

  return (
    <form
      className="flex flex-col gap-3 px-2 pt-1 pb-3"
      onSubmit={(event) => {
        event.preventDefault();
        const change: HabitChange = {};
        const trimmed = title.trim();
        if (trimmed && trimmed !== habit.title) change.title = trimmed;
        if (areaId !== habit.areaId) change.areaId = areaId;
        if ((time || null) !== habit.time) change.time = time || null;
        if (JSON.stringify(days) !== JSON.stringify(habit.dayTypeIds)) change.dayTypeIds = days;
        if (Object.keys(change).length > 0) ops.updateHabit(habit, change);
        onClose();
      }}
    >
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Name
        <input
          className={field}
          value={title}
          maxLength={200}
          required
          onChange={(event) => setTitle(event.target.value)}
          autoFocus
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Area
          <select
            className={field}
            value={areaId}
            onChange={(event) => setAreaId(event.target.value)}
          >
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-1 text-sm font-semibold">
          <label htmlFor={`${id}-time`}>Time</label>
          <div className="flex items-center gap-1">
            <input
              id={`${id}-time`}
              type="time"
              className={field}
              value={time}
              aria-describedby={`${id}-time-hint`}
              onChange={(event) => setTime(event.target.value)}
            />
            {time && (
              <button type="button" className={quietButton} onClick={() => setTime("")}>
                Any time
              </button>
            )}
          </div>
          <span id={`${id}-time-hint`} className="text-[13px] font-medium text-mute">
            {time ? "Shows in the schedule." : "No set time: it stays in its area."}
          </span>
        </div>
      </div>
      {dayTypes.length > 0 && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 text-sm font-semibold">Runs on</legend>
          <div className="flex flex-wrap gap-1.5">
            <Chip pressed={days === null} onClick={() => setDays(null)}>
              Every day
            </Chip>
            {dayTypes.map((t) => (
              <Chip
                key={t.id}
                pressed={days?.includes(t.id) ?? false}
                onClick={() => toggleDay(t.id)}
              >
                {t.name}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
      <div className="flex flex-wrap items-center gap-1 border-t border-line pt-3">
        <button
          type="button"
          className={iconButton}
          aria-label={`Move ${habit.title} up`}
          disabled={first}
          onClick={() => ops.moveHabit(habit, -1)}
        >
          <Icon name="up" />
        </button>
        <button
          type="button"
          className={iconButton}
          aria-label={`Move ${habit.title} down`}
          disabled={last}
          onClick={() => ops.moveHabit(habit, 1)}
        >
          <Icon name="down" />
        </button>
        <button
          type="button"
          className={quietButton}
          onClick={() => {
            ops.archiveHabit(habit, true);
            onClose();
          }}
        >
          <Icon name="archive" />
          Archive
        </button>
        <span className="ml-auto flex gap-1">
          <button type="button" className={quietButton} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={primaryButton} disabled={!title.trim()}>
            Save
          </button>
        </span>
      </div>
    </form>
  );
}

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className="h-11 rounded-full border border-line bg-card px-3.5 text-sm font-semibold text-mute hover:text-ink aria-pressed:border-transparent aria-pressed:bg-soft aria-pressed:text-soft-ink"
    >
      {children}
    </button>
  );
}
