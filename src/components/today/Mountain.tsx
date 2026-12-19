import { useId } from "react";
import { lightPosition, type Sky } from "@/lib/sky";
import { SUMMIT, TRAIL, trailPoints } from "@/lib/trail";

export type Step = { color: string; done: boolean };

const STARS = Array.from({ length: 30 }, (_, i) => ({
  x: (i * 137) % 900,
  y: ((i * 61) % 170) + 10,
  r: i % 3 ? 1 : 1.6,
  opacity: 0.4 + (i % 4) / 8,
}));

/**
 * The day as a climb. Each step on the trail is one habit or task; done steps
 * light up in their area colour, the climber stands on the latest one, and a
 * flag goes up on the summit when everything is done. The sky follows the
 * clock; before the clock is known (server render) it stays neutral.
 *
 * `steps` should list done steps first, so the lit part is the path behind
 * the climber.
 */
export function Mountain({
  steps,
  sky,
  hours,
  className,
}: {
  steps: Step[];
  sky: Sky | null;
  hours: number | null;
  className?: string;
}) {
  const id = useId();
  const points = trailPoints(steps.length);
  const done = steps.filter((s) => s.done).length;
  const summit = steps.length > 0 && done === steps.length;
  const climber = done > 0 ? points[done - 1]! : TRAIL[0]!;
  const big = steps.length > 24;
  const light = sky && hours !== null ? lightPosition(hours, sky) : null;

  return (
    <svg
      viewBox="0 0 900 380"
      preserveAspectRatio="xMaxYMid slice"
      className={className}
      role="img"
      aria-label={`Mountain trail: ${done} of ${steps.length} steps climbed${summit ? ", summit reached" : ""}`}
    >
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0"
            style={{ stopColor: sky?.top ?? "var(--bg-glow)", transition: "stop-color 1s" }}
          />
          <stop
            offset="1"
            style={{ stopColor: sky?.bottom ?? "var(--bg-glow)", transition: "stop-color 1s" }}
          />
        </linearGradient>
        <linearGradient id={`${id}peak`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--peak)" }} />
          <stop offset="1" style={{ stopColor: "color-mix(in srgb, var(--peak) 75%, #000)" }} />
        </linearGradient>
        <linearGradient id={`${id}fog`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.55" style={{ stopColor: "var(--card)", stopOpacity: 0 }} />
          <stop offset="1" style={{ stopColor: "var(--card)", stopOpacity: 0.9 }} />
        </linearGradient>
      </defs>

      <rect width="900" height="380" style={{ fill: "var(--bg-glow)" }} />
      <rect
        width="900"
        height="380"
        fill={`url(#${id}sky)`}
        style={{ opacity: sky ? 1 : 0, transition: "opacity 0.6s" }}
      />

      {sky && sky.night > 0 && (
        <g style={{ opacity: sky.night }}>
          {STARS.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.opacity} />
          ))}
        </g>
      )}
      {sky && light && (
        <circle
          cx={light.x}
          cy={light.y}
          r={summit ? 42 : 32}
          fill={sky.light}
          opacity={sky.night ? 0.9 : 1}
        />
      )}

      <path
        d="M0 380 V300 L120 255 L230 292 L340 246 L450 290 L560 260 V380Z M760 380 L850 262 L900 282 V380Z"
        style={{ fill: "var(--far)" }}
        opacity={0.8}
      />
      <path
        d="M0 380 V334 L140 304 L270 338 L360 322 V380Z"
        style={{ fill: "var(--mid)" }}
        opacity={0.85}
      />
      <path d="M300 380 L640 70 L980 380Z" fill={`url(#${id}peak)`} />
      <path
        d="M640 70 L565 123 L595 116 L614 131 L638 116 L662 133 L684 116 L716 123Z"
        style={{ fill: "var(--snow)" }}
      />
      {/* Fog blends the foot of the mountain into the card. It sits under the
          trail so the steps already climbed stay bright. */}
      <rect width="900" height="380" fill={`url(#${id}fog)`} />

      <path
        d={`M${TRAIL.map((p) => p.join(" ")).join(" L")}`}
        fill="none"
        stroke="#fff"
        strokeWidth={2.5}
        strokeDasharray="2 9"
        strokeLinecap="round"
        opacity={0.6}
      />

      {points.map(([x, y], i) =>
        steps[i]!.done ? (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={big ? 6 : 8}
            fill={steps[i]!.color}
            stroke="#fff"
            strokeWidth={2.5}
          />
        ) : (
          <circle key={i} cx={x} cy={y} r={big ? 4 : 5} fill="#fff" opacity={0.55} />
        ),
      )}

      {summit ? (
        <g transform={`translate(${SUMMIT[0]} ${SUMMIT[1]})`} className="flag-rise">
          <path d="M0 0 V-38" stroke="var(--ink)" strokeWidth={3} />
          <path d="M0 -38 L28 -30 L0 -22Z" style={{ fill: "var(--acc)" }} />
        </g>
      ) : (
        <g
          style={{
            transform: `translate(${climber[0]}px, ${climber[1] - 24}px)`,
            transition: "transform 0.5s ease-out",
          }}
        >
          <circle r={8} style={{ fill: "var(--acc)" }} stroke="#fff" strokeWidth={2} />
          <path
            d="M0 8 V20"
            style={{ stroke: "var(--acc)" }}
            strokeWidth={4}
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}
