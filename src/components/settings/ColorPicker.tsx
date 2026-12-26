"use client";

import { AREA_COLOR_NAMES, AREA_COLORS } from "@/lib/area-colors";
import { inkOn } from "@/lib/colors";
import { Icon } from "@/components/icons";

/** The area colours as a row of round swatches. Arrow keys move the choice. */
export function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-1">
      {AREA_COLORS.map((color, i) => {
        const checked = color === value;
        return (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={AREA_COLOR_NAMES[color]}
            title={AREA_COLOR_NAMES[color]}
            tabIndex={checked || (!AREA_COLORS.includes(value as never) && i === 0) ? 0 : -1}
            onClick={() => onChange(color)}
            onKeyDown={(event) => {
              const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
              if (!step) return;
              event.preventDefault();
              const next = AREA_COLORS[(i + step + AREA_COLORS.length) % AREA_COLORS.length]!;
              onChange(next);
              const group = event.currentTarget.parentElement;
              (group?.children[AREA_COLORS.indexOf(next)] as HTMLElement | undefined)?.focus();
            }}
            className="grid size-11 place-items-center rounded-full"
          >
            <span
              className={`grid size-8 place-items-center rounded-full ring-offset-2 ring-offset-card ${checked ? "ring-2" : ""}`}
              style={
                {
                  background: color,
                  color: inkOn(color),
                  "--tw-ring-color": color,
                } as React.CSSProperties
              }
              aria-hidden="true"
            >
              {checked && <Icon name="check" className="size-4" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
