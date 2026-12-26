import { Icon } from "@/components/icons";

/**
 * A small Summit screen drawn with the live theme colours, so every change
 * shows here (and on the whole page) at once.
 */
export function Preview() {
  return (
    <section
      aria-label="Preview"
      className="overflow-hidden rounded-[24px] border border-line bg-page p-3"
    >
      <div className="flex gap-3 rounded-[20px] bg-bg p-3">
        <div
          className="flex w-11 flex-none flex-col items-center gap-2 rounded-2xl bg-rail py-3 text-rail-ink"
          aria-hidden="true"
        >
          <span className="grid size-8 place-items-center rounded-xl bg-bg text-ink">
            <Icon name="today" className="size-4" />
          </span>
          <Icon name="health" className="size-4 opacity-75" />
          <Icon name="journal" className="size-4 opacity-75" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <p className="text-xl font-semibold">Good morning.</p>
          <p className="-mt-2 text-sm text-mute">3 steps left. Keep climbing.</p>
          <div className="card flex flex-col gap-1 p-3">
            <div className="flex items-center gap-2.5">
              <span
                className="grid size-6 place-items-center rounded-full bg-[#1f9e8f] text-white"
                aria-hidden="true"
              >
                <Icon name="check" className="size-3.5" />
              </span>
              <span className="text-sm font-semibold text-mute line-through">Read 20 pages</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="size-6 rounded-full border-2 border-[#ff6a3d]" aria-hidden="true" />
              <span className="text-sm font-semibold">Move for 30 minutes</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-[12px] bg-primary px-3 py-1.5 text-sm font-bold text-on-primary">
              Mark done
            </span>
            <span className="rounded-full bg-soft px-3 py-1.5 text-sm font-semibold text-soft-ink">
              Gym day
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
