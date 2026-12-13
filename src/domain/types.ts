// Rota domain types. Plain TypeScript: no React imports anywhere in src/domain.

export type ISODateTime = string; // "2027-01-14T07:00:00+11:00"

export type Site = { id: string; name: string; suburb: string; travelNote: string };
export type Role = { id: string; name: string; qualificationId: string | null };
export type Qualification = { id: string; name: string };

export type WorkerQualification = { qualificationId: string; expiresOn: string | null };

export type Worker = {
  id: string;
  firstName: string;
  lastInitial: string;
  pool: "team" | "marketplace";
  siteIds: string[]; // sites they're approved for
  qualifications: WorkerQualification[];
  weeklyHoursLimit: number; // e.g. 38
  minBreakHours: number; // e.g. 10
  travelMinutes: Record<string, number>; // siteId -> minutes, for the card
};

export type Unavailability = { workerId: string; start: ISODateTime; end: ISODateTime };

export type Shift = {
  id: string;
  siteId: string;
  roleId: string;
  start: ISODateTime;
  end: ISODateTime;
  pay: number; // whole dollars for the shift, sample figure
  managerNote?: string;
};

export type Rostered = { workerId: string; shiftId: string }; // already-assigned shifts

export type RuleId = "availability" | "overlap" | "qualification" | "site" | "hours" | "declined";

export type RuleResult = {
  rule: RuleId;
  pass: boolean;
  workerReason?: string; // shown to the worker when it passes
  managerReason?: string; // shown to the manager when it fails
  workerFailReason?: string; // shown to the worker in "Not shown to you" when it fails
};

export type Eligibility = {
  workerId: string;
  shiftId: string;
  eligible: boolean;
  results: RuleResult[];
  reason: string | null; // the one line on the offer card
};

export type DeclineReason = "too_far" | "pay" | "already_busy" | "other";

export type ShiftStatus = "open" | "offered" | "at_risk" | "filled" | "expired" | "withdrawn";
export type OfferStatus = "sent" | "seen" | "accepted" | "declined" | "lost" | "withdrawn";

export type DemoEvent =
  | { type: "ShiftOpened"; at: ISODateTime; shiftId: string }
  | { type: "OffersSent"; at: ISODateTime; shiftId: string; workerIds: string[]; pool: "team" | "marketplace" }
  | { type: "OfferSeen"; at: ISODateTime; shiftId: string; workerId: string }
  | { type: "OfferAccepted"; at: ISODateTime; shiftId: string; workerId: string }
  | { type: "AcceptUndone"; at: ISODateTime; shiftId: string; workerId: string }
  | { type: "OfferDeclined"; at: ISODateTime; shiftId: string; workerId: string; reason?: DeclineReason }
  | { type: "UnavailabilityAdded"; at: ISODateTime; workerId: string; start: ISODateTime; end: ISODateTime }
  | { type: "ShiftWidened"; at: ISODateTime; shiftId: string }
  | { type: "ShiftCancelledByWorker"; at: ISODateTime; shiftId: string; workerId: string; reason: string }
  | { type: "ShiftWithdrawn"; at: ISODateTime; shiftId: string };

/** Everything the demo starts from. Never changes at runtime; what happens next is appended as events. */
export type Seed = {
  sites: Site[];
  roles: Role[];
  qualifications: Qualification[];
  workers: Worker[];
  shifts: Shift[]; // rostered and open shifts alike
  rostered: Rostered[]; // which shifts are already assigned, and to whom
  unavailability: Unavailability[];
  events: DemoEvent[]; // what happened before the demo starts, oldest first
  startAt: ISODateTime; // where the simulated clock starts
};
