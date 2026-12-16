import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cardChange, changed } from "@/domain/changes";
import { boardColumns } from "@/domain/selectors";
import { createDemoStore, worldOf } from "@/store/useDemoStore";

const SICK = "sh-thu-am-ntc";
const BWK = "sh-thu-pm-bwk";

function setup() {
  const store = createDemoStore();
  const s = () => store.getState();
  const card = (id: string) => {
    const b = boardColumns(worldOf(s()));
    return [...b.at_risk, ...b.open, ...b.offered, ...b.filled].find((c) => c.shift.id === id)!;
  };
  return { s, card };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("cardChange: what moved on the story's card at each step", () => {
  it("marks the first look, and a different shift, as fresh with nothing counted", () => {
    const { s, card } = setup();
    s().step();
    expect(cardChange(null, card(SICK))).toMatchObject({ fresh: true, offered: 0, seen: 0, declined: 0 });
    expect(cardChange(card(SICK), card(BWK)).fresh).toBe(true);
    expect(changed(cardChange(null, card(SICK)))).toBe(true);
  });

  it("counts the offers, the looks and the noes as the sick call plays", () => {
    const { s, card } = setup();
    s().step(); // Mei's shift opens
    const opened = card(SICK);
    s().step(); // offered to four
    const offered = card(SICK);
    expect(cardChange(opened, offered)).toMatchObject({ fresh: false, offered: 4, seen: 0, declined: 0 });
    s().step(); // three have seen it
    const seen = card(SICK);
    expect(cardChange(offered, seen)).toMatchObject({ offered: 0, seen: 3, declined: 0 });
    s().step(); // Hamish says no
    expect(cardChange(seen, card(SICK))).toMatchObject({ seen: 0, declined: 1 });
    // Nothing moved between two looks at the same moment.
    expect(changed(cardChange(card(SICK), card(SICK)))).toBe(false);
  });

  it("marks the shift filled when Priya takes it", () => {
    const { s, card } = setup();
    for (let i = 0; i < 6; i++) s().step();
    const before = card(SICK);
    expect(s().accept(SICK)).toBe("accepted");
    expect(cardChange(before, card(SICK))).toMatchObject({ filled: true, status: true });
  });

  it("treats a count going down, as when the story goes back, as a fresh look", () => {
    const { s, card } = setup();
    for (let i = 0; i < 4; i++) s().step();
    const later = card(SICK);
    s().back();
    s().back();
    expect(cardChange(later, card(SICK))).toMatchObject({ fresh: true, seen: 0, declined: 0 });
  });
});
