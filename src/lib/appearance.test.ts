import { describe, expect, it } from "vitest";
import {
  brandCookie,
  brandCss,
  DEFAULT_APPEARANCE,
  LOOK_SCRIPT,
  lookCookie,
} from "@/lib/appearance";
import { checkCustomColor } from "@/lib/custom-color";

const custom = checkCustomColor("#2f6b4a");
if (!custom.ok) throw new Error("test colour should pass");
const brand = custom.brand;

/** Runs the head script against a fake document. */
function run(cookie: string) {
  const dataset: Record<string, string> = {};
  const added: { id: string; textContent: string }[] = [];
  const document = {
    documentElement: { dataset },
    cookie,
    createElement: () => ({ id: "", textContent: "" }),
    head: { appendChild: (el: { id: string; textContent: string }) => added.push(el) },
  };
  new Function("document", LOOK_SCRIPT)(document);
  return { dataset, added };
}

describe("lookCookie and brandCookie", () => {
  it("writes the look without the theme", () => {
    expect(lookCookie(DEFAULT_APPEARANCE)).toBe("ember.stone.m.normal");
  });

  it("writes a brand as 12 colours, light then dark", () => {
    const value = brandCookie(brand);
    expect(value.split(".")).toHaveLength(12);
    expect(value.startsWith("2f6b4a.")).toBe(true);
  });

  it("writes CSS for the custom palette in both themes", () => {
    const css = brandCss(brand);
    expect(css).toContain(':root[data-palette="custom"]{--primary:#2f6b4a;');
    expect(css).toContain(':root[data-theme="dark"][data-palette="custom"]{--primary:');
  });
});

describe("LOOK_SCRIPT", () => {
  it("does nothing without a cookie", () => {
    expect(run("theme=dark")).toEqual({ dataset: {}, added: [] });
  });

  it("applies a saved look", () => {
    const { dataset, added } = run("theme=dark; look=lake.mist.xl.soft; x=1");
    expect(dataset).toEqual({ palette: "lake", background: "mist", text: "xl", glow: "soft" });
    expect(added).toEqual([]);
  });

  it("adds a custom palette's colours from the brand cookie", () => {
    const { dataset, added } = run(`look=custom.stone.m.normal; brand=${brandCookie(brand)}`);
    expect(dataset.palette).toBe("custom");
    expect(added).toHaveLength(1);
    expect(added[0]!.id).toBe("custom-brand");
    expect(added[0]!.textContent).toBe(brandCss(brand));
  });

  it.each([
    "look=ember.stone.s.normal",
    "look=ember.stone.m.bright",
    "look=Ember.stone.m.normal",
    'look=ember.stone.m.normal"><script>',
  ])("ignores a cookie it doesn't understand: %s", (cookie) => {
    expect(run(cookie).dataset).toEqual({});
  });

  it("ignores a broken brand cookie", () => {
    const { dataset, added } = run("look=custom.stone.m.normal; brand=zzzzzz");
    expect(dataset.palette).toBe("custom");
    expect(added).toEqual([]);
  });
});
