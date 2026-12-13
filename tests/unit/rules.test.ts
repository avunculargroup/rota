import { describe, expect, it } from "vitest";
import { checkEligibility, pickReason, REASON_ORDER, type RuleContext } from "@/domain/rules";
import { availability } from "@/domain/rules/availability";
import { declined } from "@/domain/rules/declined";
import { hours } from "@/domain/rules/hours";
import { overlap } from "@/domain/rules/overlap";
import { qualification } from "@/domain/rules/qualification";
import { site } from "@/domain/rules/site";
import type { Shift } from "@/domain/types";

const t = (date: string, time: string) => `${date}T${time}:00+11:00`;
const THU = "2027-01-14";

function mkShift(id: string, date: string, from: string, to: string, endDate = date): Shift {
  return { id, siteId: "ntc", roleId: "role-pc", start: t(date, from), end: t(endDate, to), pay: 312 };
}

function ctx(over: Partial<RuleContext> = {}): RuleContext {
  return {
    worker: {
      id: "w-x", firstName: "Alex", lastInitial: "X", pool: "team", siteIds: ["ntc"],
      qualifications: [{ qualificationId: "q-pc", expiresOn: null }],
      weeklyHoursLimit: 38, minBreakHours: 10, travelMinutes: { ntc: 12 },
    },
    shift: mkShift("sh", THU, "07:00", "15:00"),
    role: { id: "role-pc", name: "Personal care", qualificationId: "q-pc" },
    site: { id: "ntc", name: "Northcote", suburb: "Northcote", travelNote: "" },
    qualificationName: "personal care certificate",
    workerShifts: [],
    unavailability: [],
    hasDeclined: false,
    ...over,
  };
}

describe("availability", () => {
  it("passes with no reason when they have no unavailability nearby", () => {
    expect(availability(ctx())).toEqual({ rule: "availability", pass: true });
    const far = [{ workerId: "w-x", start: t("2027-01-11", "00:00"), end: t("2027-01-12", "00:00") }];
    expect(availability(ctx({ unavailability: far }))).toEqual({ rule: "availability", pass: true });
  });
  it("says they're free when unavailability sits within a day of the shift", () => {
    const u = [{ workerId: "w-x", start: t("2027-01-13", "00:00"), end: t(THU, "00:00") }];
    expect(availability(ctx({ unavailability: u }))).toEqual({ rule: "availability", pass: true, workerReason: "You're free Thursday" });
  });
  it("fails when a window overlaps the shift", () => {
    const u = [{ workerId: "w-x", start: t(THU, "00:00"), end: t("2027-01-15", "00:00") }];
    expect(availability(ctx({ unavailability: u }))).toEqual({ rule: "availability", pass: false, managerReason: "Unavailable Thursday", workerFailReason: "You marked Thursday as unavailable" });
  });
  it("passes when a window ends exactly as the shift starts", () => {
    const u = [{ workerId: "w-x", start: t("2027-01-13", "00:00"), end: t(THU, "07:00") }];
    expect(availability(ctx({ unavailability: u })).pass).toBe(true);
  });
});

describe("overlap", () => {
  it("passes with nothing nearby and gives no reason", () => {
    expect(overlap(ctx())).toEqual({ rule: "overlap", pass: true });
  });
  it("fails when another shift overlaps", () => {
    const r = overlap(ctx({ workerShifts: [mkShift("o", THU, "06:00", "14:00")] }));
    expect(r).toEqual({ rule: "overlap", pass: false, managerReason: "Already working 6 am – 2 pm", workerFailReason: "You're already working 6 am – 2 pm" });
  });
  it("passes back-to-back and names the nearby shift", () => {
    const r = overlap(ctx({ workerShifts: [mkShift("o", "2027-01-15", "07:00", "15:00")] }));
    expect(r).toEqual({ rule: "overlap", pass: true, workerReason: "Doesn't clash with your Friday shift" });
    expect(overlap(ctx({ workerShifts: [mkShift("o", THU, "15:00", "23:00")] })).pass).toBe(true);
  });
  it("ignores the shift itself", () => {
    expect(overlap(ctx({ workerShifts: [mkShift("sh", THU, "07:00", "15:00")] })).pass).toBe(true);
  });
});

