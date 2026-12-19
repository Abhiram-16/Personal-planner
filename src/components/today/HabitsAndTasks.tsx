import type { DayArea, DayItem, DayView } from "@/server/domain/day";
import { AddTask } from "./AddTask";
import { progress } from "./apply-change";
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

  return (
    <section className="rounded-hero bg-card px-[18px] pt-[18px] pb-3" aria-labelledby="ht-title">
      <div className="mb-1.5 flex items-center gap-2.5">
        <h2 id="ht-title" className="flex-1 text-lg font-semibold">
          Habits and tasks
        </h2>
        <span className="text-sm font-bold text-mute tabular-nums">
          {total.done}/{total.total}
        </span>
      </div>

      {view.areas.map((area) => (
        <AreaGroup key={area.id} area={area}>
          {area.items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              color={area.color}
              pop={popped === item.id}
              onTick={onTick}
              onRemove={onRemove}
            />
          ))}
          <AddTask areaName={area.name} onAdd={(title) => onAdd(area, title)} />
        </AreaGroup>
      ))}

      {view.otherTasks.length > 0 && (
        <AreaGroup area={{ id: "other", name: "Other", color: "#8a6d55", items: view.otherTasks }}>
          {view.otherTasks.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              color="#8a6d55"
              pop={popped === item.id}
              onTick={onTick}
              onRemove={onRemove}
            />
          ))}
        </AreaGroup>
      )}
    </section>
  );
}

function AreaGroup({ area, children }: { area: DayArea; children: React.ReactNode }) {
  const { done, total } = progress(area.items);
  const headingId = `area-${area.id}`;
  return (
    <div className="mt-3 first-of-type:mt-1">
      <div className="flex items-center gap-2 text-[15px] font-bold">
        <span className="size-2.5 flex-none rounded-full" style={{ background: area.color }} />
        <h3 id={headingId} className="font-sans text-[15px] font-bold">
          {area.name}
        </h3>
        <span className="ml-auto text-[13px] text-mute tabular-nums">
          {done}/{total}
        </span>
        <span
          className="h-1.5 w-[clamp(60px,18%,120px)] overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-labelledby={headingId}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
        >
          <span
            className="block h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: total ? `${(done / total) * 100}%` : 0, background: area.color }}
          />
        </span>
      </div>
      <ul className="m-0 list-none p-0" aria-labelledby={headingId}>
        {children}
      </ul>
    </div>
  );
}
