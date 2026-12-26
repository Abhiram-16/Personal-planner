import { lineColor } from "@/lib/colors";
import type { DayArea, DayItem, DayView } from "@/server/domain/day";
import { AddTask } from "./AddTask";
import { OTHER, progress } from "./apply-change";
import { ItemRow } from "./ItemRow";

/** Today's habits and tasks, grouped by area. State lives in useToday. */
export function HabitsAndTasks({
  view,
  popped,
  onTick,
  onRemove,
  onAdd,
}: {
  view: DayView;
  popped: string | null;
  onTick: (item: DayItem) => void;
  onRemove: (item: DayItem) => void;
  onAdd: (area: DayArea, title: string) => void;
}) {
  const all = [...view.areas.flatMap((a) => a.items), ...view.otherTasks];
  const total = progress(all);
  const groups = [
    ...view.areas,
    { id: "other", name: OTHER.name, color: OTHER.color, items: view.otherTasks },
  ].filter((group) => group.items.length > 0);

  return (
    <section className="card p-5" aria-labelledby="ht-title">
      <div className="mb-3 flex items-center gap-2.5">
        <h2 id="ht-title" className="text-[17px]">
          Habits and tasks
        </h2>
        <span className="text-sm font-semibold text-mute tabular-nums">
          {total.done}/{total.total}
        </span>
      </div>

      {groups.length === 0 && (
        <p className="mb-2 text-mute">Nothing planned for today. Add a first task below.</p>
      )}

      {groups.map((group) => (
        <AreaGroup key={group.id} area={group}>
          {group.items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              color={group.color}
              pop={popped === item.id}
              onTick={onTick}
              onRemove={onRemove}
            />
          ))}
        </AreaGroup>
      ))}

      <AddTask areas={view.areas} onAdd={onAdd} />
    </section>
  );
}

function AreaGroup({ area, children }: { area: DayArea; children: React.ReactNode }) {
  const { done, total } = progress(area.items);
  const headingId = `area-${area.id}`;
  return (
    <div className="mt-3.5 first-of-type:mt-0">
      <div className="mb-1 flex items-center gap-2 px-1">
        <span className="size-2.5 flex-none rounded-full" style={{ background: area.color }} />
        <h3 id={headingId} className="font-sans text-[15px] font-bold tracking-normal">
          {area.name}
        </h3>
        <span className="ml-auto text-[13px] font-semibold text-mute tabular-nums">
          {done}/{total}
        </span>
        <span
          className="h-[5px] w-20 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-labelledby={headingId}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
        >
          <span
            className="block h-full rounded-full transition-[width] duration-500 ease-(--ease)"
            style={{
              width: total ? `${(done / total) * 100}%` : 0,
              background: lineColor(area.color),
            }}
          />
        </span>
      </div>
      <ul className="m-0 list-none p-0" aria-labelledby={headingId}>
        {children}
      </ul>
    </div>
  );
}
