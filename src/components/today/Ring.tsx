/** A progress ring. `value` runs from 0 to 1; the arc starts at the top. */
export function Ring({
  value,
  size,
  stroke,
  color,
  track,
}: {
  value: number;
  size: number;
  stroke: number;
  color: string;
  track: string;
}) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const c = size / 2;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      className="flex-none"
    >
      <circle cx={c} cy={c} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      <circle
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${length * Math.min(Math.max(value, 0), 1)} ${length}`}
        transform={`rotate(-90 ${c} ${c})`}
        style={{ transition: "stroke-dasharray 0.6s var(--ease)" }}
      />
    </svg>
  );
}
