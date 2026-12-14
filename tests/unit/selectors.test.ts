import { describe, expect, it } from "vitest";
import { boardColumns, feedFor, myShifts, notOffered, notShownFor, similarShifts, whyNot, type World } from "@/domain/selectors";
import type { DemoEvent } from "@/domain/types";
import { seed } from "@/seed/seed";

const t = (time: string, date = "2027-01-14") => `${date}T${time}:00+11:00`;
const start: World = { seed, events: seed.events, now: seed.startAt };
const with_ = (w: World, ...events: DemoEvent[]): World => ({ ...w, events: [...w.events, ...events] });
const ids = (xs: { shift: { id: string } }[]) => xs.map((x) => x.shift.id);

// The sick call: Thursday 7 am at Northcote opens and goes to the four who can take it.
const sickCall = with_(
  { ...start, now: t("06:03") },
  { type: "ShiftOpened", at: t("06:02"), shiftId: "sh-thu-am-ntc" },
  { type: "OffersSent", at: t("06:03"), shiftId: "sh-thu-am-ntc", workerIds: ["w-priya", "w-sam", "w-hamish", "w-zoe"], pool: "team" },
);

describe("boardColumns at 6 am Thursday", () => {
  const board = boardColumns(start);

  it("sorts every opened shift into a column, soonest first", () => {
    expect(ids(board.at_risk)).toEqual(["sh-thu-pm-bwk"]);
    expect(ids(board.offered)).toEqual(["sh-fri-pm-ntc", "sh-sun-am-cbg"]);
    expect(ids(board.filled)).toEqual(["sh-fri-am-cbg"]);
    expect(ids(board.open)).toEqual([
      "sh-fri-am-ntc", "sh-sat-am-cbg", "sh-sat-pm-bwk", "sh-sun-pm-ntc",
      "sh-mon-pm-ntc", "sh-tue-am-ntc", "sh-tue-pm-cbg", "sh-wed-am-bwk",
    ]);
    expect(board.closed).toEqual({ expired: 1, withdrawn: 0 });
  });

  it("counts offered, seen and declines by reason", () => {
    expect(board.at_risk[0]).toMatchObject({
      offered: 4, seen: 4, declined: 3,
      declinesByReason: { too_far: 3, pay: 0, already_busy: 0, other: 0 },
      hoursToStart: 9, widened: false, filledBy: null,
    });
    expect(board.offered[0]).toMatchObject({ offered: 6, seen: 3, declined: 0 });
    expect(board.offered[1]).toMatchObject({ offered: 6, seen: 3, declined: 1, declinesByReason: { already_busy: 1 } });
  });

  it("counts anyone who answered an offer as having seen it", () => {
    const answered = with_(start,
      { type: "OfferDeclined", at: t("06:01"), shiftId: "sh-fri-pm-ntc", workerId: "w-priya", reason: "pay" },
      { type: "OfferAccepted", at: t("06:02"), shiftId: "sh-fri-pm-ntc", workerId: "w-zoe" },
    );
    expect(boardColumns(answered).filled.find((c) => c.shift.id === "sh-fri-pm-ntc")).toMatchObject({ offered: 6, seen: 5, declined: 1 });
  });

  it("says who filled a shift and how fast", () => {
    expect(board.filled[0]!.filledBy).toEqual({ workerId: "w-sam", name: "Sam T.", minutesToFill: 12 });
  });

  it("leaves the sick-call shift off until it's opened", () => {
    const all = [...board.at_risk, ...board.open, ...board.offered, ...board.filled];
    expect(ids(all)).not.toContain("sh-thu-am-ntc");
    expect(ids(boardColumns(sickCall).at_risk)).toEqual(["sh-thu-am-ntc", "sh-thu-pm-bwk"]);
  });

  it("moves a shift to Filled when it's accepted", () => {
    const filled = boardColumns(with_(sickCall, { type: "OfferAccepted", at: t("06:14"), shiftId: "sh-thu-am-ntc", workerId: "w-priya" }));
    expect(ids(filled.filled)).toEqual(["sh-thu-am-ntc", "sh-fri-am-cbg"]);
    expect(filled.filled[0]!.filledBy).toEqual({ workerId: "w-priya", name: "Priya S.", minutesToFill: 11 });
  });

  it("marks a widened shift", () => {
    const widened = boardColumns(with_(start,
      { type: "ShiftWidened", at: t("06:20"), shiftId: "sh-thu-pm-bwk" },
      { type: "OffersSent", at: t("06:20"), shiftId: "sh-thu-pm-bwk", workerIds: ["w-noor"], pool: "marketplace" },
    ));
    expect(ids(widened.at_risk)).toEqual([]);
    expect(widened.offered[0]).toMatchObject({ shift: { id: "sh-thu-pm-bwk" }, widened: true, offered: 5 });
  });
});

