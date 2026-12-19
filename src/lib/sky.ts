/**
 * The sky over the mountain follows the local clock. Four looks (morning,
 * day, dusk, night) are pinned to hours, and the sky blends smoothly between
 * them. Only the scene and the page glow change; cards and text never do.
 */

export type Sky = {
  /** Gradient top and bottom. */
  top: string;
  bottom: string;
  /** Sun by day, moon by night. */
  light: string;
  /** 0 by day, 1 at night: fades the stars in and the moon over the sun. */
  night: number;
};

const MORNING: Sky = { top: "#ffd9b8", bottom: "#cfe3f2", light: "#ffd27a", night: 0 };
const DAY: Sky = { top: "#bcdcf0", bottom: "#e8f3fa", light: "#ffe2a3", night: 0 };
const DUSK: Sky = { top: "#f4a98c", bottom: "#c9b6dd", light: "#ff9a6b", night: 0 };
const NIGHT: Sky = { top: "#0e1a2b", bottom: "#24324a", light: "#e9e4d0", night: 1 };

/** [hour, look]. Between two pins the sky blends; it wraps past midnight. */
const PINS: [number, Sky][] = [
  [5, NIGHT],
  [7, MORNING],
  [10, DAY],
  [16, DAY],
  [18.5, DUSK],
  [20.5, NIGHT],
];

function mixHex(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  const out = [1, 3, 5].map((i) => {
    const value = Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t);
    return value.toString(16).padStart(2, "0");
  });
  return `#${out.join("")}`;
}

function mix(a: Sky, b: Sky, t: number): Sky {
  return {
    top: mixHex(a.top, b.top, t),
    bottom: mixHex(a.bottom, b.bottom, t),
    light: mixHex(a.light, b.light, t),
    night: a.night + (b.night - a.night) * t,
  };
}

/** The sky at a local time, given as hours since midnight (14.5 is 2:30 pm). */
export function skyAt(hours: number): Sky {
  const h = ((hours % 24) + 24) % 24;
  for (let i = 0; i < PINS.length; i++) {
    const [fromHour, from] = PINS[i]!;
    const [nextHour, to] = PINS[(i + 1) % PINS.length]!;
    const toHour = nextHour > fromHour ? nextHour : nextHour + 24;
    const at = h >= fromHour ? h : h + 24;
    if (at >= fromHour && at < toHour) return mix(from, to, (at - fromHour) / (toHour - fromHour));
  }
  return NIGHT;
}

/**
 * Where the sun or moon sits in the 900 x 380 scene: the sun rises on the
 * right, arcs high at midday and sets low by dusk; the moon rides high.
 */
export function lightPosition(hours: number, sky: Sky): { x: number; y: number } {
  const h = ((hours % 24) + 24) % 24;
  const dayProgress = Math.min(Math.max((h - 6) / 13.5, 0), 1); // 6 am to 7:30 pm
  const sun = { x: 790 + 70 * dayProgress, y: 230 - 165 * Math.sin(Math.PI * dayProgress) };
  const moon = { x: 830, y: 80 };
  return {
    x: sun.x + (moon.x - sun.x) * sky.night,
    y: sun.y + (moon.y - sun.y) * sky.night,
  };
}
