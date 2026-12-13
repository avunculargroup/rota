// Sample data for the Rota demo. Every name, site and figure here is invented.
//
// Melbourne is on daylight time (UTC+11) for the whole demo week, so every
// time carries a fixed +11:00 offset.

import type { DemoEvent, Seed, Shift } from "@/domain/types";

const OFFSET = "+11:00";

/** "2027-01-14", "07:00" -> "2027-01-14T07:00:00+11:00" */
export function at(date: string, time: string): string {
  return `${date}T${time}:00${OFFSET}`;
}

function nextDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Builds a shift; an end time at or before the start runs into the next day. */
function shift(
  id: string,
  siteId: string,
  roleId: string,
  date: string,
  from: string,
  to: string,
  pay: number,
  managerNote?: string,
): Shift {
  const endDate = to <= from ? nextDay(date) : date;
  return { id, siteId, roleId, start: at(date, from), end: at(endDate, to), pay, ...(managerNote ? { managerNote } : {}) };
}

const sites: Seed["sites"] = [
  { id: "ntc", name: "Northcote", suburb: "Northcote", travelNote: "Street parking out the front" },
  { id: "bwk", name: "Brunswick", suburb: "Brunswick", travelNote: "Two minutes from the tram stop" },
  { id: "cbg", name: "Coburg", suburb: "Coburg", travelNote: "Car park behind the building" },
];

const qualifications: Seed["qualifications"] = [
  { id: "q-pc", name: "personal care certificate" },
  { id: "q-fs", name: "food safety certificate" },
];

const roles: Seed["roles"] = [
  { id: "role-pc", name: "Personal care", qualificationId: "q-pc" },
  { id: "role-kh", name: "Kitchen hand", qualificationId: "q-fs" },
  { id: "role-cl", name: "Cleaner", qualificationId: null },
];

const PC = { qualificationId: "q-pc", expiresOn: null };
const FS = { qualificationId: "q-fs", expiresOn: null };
const standard = { weeklyHoursLimit: 38, minBreakHours: 10 };

const workers: Seed["workers"] = [
  // Eligible for most shifts; the default phone viewer.
  { id: "w-priya", firstName: "Priya", lastInitial: "S", pool: "team", siteIds: ["ntc", "cbg"], qualifications: [PC], ...standard, travelMinutes: { ntc: 12, cbg: 20 } },
  // Eligible; used for "Someone else accepts". Already took Fri 7 am at Coburg.
  { id: "w-sam", firstName: "Sam", lastInitial: "T", pool: "team", siteIds: ["ntc", "bwk", "cbg"], qualifications: [PC, FS], ...standard, travelMinutes: { ntc: 15, bwk: 18, cbg: 10 } },
  // Eligible; lives a long way out, so declines with "Too far".
  { id: "w-hamish", firstName: "Hamish", lastInitial: "D", pool: "team", siteIds: ["ntc", "bwk", "cbg"], qualifications: [PC, FS], ...standard, travelMinutes: { ntc: 45, bwk: 50, cbg: 40 } },
  // Eligible; declines with "Already busy" and marks the time unavailable.
  { id: "w-zoe", firstName: "Zoe", lastInitial: "F", pool: "team", siteIds: ["ntc", "bwk"], qualifications: [PC, FS], ...standard, travelMinutes: { ntc: 14, bwk: 22 } },
  // availability: unavailable Thursday.
  { id: "w-jordan", firstName: "Jordan", lastInitial: "K", pool: "team", siteIds: ["ntc", "cbg"], qualifications: [PC], ...standard, travelMinutes: { ntc: 18, cbg: 12 } },
  // qualification: personal care certificate expired 2 Jan.
  { id: "w-aisha", firstName: "Aisha", lastInitial: "R", pool: "team", siteIds: ["ntc", "bwk"], qualifications: [{ qualificationId: "q-pc", expiresOn: "2027-01-02" }], ...standard, travelMinutes: { ntc: 20, bwk: 16 } },
  // hours: 36 hours rostered this week, limit 38.
  { id: "w-tom", firstName: "Tom", lastInitial: "B", pool: "team", siteIds: ["ntc", "cbg"], qualifications: [PC], ...standard, travelMinutes: { ntc: 10, cbg: 25 } },
  // overlap: already working Thursday 6 am – 2 pm at Coburg.
  { id: "w-lena", firstName: "Lena", lastInitial: "V", pool: "team", siteIds: ["ntc", "cbg"], qualifications: [PC], ...standard, travelMinutes: { ntc: 22, cbg: 8 } },
  // site: not approved for Northcote.
  { id: "w-ravi", firstName: "Ravi", lastInitial: "P", pool: "team", siteIds: ["bwk", "cbg"], qualifications: [PC, FS], ...standard, travelMinutes: { bwk: 40, cbg: 35 } },
  // hours (break): finished at 11 pm Wednesday, minimum break 10 h.
  { id: "w-kate", firstName: "Kate", lastInitial: "M", pool: "team", siteIds: ["ntc", "bwk"], qualifications: [PC, FS], ...standard, travelMinutes: { ntc: 16, bwk: 12 } },
  // Marketplace kitchen hand; shows the widen step.
  { id: "w-noor", firstName: "Noor", lastInitial: "A", pool: "marketplace", siteIds: ["ntc", "bwk"], qualifications: [FS], ...standard, travelMinutes: { ntc: 25, bwk: 20 } },
  // Marketplace personal care, Brunswick only.
  { id: "w-ben", firstName: "Ben", lastInitial: "H", pool: "marketplace", siteIds: ["bwk"], qualifications: [PC], ...standard, travelMinutes: { bwk: 15 } },
];

