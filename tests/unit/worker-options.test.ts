import { describe, expect, it } from "vitest";
import { PICKER_WORKER_IDS, pickerWorkers } from "@/components/demo/picker";
import { seed } from "@/seed/seed";

describe("the viewer picker", () => {
  it("lists only the people worth viewing as", () => {
    expect(pickerWorkers(seed.workers, "w-priya").map((w) => w.id)).toEqual([
      "w-priya",
      "w-sam",
      "w-hamish",
      "w-zoe",
      "w-noor",
    ]);
  });

  it("names only people who are in the seed", () => {
    const ids = new Set(seed.workers.map((w) => w.id));
    for (const id of PICKER_WORKER_IDS) expect(ids.has(id)).toBe(true);
  });

  it("keeps whoever is on screen, even when they're not one of them", () => {
    expect(pickerWorkers(seed.workers, "w-jordan").map((w) => w.id)).toContain("w-jordan");
  });
});