describe("feedFor", () => {
  it("lists live offers they can take, grouped by Melbourne day, soonest first", () => {
    const feed = feedFor(sickCall, "w-priya");
    expect(feed.map((d) => d.date)).toEqual(["2027-01-14", "2027-01-15", "2027-01-17"]);
    expect(feed.map((d) => ids(d.items))).toEqual([["sh-thu-am-ntc"], ["sh-fri-pm-ntc"], ["sh-sun-am-cbg"]]);
    expect(feed[0]!.items[0]).toMatchObject({
      offerStatus: "sent", source: "team", travelMinutes: 12, reason: "You're qualified for Personal care",
      site: { name: "Northcote" }, role: { name: "Personal care" },
    });
  });

  it("drops an offer once they decline it", () => {
    const declined = with_(sickCall, { type: "OfferDeclined", at: t("06:09"), shiftId: "sh-thu-am-ntc", workerId: "w-priya", reason: "too_far" });
    expect(feedFor(declined, "w-priya").flatMap((d) => ids(d.items))).not.toContain("sh-thu-am-ntc");
  });

  it("drops an offer once they accept it", () => {
    const accepted = with_(sickCall, { type: "OfferAccepted", at: t("06:14"), shiftId: "sh-thu-am-ntc", workerId: "w-priya" });
    expect(feedFor(accepted, "w-priya").flatMap((d) => ids(d.items))).not.toContain("sh-thu-am-ntc");
  });

  it("drops Thursday offers straight away when they mark Thursday unavailable", () => {
    const marked = with_(sickCall, {
      type: "UnavailabilityAdded", at: t("06:11"), workerId: "w-zoe", start: t("07:00"), end: t("15:00"),
    });
    expect(feedFor(sickCall, "w-zoe").flatMap((d) => ids(d.items))).toContain("sh-thu-am-ntc");
    expect(feedFor(marked, "w-zoe").flatMap((d) => ids(d.items))).not.toContain("sh-thu-am-ntc");
  });

  it("keeps a shift someone else just took, marked lost, for an hour", () => {
    const taken = with_(sickCall, { type: "OfferAccepted", at: t("06:05"), shiftId: "sh-fri-pm-ntc", workerId: "w-hamish" });
    const fri = (now: string) => feedFor({ ...taken, now }, "w-priya").flatMap((d) => d.items).find((i) => i.shift.id === "sh-fri-pm-ntc");
    expect(fri(t("06:05"))?.offerStatus).toBe("lost");
    expect(fri(t("07:04"))?.offerStatus).toBe("lost");
    expect(fri(t("07:05"))).toBeUndefined();
  });

  it("doesn't show lost offers from before the demo", () => {
    expect(feedFor(start, "w-hamish").flatMap((d) => ids(d.items))).not.toContain("sh-fri-am-cbg");
  });

  it("keeps a withdrawn shift, marked withdrawn, for an hour", () => {
    const gone = with_(sickCall, { type: "ShiftWithdrawn", at: t("06:04"), shiftId: "sh-thu-am-ntc" });
    expect(feedFor({ ...gone, now: t("06:04") }, "w-priya")[0]!.items[0]).toMatchObject({ offerStatus: "withdrawn" });
  });

  it("leaves out expired shifts", () => {
    const later = { ...sickCall, now: t("07:00") };
    expect(feedFor(later, "w-priya").flatMap((d) => ids(d.items))).not.toContain("sh-thu-am-ntc");
  });
});

