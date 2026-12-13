import { describe, expect, it } from "vitest";
import { seed } from "@/seed/seed";

const ISO_MELBOURNE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\+11:00$/;
const ids = <T extends { id: string }>(xs: T[]) => new Set(xs.map((x) => x.id));
const siteIds = ids(seed.sites);
const roleIds = ids(seed.roles);
const qualIds = ids(seed.qualifications);
const workerIds = ids(seed.workers);
const shiftIds = ids(seed.shifts);
const rosteredIds = new Set(seed.rostered.map((r) => r.shiftId));
const openShifts = seed.shifts.filter((s) => !rosteredIds.has(s.id));

describe("seed", () => {
  it("has the spec's sites, roles and workers", () => {
    expect(seed.sites.map((s) => s.name)).toEqual(["Northcote", "Brunswick", "Coburg"]);
    expect(seed.roles.map((r) => r.name)).toEqual(["Personal care", "Kitchen hand", "Cleaner"]);
    expect(seed.workers.map((w) => `${w.firstName} ${w.lastInitial}.`)).toEqual([
      "Priya S.", "Sam T.", "Hamish D.", "Zoe F.", "Jordan K.", "Aisha R.",
      "Tom B.", "Lena V.", "Ravi P.", "Kate M.", "Noor A.", "Ben H.",
    ]);
    expect(seed.workers.filter((w) => w.pool === "marketplace").map((w) => w.firstName)).toEqual(["Noor", "Ben"]);
  });

  it("has about 20 shifts, unique ids, between Mon 11 and Wed 20 Jan 2027", () => {
    expect(seed.shifts.length).toBe(20);
    expect(shiftIds.size).toBe(seed.shifts.length);
    for (const s of seed.shifts) {
      expect(s.start).toMatch(ISO_MELBOURNE);
      expect(s.end).toMatch(ISO_MELBOURNE);
      expect(Date.parse(s.end)).toBeGreaterThan(Date.parse(s.start));
      expect(s.start >= "2027-01-11" && s.start < "2027-01-21").toBe(true);
      expect(Number.isInteger(s.pay) && s.pay > 0).toBe(true);
    }
  });

  it("only references things that exist", () => {
    for (const r of seed.roles) if (r.qualificationId) expect(qualIds).toContain(r.qualificationId);
    for (const w of seed.workers) {
      for (const id of w.siteIds) expect(siteIds).toContain(id);
      for (const q of w.qualifications) expect(qualIds).toContain(q.qualificationId);
      for (const id of Object.keys(w.travelMinutes)) expect(siteIds).toContain(id);
      expect(Object.keys(w.travelMinutes).sort()).toEqual([...w.siteIds].sort());
    }
    for (const s of seed.shifts) {
      expect(siteIds).toContain(s.siteId);
      expect(roleIds).toContain(s.roleId);
    }
    for (const r of seed.rostered) {
      expect(workerIds).toContain(r.workerId);
      expect(shiftIds).toContain(r.shiftId);
    }
    for (const u of seed.unavailability) expect(workerIds).toContain(u.workerId);
    for (const e of seed.events) {
      if ("shiftId" in e) expect(shiftIds).toContain(e.shiftId);
      if ("workerId" in e) expect(workerIds).toContain(e.workerId);
      if (e.type === "OffersSent") for (const id of e.workerIds) expect(workerIds).toContain(id);
    }
  });

  it("has the two shifts the demo turns on", () => {
    const byId = new Map(seed.shifts.map((s) => [s.id, s]));
    expect(byId.get("sh-thu-am-ntc")).toMatchObject({
      siteId: "ntc", roleId: "role-pc", start: "2027-01-14T07:00:00+11:00", end: "2027-01-14T15:00:00+11:00", pay: 312,
    });
    expect(byId.get("sh-thu-pm-bwk")).toMatchObject({
      siteId: "bwk", roleId: "role-kh", start: "2027-01-14T15:00:00+11:00", end: "2027-01-14T23:00:00+11:00", pay: 298,
    });
  });

  it("starts the clock at Thu 14 Jan 2027, 6 am, after every seed event", () => {
    expect(seed.startAt).toBe("2027-01-14T06:00:00+11:00");
    const times = seed.events.map((e) => Date.parse(e.at));
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(Math.max(...times)).toBeLessThan(Date.parse(seed.startAt));
  });

  it("opens every open shift except the sick call, and never a rostered one", () => {
    const opened = seed.events.filter((e) => e.type === "ShiftOpened").map((e) => e.shiftId);
    expect(new Set(opened).size).toBe(opened.length);
    expect(opened.sort()).toEqual(openShifts.map((s) => s.id).filter((id) => id !== "sh-thu-am-ntc").sort());
  });

  it("has three 'too far' declines on the Brunswick shift", () => {
    const declines = seed.events.filter((e) => e.type === "OfferDeclined" && e.shiftId === "sh-thu-pm-bwk");
    expect(declines.map((e) => e.type === "OfferDeclined" && e.reason)).toEqual(["too_far", "too_far", "too_far"]);
  });

  it("only sends offers to team workers before the demo starts", () => {
    const team = new Set(seed.workers.filter((w) => w.pool === "team").map((w) => w.id));
    for (const e of seed.events) if (e.type === "OffersSent") {
      expect(e.pool).toBe("team");
      for (const id of e.workerIds) expect(team).toContain(id);
    }
  });
});
