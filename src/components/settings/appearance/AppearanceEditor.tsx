"use client";

import { useRef, useState, useTransition } from "react";
import { saveAppearanceAction } from "@/app/settings/actions";
import {
  type Appearance,
  applyAppearance,
  BACKGROUND_NAMES,
  type Glow,
  PALETTE_NAMES,
  type TextSize,
} from "@/lib/appearance";
import { BACKGROUND_LABELS, BACKGROUNDS, PALETTE_LABELS, PALETTES } from "@/lib/theme";
import type { ThemePref } from "@/lib/theme-pref";
import { Icon, type IconName } from "@/components/icons";
import { Choice, ChoiceGroup } from "./Choice";
import { CustomColor } from "./CustomColor";
import { Preview } from "./Preview";

const THEMES: { value: ThemePref; label: string; icon: IconName }[] = [
  { value: "system", label: "System", icon: "system" },
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
];

const SIZES: { value: TextSize; label: string; scale: string }[] = [
  { value: "m", label: "Default", scale: "text-base" },
  { value: "l", label: "Large", scale: "text-lg" },
  { value: "xl", label: "Larger", scale: "text-xl" },
];

const GLOW_LABELS: Record<Glow, string> = {
  off: "Off",
  soft: "Soft",
  normal: "Normal",
  strong: "Strong",
};

type Status = "idle" | "saving" | "saved" | "error";

/**
 * Settings > Appearance. Each choice applies at once, to this page and the
 * preview, then saves to the profile so it follows the user to other devices.
 */
export function AppearanceEditor({ saved }: { saved: Appearance }) {
  const [look, setLook] = useState(saved);
  const [status, setStatus] = useState<Status>("idle");
  const [, startTransition] = useTransition();
  const latest = useRef(0);

  function change(part: Partial<Appearance>) {
    const next = { ...look, ...part };
    setLook(next);
    applyAppearance(next);
    const asked = ++latest.current;
    setStatus("saving");
    startTransition(async () => {
      try {
        await saveAppearanceAction({
          ...part,
          customColor: part.customColor ?? undefined,
        });
        if (asked === latest.current) setStatus("saved");
      } catch {
        if (asked === latest.current) setStatus("error");
      }
    });
  }

  return (
    <div className="grid gap-[18px] lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="flex flex-col gap-[18px]">
        <ChoiceGroup title="Theme" hint="System follows your device." columns="grid-cols-3">
          {THEMES.map((t) => (
            <Choice
              key={t.value}
              name="theme"
              value={t.value}
              label={t.label}
              checked={look.theme === t.value}
              onChange={() => change({ theme: t.value })}
            >
              <Icon name={t.icon} />
            </Choice>
          ))}
        </ChoiceGroup>

        <ChoiceGroup
          title="Palette"
          hint="Buttons, the rail and soft tints. The climb stays coral."
          columns="grid-cols-3 sm:grid-cols-5"
        >
          {PALETTE_NAMES.map((name) => (
            <Choice
              key={name}
              name="palette"
              value={name}
              label={PALETTE_LABELS[name]}
              checked={look.palette === name}
              onChange={() => change({ palette: name })}
            >
              <Halves left={PALETTES[name].light.primary} right={PALETTES[name].dark.primary} />
            </Choice>
          ))}
        </ChoiceGroup>

        <CustomColor
          active={look.palette === "custom"}
          color={look.customColor}
          onUse={(color) => change({ palette: "custom", customColor: color })}
        />

        <ChoiceGroup
          title="Background"
          hint="The page, cards and text."
          columns="grid-cols-3 sm:grid-cols-5"
        >
          {BACKGROUND_NAMES.map((name) => (
            <Choice
              key={name}
              name="background"
              value={name}
              label={BACKGROUND_LABELS[name]}
              checked={look.background === name}
              onChange={() => change({ background: name })}
            >
              <Halves left={BACKGROUNDS[name].light.bg} right={BACKGROUNDS[name].dark.bg} ring />
            </Choice>
          ))}
        </ChoiceGroup>

        <ChoiceGroup title="Text size" hint="Scales everything evenly." columns="grid-cols-3">
          {SIZES.map((s) => (
            <Choice
              key={s.value}
              name="text"
              value={s.value}
              label={s.label}
              checked={look.textSize === s.value}
              onChange={() => change({ textSize: s.value })}
            >
              <span className={`${s.scale} leading-none font-semibold`} aria-hidden="true">
                Aa
              </span>
            </Choice>
          ))}
        </ChoiceGroup>

        <ChoiceGroup
          title="Sky glow"
          hint="How much the time-of-day sky tints the page."
          columns="grid-cols-4"
        >
          {(Object.keys(GLOW_LABELS) as Glow[]).map((g) => (
            <Choice
              key={g}
              name="glow"
              value={g}
              label={GLOW_LABELS[g]}
              checked={look.glow === g}
              onChange={() => change({ glow: g })}
            >
              <GlowDot strength={g} />
            </Choice>
          ))}
        </ChoiceGroup>
      </div>

      <div className="flex flex-col gap-2 lg:sticky lg:top-6">
        <Preview />
        <p className="px-1 text-sm text-mute" role="status" aria-live="polite">
          {status === "saving" && "Saving…"}
          {status === "saved" && "Saved. It follows you to your other devices."}
          {status === "error" && "Not saved. Check your connection and try again."}
          {status === "idle" && "Changes apply at once and save to your account."}
        </p>
      </div>
    </div>
  );
}

/** A circle split in two: the light theme's colour and the dark theme's. */
function Halves({ left, right, ring }: { left: string; right: string; ring?: boolean }) {
  return (
    <span
      className={`size-10 rounded-full ${ring ? "border border-line" : ""}`}
      style={{ background: `linear-gradient(135deg, ${left} 50%, ${right} 50%)` }}
      aria-hidden="true"
    />
  );
}

const GLOW_OPACITY: Record<Glow, number> = { off: 0, soft: 0.35, normal: 0.7, strong: 1 };

function GlowDot({ strength }: { strength: Glow }) {
  return (
    <span
      className="size-10 rounded-full border border-line"
      style={{
        background: `radial-gradient(circle at 50% 20%, rgb(255 190 140 / ${GLOW_OPACITY[strength]}), transparent 70%)`,
      }}
      aria-hidden="true"
    />
  );
}
