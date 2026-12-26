"use client";

/**
 * One option in a group of radio buttons drawn as a tile. The real radio is
 * hidden but still focusable, so arrow keys move between options and the
 * focus ring shows on the tile.
 */
export function Choice({
  name,
  value,
  checked,
  onChange,
  label,
  children,
  className = "",
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      className={`relative flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-[1.5px] p-2.5 text-sm font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${checked ? "border-ink bg-card2 text-ink" : "border-line text-mute hover:text-ink"} ${className}`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="sr-only"
      />
      {children}
      <span>{label}</span>
    </label>
  );
}

/** A titled group of choices. */
export function ChoiceGroup({
  title,
  hint,
  children,
  columns,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  columns: string;
}) {
  return (
    <fieldset className="card p-5">
      <legend className="float-left w-full">
        <span className="block text-[17px] font-semibold">{title}</span>
        {hint && <span className="mt-0.5 block text-sm text-mute">{hint}</span>}
      </legend>
      <div className={`clear-both grid gap-2 pt-3 ${columns}`}>{children}</div>
    </fieldset>
  );
}