describe("similarShifts", () => {
  it("offers up to two of their open offers in the same role within three days", () => {
    const priyaFeed = with_(sickCall,
      { type: "OffersSent", at: t("06:04"), shiftId: "sh-fri-am-ntc", workerIds: ["w-priya"], pool: "team" },
      { type: "OffersSent", at: t("06:04"), shiftId: "sh-tue-pm-cbg", workerIds: ["w-priya"], pool: "team" },
    );
    expect(ids(similarShifts(priyaFeed, "w-priya", "sh-thu-am-ntc"))).toEqual(["sh-fri-am-ntc", "sh-fri-pm-ntc"]);
  });
});

describe("myShifts", () => {
  it("lists rostered and accepted shifts still to come, soonest first", () => {
    const accepted = with_(sickCall, { type: "OfferAccepted", at: t("06:14"), shiftId: "sh-thu-am-ntc", workerId: "w-priya" });
    expect(myShifts(accepted, "w-priya").map((m) => [m.shift.id, m.source])).toEqual([
      ["sh-thu-am-ntc", "accepted"],
      ["sh-r-priya-mon", "rostered"],
    ]);
    expect(myShifts(accepted, "w-priya")[0]!.acceptedAt).toBe(t("06:14"));
  });
  it("leaves out shifts that have finished", () => {
    expect(myShifts(start, "w-lena").map((m) => m.shift.id)).toEqual(["sh-r-lena-thu"]);
    expect(myShifts({ ...start, now: t("14:00") }, "w-lena")).toEqual([]);
  });
});

describe("notShownFor", () => {
  it("lists live shifts they can't take, each with the rule in their words", () => {
    expect(notShownFor(sickCall, "w-jordan").map((n) => [n.shift.id, n.reason])).toEqual([
      ["sh-thu-am-ntc", "You marked Thursday as unavailable"],
      ["sh-thu-pm-bwk", "You marked Thursday as unavailable"],
      ["sh-sat-pm-bwk", "You're not set up to work at Brunswick yet"],
      ["sh-sun-pm-ntc", "This role needs a food safety certificate"],
      ["sh-wed-am-bwk", "This role needs a food safety certificate"],
    ]);
  });
  it("leaves out shifts they declined", () => {
    expect(notShownFor(start, "w-hamish").map((n) => n.shift.id)).not.toContain("sh-thu-pm-bwk");
  });
  it("only covers widened shifts for marketplace workers", () => {
    expect(notShownFor(start, "w-ben")).toEqual([]);
  });
  it("uses the worker's own words for each rule", () => {
    expect(notShownFor(sickCall, "w-aisha").find((n) => n.shift.id === "sh-thu-am-ntc")?.reason).toBe("Your personal care certificate expired 2 Jan");
    expect(notShownFor(sickCall, "w-tom").find((n) => n.shift.id === "sh-thu-am-ntc")?.reason).toBe("This would take you over 38 hours this week");
    expect(notShownFor(sickCall, "w-lena").find((n) => n.shift.id === "sh-thu-am-ntc")?.reason).toBe("You're already working 6 am – 2 pm");
    expect(notShownFor(sickCall, "w-kate").find((n) => n.shift.id === "sh-thu-am-ntc")?.reason).toBe("You'd have less than a 10 h break after your Wednesday shift");
  });
});

