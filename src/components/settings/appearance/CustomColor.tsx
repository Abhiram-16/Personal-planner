"use client";

import { useId, useState } from "react";
import { checkCustomColor } from "@/lib/custom-color";

const START = "#2f6b4a";

/**
 * A custom brand colour. It's used only if it passes the same contrast checks
 * as Summit's own palettes; otherwise the nearest readable shade is offered.
 */
export function CustomColor({
  active,
  color,
  onUse,
}: {
  active: boolean;
  color: string | null;
  onUse: (color: string) => void;
}) {
  const id = useId();
  const [picked, setPicked] = useState(color ?? START);
  const check = checkCustomColor(picked);
  const inUse = active && color === picked.toLowerCase();

  return (
    <section className="card flex flex-col gap-3 p-5" aria-labelledby={`${id}-title`}>
      <div>
        <h2 id={`${id}-title`} className="text-[17px]">
          Your own colour
        </h2>
        <p className="mt-0.5 text-sm text-mute">
          Any colour that stays readable. Summit picks matching shades for dark mode.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 font-semibold">
          <input
            type="color"
            value={picked}
            onChange={(event) => setPicked(event.target.value)}
            className="size-11 cursor-pointer rounded-xl border border-line bg-card p-1"
          />
          <span className="font-mono text-sm tabular-nums">{picked.toLowerCase()}</span>
          <span className="sr-only">Pick a colour</span>
        </label>
        {check.ok ? (
          <button
            type="button"
            disabled={inUse}
            onClick={() => onUse(picked.toLowerCase())}
            className="h-11 rounded-[14px] px-4 font-bold disabled:opacity-60"
            style={{ background: check.brand.light.primary, color: check.brand.light.onPrimary }}
          >
            {inUse ? "In use" : "Use this colour"}
          </button>
        ) : null}
      </div>
      {!check.ok && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-card2 p-3" role="status">
          <p className="min-w-0 flex-1 text-sm font-semibold">{check.reason}</p>
          {check.suggestion && (
            <button
              type="button"
              onClick={() => setPicked(check.suggestion!)}
              className="flex h-11 items-center gap-2 rounded-[14px] border border-line bg-card px-3 font-semibold"
            >
              <span
                className="size-5 rounded-full"
                style={{ background: check.suggestion }}
                aria-hidden="true"
              />
              Try {check.suggestion}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