// Shifts already on the roster. They set up the overlap, hours and break cases.
const rosteredShifts: Shift[] = [
  shift("sh-r-tom-mon", "ntc", "role-pc", "2027-01-11", "07:00", "19:00", 468),
  shift("sh-r-tom-tue", "ntc", "role-pc", "2027-01-12", "07:00", "19:00", 468),
  shift("sh-r-tom-wed", "ntc", "role-pc", "2027-01-13", "07:00", "19:00", 468),
  shift("sh-r-kate-wed", "bwk", "role-pc", "2027-01-13", "15:00", "23:00", 312),
  shift("sh-r-lena-thu", "cbg", "role-pc", "2027-01-14", "06:00", "14:00", 312),
  shift("sh-r-priya-mon", "ntc", "role-pc", "2027-01-18", "07:00", "15:00", 312),
];

const rostered: Seed["rostered"] = [
  { workerId: "w-tom", shiftId: "sh-r-tom-mon" },
  { workerId: "w-tom", shiftId: "sh-r-tom-tue" },
  { workerId: "w-tom", shiftId: "sh-r-tom-wed" },
  { workerId: "w-kate", shiftId: "sh-r-kate-wed" },
  { workerId: "w-lena", shiftId: "sh-r-lena-thu" },
  { workerId: "w-priya", shiftId: "sh-r-priya-mon" },
];

// Open shifts: the ones the demo offers, soonest first.
const openShifts: Shift[] = [
  shift("sh-wed-night-cbg", "cbg", "role-pc", "2027-01-13", "23:00", "07:00", 312), // expired by 6 am Thursday
  shift("sh-thu-am-ntc", "ntc", "role-pc", "2027-01-14", "07:00", "15:00", 312, "Mei called in sick. Thanks for helping out."),
  shift("sh-thu-pm-bwk", "bwk", "role-kh", "2027-01-14", "15:00", "23:00", 298),
  shift("sh-fri-am-ntc", "ntc", "role-pc", "2027-01-15", "07:00", "15:00", 312),
  shift("sh-fri-am-cbg", "cbg", "role-kh", "2027-01-15", "07:00", "15:00", 298),
  shift("sh-fri-pm-ntc", "ntc", "role-pc", "2027-01-15", "15:00", "23:00", 312),
  shift("sh-sat-am-cbg", "cbg", "role-pc", "2027-01-16", "07:00", "15:00", 356),
  shift("sh-sat-pm-bwk", "bwk", "role-pc", "2027-01-16", "15:00", "23:00", 356),
  shift("sh-sun-am-cbg", "cbg", "role-cl", "2027-01-17", "07:00", "15:00", 318),
  shift("sh-sun-pm-ntc", "ntc", "role-kh", "2027-01-17", "15:00", "23:00", 338),
  shift("sh-mon-pm-ntc", "ntc", "role-pc", "2027-01-18", "15:00", "23:00", 312),
  shift("sh-tue-am-ntc", "ntc", "role-cl", "2027-01-19", "07:00", "15:00", 276),
  shift("sh-tue-pm-cbg", "cbg", "role-pc", "2027-01-19", "15:00", "23:00", 312),
  shift("sh-wed-am-bwk", "bwk", "role-kh", "2027-01-20", "07:00", "15:00", 298),
];

const unavailability: Seed["unavailability"] = [
  { workerId: "w-jordan", start: at("2027-01-14", "00:00"), end: at("2027-01-15", "00:00") },
];

