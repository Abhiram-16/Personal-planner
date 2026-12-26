"use client";

import { useSyncExternalStore } from "react";
import { saveAppearanceAction } from "@/app/settings/actions";
import { Icon, type IconName } from "@/components/icons";
import { isThemePref, setThemePref, THEME_EVENT, type ThemePref } from "@/lib/theme-pref";

const OPTIONS: { value: ThemePref; label: string; icon: IconName }[] = [
  { value: "system", label: "System", icon: "system" },
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
];

function subscribe(onChange: () => void) {
  addEventListener(THEME_EVENT, onChange);
  return () => removeEventListener(THEME_EVENT, onChange);
}

const getSnapshot = (): ThemePref => {
  const pref = document.documentElement.dataset.themePref;
  return isThemePref(pref) ? pref : "system";
};

/**
 * System / Light / Dark. The choice applies at once, is kept in a cookie for
 * the first paint, and is saved to the profile so other devices follow.
 */
export function ThemeSwitch() {
  // Null on the server: the saved choice is only known in the browser.
  const pref = useSyncExternalStore(subscribe, getSnapshot, () => null);
  return (
    <div
      role="group"
      aria-label="Theme"
      className="flex rounded-[14px] border border-line bg-card p-1"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={pref === option.value}
          aria-label={option.label}
          title={option.label}
          onClick={() => {
            setThemePref(option.value);
            // A failed save only means other devices don't follow this time.
            saveAppearanceAction({ theme: option.value }).catch(() => {});
          }}
          className="flex h-9 min-w-10 items-center justify-center gap-1.5 rounded-[10px] px-2.5 text-sm font-semibold text-mute transition-colors hover:text-ink aria-pressed:bg-card2 aria-pressed:text-ink"
        >
          <Icon name={option.icon} className="size-4" />
          {option.value === "system" && (
            <span className="hidden lg:inline" aria-hidden="true">
              System
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
