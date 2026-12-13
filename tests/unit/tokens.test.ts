import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import tokens from "../../design/tokens.json";

const css = readFileSync(new URL("../../src/styles/tokens.css", import.meta.url), "utf8");

function cssVars(source: string): Map<string, string> {
  const vars = new Map<string, string>();
  for (const m of source.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) vars.set(m[1]!, m[2]!.trim());
  return vars;
}

// "{accent}" in tokens.json is a reference to another token.
function expected(value: string): string {
  const ref = value.match(/^\{(.+)\}$/);
  return ref ? `var(--${ref[1]})` : value;
}

const groups = [tokens.color, tokens.spacing, tokens.radius, tokens.shadow, tokens.size];
const all = groups.flatMap((g) => g.tokens);

describe("tokens.css", () => {
  const vars = cssVars(css);

  it.each(all.map((t) => [t.name, t.value]))("defines --%s as in tokens.json", (name, value) => {
    expect(vars.get(name)).toBe(expected(value));
  });

  it("defines --font-sans from the sans family", () => {
    expect(vars.get("font-sans")).toBe(tokens.type.families.sans);
  });

  it("defines nothing that isn't in tokens.json", () => {
    const known = new Set([...all.map((t) => t.name), "font-sans"]);
    expect([...vars.keys()].filter((k) => !known.has(k))).toEqual([]);
  });
});
