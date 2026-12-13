import { describe, expect, it } from "vitest";
import { AT_RISK_HOURS, offerStatus, shiftStatus } from "@/domain/lifecycle";
import type { DemoEvent, Shift } from "@/domain/types";

const t = (time: string, date = "2027-01-14") => `${date}T${time}:00+11:00`;
const shift: Shift = { id: "s", siteId: "ntc", roleId: "role-pc", start: t("07:00", "2027-01-15"), end: t("15:00", "2027-01-15"), pay: 312 };
const NOW = t("06:00"); // 25 h before the shift

const opened: DemoEvent = { type: "ShiftOpened", at: t("05:00"), shiftId: "s" };
const sent: DemoEvent = { type: "OffersSent", at: t("05:01"), shiftId: "s", workerIds: ["a", "b"], pool: "team" };
const acceptA: DemoEvent = { type: "OfferAccepted", at: t("05:10"), shiftId: "s", workerId: "a" };
const undoA: DemoEvent = { type: "AcceptUndone", at: t("05:11"), shiftId: "s", workerId: "a" };

describe("shiftStatus", () => {
  it("is open with no offers", () => {
    expect(shiftStatus([opened], shift, NOW)).toBe("open");
  });
  it("is offered once offers go out", () => {
    expect(shiftStatus([opened, sent], shift, NOW)).toBe("offered");
  });
  it(`is at risk within ${AT_RISK_HOURS} h of the start, offered or not`, () => {
    expect(AT_RISK_HOURS).toBe(12);
    expect(shiftStatus([opened, sent], shift, t("19:00"))).toBe("at_risk");
    expect(shiftStatus([opened], shift, t("19:00"))).toBe("at_risk");
    expect(shiftStatus([opened, sent], shift, t("18:59"))).toBe("offered");
  });
  it("goes back to offered once widened to the marketplace, even near the start", () => {
    const widened: DemoEvent = { type: "ShiftWidened", at: t("19:00"), shiftId: "s" };
    expect(shiftStatus([opened, sent, widened], shift, t("19:00"))).toBe("offered");
  });
  it("is expired once the clock passes the start", () => {
    expect(shiftStatus([opened, sent], shift, t("07:00", "2027-01-15"))).toBe("expired");
  });
  it("is filled after an accept, even once it has started", () => {
    expect(shiftStatus([opened, sent, acceptA], shift, NOW)).toBe("filled");
    expect(shiftStatus([opened, sent, acceptA], shift, t("08:00", "2027-01-15"))).toBe("filled");
  });
  it("goes back after an undo", () => {
    expect(shiftStatus([opened, sent, acceptA, undoA], shift, NOW)).toBe("offered");
  });
  it("goes back after the worker cancels", () => {
    const cancel: DemoEvent = { type: "ShiftCancelledByWorker", at: t("05:30"), shiftId: "s", workerId: "a", reason: "Sick" };
    expect(shiftStatus([opened, sent, acceptA, cancel], shift, NOW)).toBe("offered");
  });
  it("stays filled when someone other than the winner undoes", () => {
    const undoB: DemoEvent = { type: "AcceptUndone", at: t("05:11"), shiftId: "s", workerId: "b" };
    expect(shiftStatus([opened, sent, acceptA, undoB], shift, NOW)).toBe("filled");
  });
  it("is withdrawn above everything else", () => {
    const withdrawn: DemoEvent = { type: "ShiftWithdrawn", at: t("05:20"), shiftId: "s" };
    expect(shiftStatus([opened, sent, acceptA, withdrawn], shift, NOW)).toBe("withdrawn");
  });
  it("ignores other shifts' events", () => {
    expect(shiftStatus([opened, { ...acceptA, shiftId: "other" }], shift, NOW)).toBe("open");
  });
});

describe("offerStatus", () => {
  const seen: DemoEvent = { type: "OfferSeen", at: t("05:05"), shiftId: "s", workerId: "a" };
  const declineB: DemoEvent = { type: "OfferDeclined", at: t("05:06"), shiftId: "s", workerId: "b", reason: "too_far" };

  it("is null when they were never offered it", () => {
    expect(offerStatus([opened, sent], "s", "c")).toBeNull();
  });
  it("is sent, then seen", () => {
    expect(offerStatus([opened, sent], "s", "a")).toBe("sent");
    expect(offerStatus([opened, sent, seen], "s", "a")).toBe("seen");
  });
  it("is accepted for the winner and lost for everyone else", () => {
    const events = [opened, sent, seen, acceptA];
    expect(offerStatus(events, "s", "a")).toBe("accepted");
    expect(offerStatus(events, "s", "b")).toBe("lost");
  });
  it("is declined after a decline", () => {
    expect(offerStatus([opened, sent, declineB], "s", "b")).toBe("declined");
  });
  it("is withdrawn when the shift is", () => {
    expect(offerStatus([opened, sent, { type: "ShiftWithdrawn", at: t("05:20"), shiftId: "s" }], "s", "a")).toBe("withdrawn");
  });
  it("goes back to seen after an undo", () => {
    expect(offerStatus([opened, sent, seen, acceptA, undoA], "s", "a")).toBe("seen");
  });
});