describe("qualification", () => {
  it("passes when they hold a current one", () => {
    expect(qualification(ctx())).toEqual({ rule: "qualification", pass: true, workerReason: "You're qualified for Personal care" });
  });
  it("passes with no reason when the role needs none", () => {
    const role = { id: "role-cl", name: "Cleaner", qualificationId: null };
    expect(qualification(ctx({ role, worker: { ...ctx().worker, qualifications: [] } }))).toEqual({ rule: "qualification", pass: true });
  });
  it("fails when they don't hold it", () => {
    const r = qualification(ctx({ worker: { ...ctx().worker, qualifications: [] } }));
    expect(r).toEqual({ rule: "qualification", pass: false, managerReason: "Not qualified for Personal care", workerFailReason: "This role needs a personal care certificate" });
  });
  it("fails when it has expired", () => {
    const worker = { ...ctx().worker, qualifications: [{ qualificationId: "q-pc", expiresOn: "2027-01-02" }] };
    expect(qualification(ctx({ worker }))).toEqual({ rule: "qualification", pass: false, managerReason: "Qualification expired 2 Jan", workerFailReason: "Your personal care certificate expired 2 Jan" });
  });
  it("passes when it expires at the end of the shift's day", () => {
    const worker = { ...ctx().worker, qualifications: [{ qualificationId: "q-pc", expiresOn: THU }] };
    expect(qualification(ctx({ worker })).pass).toBe(true);
  });
  it("fails when it expires mid-shift", () => {
    const worker = { ...ctx().worker, qualifications: [{ qualificationId: "q-pc", expiresOn: THU }] };
    const shift = mkShift("sh", THU, "23:00", "07:00", "2027-01-15");
    expect(qualification(ctx({ worker, shift })).pass).toBe(false);
  });
});

describe("site", () => {
  it("passes when approved", () => {
    expect(site(ctx())).toEqual({ rule: "site", pass: true, workerReason: "You've worked at Northcote before" });
  });
  it("fails when not approved", () => {
    const r = site(ctx({ worker: { ...ctx().worker, siteIds: ["bwk"] } }));
    expect(r).toEqual({ rule: "site", pass: false, managerReason: "Not approved for Northcote", workerFailReason: "You're not set up to work at Northcote yet" });
  });
});

describe("hours", () => {
  const twelves = ["2027-01-11", "2027-01-12", "2027-01-13"].map((d, i) => mkShift(`r${i}`, d, "07:00", "19:00"));

  it("passes with no reason when it's their only shift that week", () => {
    expect(hours(ctx())).toEqual({ rule: "hours", pass: true });
  });
  it("says it keeps them under the limit when they already have hours that week", () => {
    const mon = mkShift("m", "2027-01-11", "07:00", "15:00");
    expect(hours(ctx({ workerShifts: [mon] }))).toEqual({ rule: "hours", pass: true, workerReason: "Keeps you under 38 hours this week" });
  });
  it("fails over the limit", () => {
    expect(hours(ctx({ workerShifts: twelves }))).toEqual({ rule: "hours", pass: false, managerReason: "Would go over 38 hours", workerFailReason: "This would take you over 38 hours this week" });
  });
  it("passes exactly at the limit", () => {
    const shift = mkShift("sh", THU, "07:00", "09:00"); // 36 + 2 = 38
    expect(hours(ctx({ workerShifts: twelves, shift })).pass).toBe(true);
  });
  it("only counts shifts in the same Monday-to-Sunday week", () => {
    const shift = mkShift("sh", "2027-01-18", "07:00", "15:00");
    expect(hours(ctx({ workerShifts: twelves, shift })).pass).toBe(true);
  });
  it("fails a break one minute short", () => {
    const prev = mkShift("p", "2027-01-13", "15:00", "21:01");
    expect(hours(ctx({ workerShifts: [prev] }))).toEqual({
      rule: "hours", pass: false, managerReason: "Less than 10 h break after Wednesday shift",
      workerFailReason: "You'd have less than a 10 h break after your Wednesday shift",
    });
  });
  it("passes a break of exactly the minimum", () => {
    expect(hours(ctx({ workerShifts: [mkShift("p", "2027-01-13", "15:00", "21:00")] })).pass).toBe(true);
  });
  it("checks the break before the next shift too", () => {
    const next = mkShift("n", "2027-01-15", "00:00", "07:00");
    expect(hours(ctx({ workerShifts: [next] }))).toEqual({
      rule: "hours", pass: false, managerReason: "Less than 10 h break before Friday shift",
      workerFailReason: "You'd have less than a 10 h break before your Friday shift",
    });
  });
});