describe("whyNot and notOffered", () => {
  it("gives the manager-facing reasons for one worker", () => {
    expect(whyNot(sickCall, "sh-thu-am-ntc", "w-jordan")).toEqual(["Unavailable Thursday"]);
    expect(whyNot(sickCall, "sh-thu-am-ntc", "w-priya")).toEqual([]);
  });

  it("lists team workers who can't take a shift, leaving out plain declines", () => {
    expect(notOffered(sickCall, "sh-thu-am-ntc").map((n) => [n.worker.firstName, n.reasons])).toEqual([
      ["Jordan", ["Unavailable Thursday"]],
      ["Aisha", ["Qualification expired 2 Jan"]],
      ["Tom", ["Would go over 38 hours"]],
      ["Lena", ["Already working 6 am – 2 pm"]],
      ["Ravi", ["Not approved for Northcote"]],
      ["Kate", ["Less than 10 h break after Wednesday shift"]],
    ]);
  });

  it("adds Zoe once she declines as busy and marks Thursday unavailable", () => {
    const zoe = with_(sickCall,
      { type: "OfferDeclined", at: t("06:11"), shiftId: "sh-thu-am-ntc", workerId: "w-zoe", reason: "already_busy" },
      { type: "UnavailabilityAdded", at: t("06:11"), workerId: "w-zoe", start: t("07:00"), end: t("15:00") },
    );
    expect(notOffered(zoe, "sh-thu-am-ntc").find((n) => n.worker.id === "w-zoe")?.reasons).toEqual(["Unavailable Thursday"]);
  });

  it("includes marketplace workers once a shift is widened", () => {
    const widened = with_(start, { type: "ShiftWidened", at: t("06:20"), shiftId: "sh-thu-pm-bwk" });
    expect(notOffered(start, "sh-thu-pm-bwk").map((n) => n.worker.id)).not.toContain("w-ben");
    expect(notOffered(widened, "sh-thu-pm-bwk").find((n) => n.worker.id === "w-ben")?.reasons).toEqual(["Not qualified for Kitchen hand"]);
  });
});

describe("shift details", () => {
  it("suggests a 30-minute break around the middle of a long shift", async () => {
    const { suggestedBreak } = await import("@/domain/selectors");
    const shift = seed.shifts.find((s) => s.id === "sh-thu-am-ntc")!;
    expect(suggestedBreak(shift)).toBe("30 min, around 11 am");
    expect(suggestedBreak({ ...shift, end: t("11:00") })).toBeNull();
  });

  it("lists first names of others working at the same site at the same time", async () => {
    const { alsoOn } = await import("@/domain/selectors");
    const taken = with_(start, { type: "OfferAccepted", at: t("06:05"), shiftId: "sh-fri-pm-ntc", workerId: "w-hamish" });
    expect(alsoOn(taken, "sh-fri-am-ntc", "w-priya")).toEqual([]);
    // Lena's rostered Thu 6 am – 2 pm at Coburg overlaps the Wednesday night shift's last hour.
    expect(alsoOn(start, "sh-wed-night-cbg", "w-priya")).toEqual(["Lena"]);
    expect(alsoOn(start, "sh-wed-night-cbg", "w-lena")).toEqual([]);
  });
});

describe("unavailabilityFor", () => {
  it("lists seeded and newly marked windows, soonest first", async () => {
    const { unavailabilityFor } = await import("@/domain/selectors");
    expect(unavailabilityFor(start, "w-jordan")).toEqual([{ workerId: "w-jordan", start: t("00:00"), end: t("00:00", "2027-01-15") }]);
    expect(unavailabilityFor(start, "w-zoe")).toEqual([]);
    const marked = with_(start, { type: "UnavailabilityAdded", at: t("06:11"), workerId: "w-zoe", start: t("07:00"), end: t("15:00") });
    expect(unavailabilityFor(marked, "w-zoe")).toEqual([{ workerId: "w-zoe", start: t("07:00"), end: t("15:00") }]);
  });
});
