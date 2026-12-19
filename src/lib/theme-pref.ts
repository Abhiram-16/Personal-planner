/**
 * The viewer's Light / Dark / System choice. It lives in a cookie so a tiny
 * script in <head> can apply it before the first paint (no flash), and so
 * the server can read it later (Day 9b). "System" follows the device.
 */

export type ThemePref = "system" | "light" | "dark";

export const THEME_COOKIE = "theme";
export const THEME_EVENT = "summit:theme";

export function isThemePref(value: unknown): value is ThemePref {
  return value === "system" || value === "light" || value === "dark";
}

/** Runs in <head> before anything paints. Keep it tiny and dependency-free. */
export const THEME_SCRIPT = `(function(){try{var d=document.documentElement,m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(system|light|dark)/),q=matchMedia("(prefers-color-scheme: dark)");d.dataset.themePref=m?m[1]:"system";var a=function(){var p=d.dataset.themePref;d.dataset.theme=p==="dark"||(p==="system"&&q.matches)?"dark":"light"};a();q.addEventListener("change",a);addEventListener("${THEME_EVENT}",a)}catch(e){}})();`;

/** Saves a choice for a year and applies it at once. */
export function setThemePref(pref: ThemePref): void {
  document.cookie = `${THEME_COOKIE}=${pref}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.dataset.themePref = pref;
  dispatchEvent(new Event(THEME_EVENT));
}
