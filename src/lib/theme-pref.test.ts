import { describe, expect, it } from "vitest";
import { isThemePref, THEME_SCRIPT } from "@/lib/theme-pref";

/** Runs the head script against a fake document and returns data-theme. */
function run(cookie: string, systemDark: boolean) {
  const dataset: Record<string, string> = {};
  const listeners: Record<string, () => void> = {};
  const scope = {
    document: { documentElement: { dataset }, cookie },
    matchMedia: () => ({ matches: systemDark, addEventListener: () => undefined }),
    addEventListener: (name: string, fn: () => void) => (listeners[name] = fn),
  };
  new Function(...Object.keys(scope), THEME_SCRIPT)(...Object.values(scope));
  return { dataset, listeners };
}

describe("THEME_SCRIPT", () => {
  it("follows the device when nothing is saved", () => {
    expect(run("", true).dataset).toEqual({ themePref: "system", theme: "dark" });
    expect(run("", false).dataset).toEqual({ themePref: "system", theme: "light" });
  });

  it("uses a saved choice over the device", () => {
    expect(run("a=1; theme=light", true).dataset.theme).toBe("light");
    expect(run("theme=dark", false).dataset.theme).toBe("dark");
  });

  it("ignores a cookie it doesn't understand", () => {
    expect(run("theme=purple", false).dataset).toEqual({ themePref: "system", theme: "light" });
  });

  it("re-applies when the choice changes", () => {
    const { dataset, listeners } = run("", false);
    dataset.themePref = "dark";
    listeners["summit:theme"]?.();
    expect(dataset.theme).toBe("dark");
  });
});

describe("isThemePref", () => {
  it("accepts only the three choices", () => {
    expect(["system", "light", "dark"].every(isThemePref)).toBe(true);
    expect(isThemePref("sepia")).toBe(false);
  });
});