// What happened on Wednesday 13 Jan, before the demo starts. Oldest first.
const WED = "2027-01-13";
const events: DemoEvent[] = [
  { type: "ShiftOpened", at: at(WED, "09:00"), shiftId: "sh-wed-night-cbg" },

  // Filled by Sam 12 minutes after the offers went out.
  { type: "ShiftOpened", at: at(WED, "09:30"), shiftId: "sh-fri-am-cbg" },
  { type: "OffersSent", at: at(WED, "09:31"), shiftId: "sh-fri-am-cbg", workerIds: ["w-sam", "w-hamish", "w-ravi"], pool: "team" },
  { type: "OfferSeen", at: at(WED, "09:40"), shiftId: "sh-fri-am-cbg", workerId: "w-sam" },
  { type: "OfferAccepted", at: at(WED, "09:43"), shiftId: "sh-fri-am-cbg", workerId: "w-sam" },

  // Offered, three seen, no answers yet.
  { type: "ShiftOpened", at: at(WED, "10:00"), shiftId: "sh-fri-pm-ntc" },
  { type: "OffersSent", at: at(WED, "10:01"), shiftId: "sh-fri-pm-ntc", workerIds: ["w-priya", "w-hamish", "w-zoe", "w-jordan", "w-lena", "w-kate"], pool: "team" },
  { type: "OfferSeen", at: at(WED, "10:20"), shiftId: "sh-fri-pm-ntc", workerId: "w-hamish" },
  { type: "OfferSeen", at: at(WED, "10:35"), shiftId: "sh-fri-pm-ntc", workerId: "w-lena" },
  { type: "OfferSeen", at: at(WED, "10:50"), shiftId: "sh-fri-pm-ntc", workerId: "w-kate" },

  // Offered, one "already busy".
  { type: "ShiftOpened", at: at(WED, "11:00"), shiftId: "sh-sun-am-cbg" },
  { type: "OffersSent", at: at(WED, "11:01"), shiftId: "sh-sun-am-cbg", workerIds: ["w-priya", "w-sam", "w-hamish", "w-jordan", "w-lena", "w-ravi"], pool: "team" },
  { type: "OfferSeen", at: at(WED, "11:30"), shiftId: "sh-sun-am-cbg", workerId: "w-lena" },
  { type: "OfferDeclined", at: at(WED, "11:32"), shiftId: "sh-sun-am-cbg", workerId: "w-lena", reason: "already_busy" },
  { type: "OfferSeen", at: at(WED, "12:10"), shiftId: "sh-sun-am-cbg", workerId: "w-jordan" },
  { type: "OfferSeen", at: at(WED, "12:15"), shiftId: "sh-sun-am-cbg", workerId: "w-sam" },

  // Thursday afternoon at Brunswick: three "too far", so it's at risk once the clock starts.
  { type: "ShiftOpened", at: at(WED, "14:00"), shiftId: "sh-thu-pm-bwk" },
  { type: "OffersSent", at: at(WED, "14:01"), shiftId: "sh-thu-pm-bwk", workerIds: ["w-hamish", "w-ravi", "w-kate", "w-zoe"], pool: "team" },
  { type: "OfferSeen", at: at(WED, "14:10"), shiftId: "sh-thu-pm-bwk", workerId: "w-hamish" },
  { type: "OfferDeclined", at: at(WED, "14:12"), shiftId: "sh-thu-pm-bwk", workerId: "w-hamish", reason: "too_far" },
  { type: "OfferSeen", at: at(WED, "14:25"), shiftId: "sh-thu-pm-bwk", workerId: "w-ravi" },
  { type: "OfferDeclined", at: at(WED, "14:27"), shiftId: "sh-thu-pm-bwk", workerId: "w-ravi", reason: "too_far" },

  // The rest are open, with no offers yet.
  { type: "ShiftOpened", at: at(WED, "16:00"), shiftId: "sh-fri-am-ntc" },
  { type: "ShiftOpened", at: at(WED, "16:05"), shiftId: "sh-sat-am-cbg" },
  { type: "ShiftOpened", at: at(WED, "16:10"), shiftId: "sh-sat-pm-bwk" },
  { type: "ShiftOpened", at: at(WED, "16:15"), shiftId: "sh-sun-pm-ntc" },
  { type: "ShiftOpened", at: at(WED, "16:20"), shiftId: "sh-mon-pm-ntc" },
  { type: "ShiftOpened", at: at(WED, "16:25"), shiftId: "sh-tue-am-ntc" },
  { type: "ShiftOpened", at: at(WED, "16:30"), shiftId: "sh-tue-pm-cbg" },
  { type: "ShiftOpened", at: at(WED, "16:35"), shiftId: "sh-wed-am-bwk" },

  { type: "OfferSeen", at: at(WED, "18:05"), shiftId: "sh-thu-pm-bwk", workerId: "w-zoe" },
  // Kate sees it on her break.
  { type: "OfferSeen", at: at(WED, "19:15"), shiftId: "sh-thu-pm-bwk", workerId: "w-kate" },
  { type: "OfferDeclined", at: at(WED, "19:16"), shiftId: "sh-thu-pm-bwk", workerId: "w-kate", reason: "too_far" },
];

export const seed: Seed = {
  sites,
  roles,
  qualifications,
  workers,
  shifts: [...rosteredShifts, ...openShifts],
  rostered,
  unavailability,
  events,
  startAt: at("2027-01-14", "06:00"),
};
