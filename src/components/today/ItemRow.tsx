import { inkOn } from "@/lib/colors";
import type { DayItem } from "@/server/domain/day";

const isUnsaved = (item: DayItem) => item.id.startsWith("new-");

/** One habit or task: a round tick in the area colour, the title, and remove for tasks. */
export function ItemRow({
  item,
  color,
  pop,
  onTick,
  onRemove,
}: {
  item: DayItem;
  color: string;
  pop: boolean;
  onTick: (item: DayItem) => void;
  onRemove: (item: DayItem) => void;
}) {
  const unsaved = isUnsaved(item);
  return (
    <li className="flex min-h-[52px] items-center gap-3 border-t border-line/70 py-1 first:border-t-0">
      <button
        type="button"
        className={`tick${pop ? " tick-pop" : ""}`}
        style={{ "--c": color, "--check": inkOn(color) } as React.CSSProperties}
        aria-pressed={item.done}
        aria-label={item.title}
        disabled={unsaved}
        onClick={() => onTick(item)}
      />
      <span className={`flex-1 font-semibold ${item.done ? "text-mute" : ""}`}>
        <span className={item.done ? "line-through decoration-mute/55 decoration-[1.5px]" : ""}>
          {item.title}
        </span>
        {item.kind === "task" && (
          <small className="block text-[13px] font-medium text-mute">
            {unsaved ? "Saving…" : "Task for today"}
          </small>
        )}
      </span>
      {item.kind === "task" && (
        <button
          type="button"
          className="grid size-11 flex-none place-items-center rounded-xl text-xl text-mute hover:bg-line/60 hover:text-ink disabled:opacity-40"
          aria-label={`Remove ${item.title}`}
          disabled={unsaved}
          onClick={() => onRemove(item)}
        >
          <span aria-hidden="true">×</span>
        </button>
      )}
    </li>
  );
}
