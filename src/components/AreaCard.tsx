/** An empty life-area card. Habits and tasks arrive on Day 4. */
export function AreaCard({ name, color }: { name: string; color: string }) {
  return (
    <article className="flex flex-col gap-2.5 rounded-card bg-card p-[18px]">
      <div className="flex items-center gap-2.5">
        <span className="size-3.5 flex-none rounded-full" style={{ background: color }} />
        <h3 className="flex-1 text-[19px] font-semibold">{name}</h3>
        <span className="text-sm font-semibold text-mute">0/0</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-md bg-line" aria-hidden="true" />
      <p className="py-1 text-[15px] text-mute">Nothing here yet.</p>
    </article>
  );
}
