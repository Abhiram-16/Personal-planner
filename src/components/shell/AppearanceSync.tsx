"use client";

import { useEffect } from "react";
import { type Appearance, applyAppearance, LOOK_EVENT, syncBrowserBar } from "@/lib/appearance";
import { THEME_EVENT } from "@/lib/theme-pref";

/**
 * Brings this browser in line with the look saved on the profile, such as on
 * a new device or after a change made elsewhere, and keeps the browser's own
 * bar in the same colours. Renders nothing.
 */
export function AppearanceSync({ saved }: { saved: Appearance }) {
  useEffect(() => applyAppearance(saved), [saved]);

  useEffect(() => {
    syncBrowserBar();
    const dark = matchMedia("(prefers-color-scheme: dark)");
    addEventListener(THEME_EVENT, syncBrowserBar);
    addEventListener(LOOK_EVENT, syncBrowserBar);
    dark.addEventListener("change", syncBrowserBar);
    return () => {
      removeEventListener(THEME_EVENT, syncBrowserBar);
      removeEventListener(LOOK_EVENT, syncBrowserBar);
      dark.removeEventListener("change", syncBrowserBar);
    };
  }, []);

  return null;
}