describe("declined", () => {
  it("passes with no reason when they haven't declined", () => {
    expect(declined(ctx())).toEqual({ rule: "declined", pass: true });
  });
  it("fails when they have", () => {
    expect(declined(ctx({ hasDeclined: true }))).toEqual({ rule: "declined", pass: false, managerReason: "Declined earlier", workerFailReason: "You said no to this one" });
  });
});

describe("checkEligibility", () => {
  it("runs all six rules", () => {
    expect(checkEligibility(ctx()).results.map((r) => r.rule)).toEqual(["availability", "overlap", "qualification", "site", "hours", "declined"]);
  });
  it("orders reasons from most to least specific", () => {
    expect(REASON_ORDER).toEqual(["overlap", "hours", "availability", "qualification", "site"]);
  });
  it("gives the reason from the first rule in REASON_ORDER that has one", () => {
    expect(checkEligibility(ctx())).toMatchObject({ eligible: true, reason: "You're qualified for Personal care" });
    const fri = mkShift("f", "2027-01-15", "07:00", "15:00");
    expect(checkEligibility(ctx({ workerShifts: [fri] }))).toMatchObject({ reason: "Doesn't clash with your Friday shift" });
  });
  it("falls through REASON_ORDER when earlier rules have no reason", () => {
    expect(pickReason([
      { rule: "overlap", pass: true },
      { rule: "hours", pass: true },
      { rule: "availability", pass: true, workerReason: "You're free Thursday" },
      { rule: "qualification", pass: true, workerReason: "You're qualified for Personal care" },
      { rule: "site", pass: true, workerReason: "You've worked at Northcote before" },
    ])).toBe("You're free Thursday");
  });
  it("falls back to the site line when nothing else applies", () => {
    const role = { id: "role-cl", name: "Cleaner", qualificationId: null };
    expect(checkEligibility(ctx({ role }))).toMatchObject({ reason: "You've worked at Northcote before" });
  });
  it("is not eligible with no reason when any rule fails", () => {
    const e = checkEligibility(ctx({ hasDeclined: true }));
    expect(e).toMatchObject({ eligible: false, reason: null });
    expect(e.results.filter((r) => !r.pass).map((r) => r.rule)).toEqual(["declined"]);
  });
  it("is not eligible when every rule fails", () => {
    const e = checkEligibility(ctx({
      unavailability: [{ workerId: "w-x", start: t(THU, "00:00"), end: t("2027-01-15", "00:00") }],
      workerShifts: [mkShift("o", THU, "06:00", "14:00"), ...["2027-01-11", "2027-01-12", "2027-01-13"].map((d, i) => mkShift(`r${i}`, d, "07:00", "19:00"))],
      worker: { ...ctx().worker, siteIds: [], qualifications: [] },
      hasDeclined: true,
    }));
    expect(e.eligible).toBe(false);
    expect(e.reason).toBeNull();
    expect(e.results.every((r) => !r.pass)).toBe(true);
  });
});
