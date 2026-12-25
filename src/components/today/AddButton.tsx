"use client";

/**
 * The + at the start of an add tile. It submits the form, so it adds just like
 * Enter. While nothing is typed it is dimmed, and a click puts the cursor in
 * the field instead.
 */
export function AddButton({
  label,
  inputId,
  empty,
}: {
  label: string;
  inputId: string;
  empty: boolean;
}) {
  return (
    <button
      type="submit"
      aria-label={label}
      className="-my-1 -ml-2 grid size-11 flex-none place-items-center rounded-xl"
      onClick={(event) => {
        if (!empty) return;
        event.preventDefault();
        document.getElementById(inputId)?.focus();
      }}
    >
      <span
        className={`grid size-7 place-items-center rounded-[9px] bg-primary text-lg leading-none font-bold text-on-primary transition-opacity motion-reduce:transition-none ${empty ? "opacity-40" : ""}`}
        aria-hidden="true"
      >
        +
      </span>
    </button>
  );
}
