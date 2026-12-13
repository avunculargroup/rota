# Open shifts prototype: implementation spec

Dec 13, 2026 · @Chris Pollard

## Summary

Build a single Next.js app that shows the worker's phone view and the manager's board side by side, driven by one client-side store and a pure TypeScript domain engine. There's no backend in version 1, so it deploys to Vercel as a static-friendly app and runs the demo in one browser tab.

Sources: [PRD](https://claude.ai/artifact/MNvvC4jfNa6Qm21kunb1aK) · [product spec](https://claude.ai/artifact/ECL1NGgSFDwWB8YtqWatXK) · [team walkthrough deck](https://claude.ai/artifact/UTK2pbSFRg1TGicTzKfs9f)

**What's in, by PRD requirement**

| PRD | What | In v1 | Notes |
| --- | --- | --- | --- |
| FR-1 | Six eligibility rules | Yes | Pure functions, fully unit-tested |
| FR-2 | One reason per offer | Yes | Picked from passing rules by a fixed order |
| FR-3 | Worker feed | Yes | Grouped by day, soonest first |
| FR-4 | Accept with 10-second undo | Yes | Undo appends an event; nothing is deleted |
| FR-5 | Lost the race | Yes | Simulated with a demo control and in the scenario |
| FR-6 | Manager board, four columns | Yes | Re-renders from the store; no refresh |
| FR-7 | Offered, seen, declines by reason | Yes | Derived from the event log |
| FR-8 | Decline with reason; mark unavailable | Yes |  |
| FR-9 | At risk within 12 hours | Yes | Uses a simulated clock |
| FR-10 | Widen to marketplace | Yes | Adds marketplace workers to the offer pool |
| FR-11 | Why a worker wasn't offered | Yes | Hover or tap on the manager card |
| FR-12 | Batched notifications | Partly | An in-app banner, not real push |
| FR-13 | My shifts and cancel | Yes |  |
| FR-14 | "Not shown to you" list | Yes | Cheap once rules return reasons |
| FR-15 | AI decline summary | No | Deferred on 13 Dec; the design stays below for later |
| FR-16 | Cascade offering | No | Mentioned in the walkthrough only |

**Key decisions**

- **One page, two panes, one store.** Simplest way to show both sides react to the same event. A two-device demo (phone and laptop) is a later option with Supabase Realtime.
- **Domain logic outside React.** Rules, the lifecycle and selectors live in `src/domain` as plain TypeScript with no UI imports, so they're testable and could move to a server later.
- **Event log as the source of truth.** The store keeps seed data plus an append-only list of events. Board counts, offer states and the replay all derive from it.
- **Simulated clock.** Time is a value in the store that the scenario advances, so "at risk" and "starts in 5 h" are reproducible.

## Architecture

Four layers, and data only flows one way through each: the UI calls store actions, the store appends events and calls the domain, and the UI reads back through selectors.

![Architecture: UI, store, domain, data](architecture.png)

The dashed box is optional and the only part that talks to anything outside the browser. It gets facts, never names.

## Stack and repo layout

Use the current stable versions at build time; nothing here depends on a specific minor version.

| Concern | Choice | Why |
| --- | --- | --- |
| Framework | Next.js (App Router) + TypeScript, strict mode | Your daily stack; one route handler covers the optional AI call |
| Styling | Tailwind CSS with design tokens as CSS variables | Fast to iterate; tokens keep the Rota look consistent |
| Accessible primitives | Radix UI (Dialog, Tooltip, Toggle Group) | Focus handling and screen reader labels for free |
| State | Zustand, one store | Small, works outside React for tests, no provider plumbing |
| Dates | date-fns, with times kept as ISO strings | Simple formatting ("Thu 14 Jan, 7 am") without a heavy library |
| Unit tests | Vitest | Rules and reducer tests run in milliseconds |
| End-to-end | Playwright | Checks the core paths against the PRD's acceptance criteria |
| Hosting | Vercel, unlisted preview URL | Free, quick, and the AI route runs as a serverless function |
| AI (optional) | Vercel AI SDK, model set by env var | Keeps it model-agnostic, like business-mono |

```
open-shifts/
  src/
    app/
      page.tsx                 # demo page: both panes + demo controls
      layout.tsx
      api/decline-summary/route.ts   # optional AI summary
    domain/                    # no React imports in here
      types.ts
      rules/
        index.ts               # runs all rules, picks the reason
        availability.ts
        overlap.ts
        qualification.ts
        site.ts
        hours.ts
        declined.ts
      lifecycle.ts             # event -> state transitions
      selectors.ts             # board columns, counts, feeds
      clock.ts                 # simulated time helpers
      scenario.ts              # the 6 am sick-call script
    store/
      useDemoStore.ts          # Zustand store: seed + events + clock
    seed/
      seed.ts                  # sites, roles, workers, shifts
    components/
      worker/                  # Phone, Feed, OfferCard, OfferDetail, MyShifts, NotShownList, Banner
      manager/                 # Board, BoardColumn, ShiftCard, WhyNotPopover
      demo/                    # PaneSwitcher, ScenarioControls, ClockReadout
      ui/                      # Button, Chip, StatusBadge, Toast
    styles/
      tokens.css
  tests/
    unit/                      # rules, lifecycle, selectors
    e2e/                       # Playwright specs
```

## Domain model

Seed entities never change at runtime; everything that happens is an event. Shift and offer status are derived from events, never stored and edited.

```typescript
// src/domain/types.ts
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
  siteIds: string[];               // sites they're approved for
  qualifications: WorkerQualification[];
  weeklyHoursLimit: number;        // e.g. 38
  minBreakHours: number;           // e.g. 10
  travelMinutes: Record<string, number>; // siteId -> minutes, for the card
};

export type Unavailability = { workerId: string; start: ISODateTime; end: ISODateTime };

export type Shift = {
  id: string;
  siteId: string;
  roleId: string;
  start: ISODateTime;
  end: ISODateTime;
  pay: number;                     // whole dollars for the shift, sample figure
  managerNote?: string;
};

export type Rostered = { workerId: string; shiftId: string }; // already-assigned shifts

export type RuleId = "availability" | "overlap" | "qualification" | "site" | "hours" | "declined";

export type RuleResult = {
  rule: RuleId;
  pass: boolean;
  workerReason?: string;   // shown to the worker when it passes
  managerReason?: string;  // shown to the manager when it fails
  workerFailReason?: string; // shown to the worker in "Not shown to you" when it fails
};

export type Eligibility = {
  workerId: string;
  shiftId: string;
  eligible: boolean;
  results: RuleResult[];
  reason: string | null;   // the one line on the offer card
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
```

Notes:

- `UnavailabilityAdded` is an event, so marking time unavailable after a decline feeds straight back into the rules.
- Pay is a seeded figure per shift. There's no award or rate logic anywhere, matching the PRD's non-goals.
- `lastInitial` keeps the privacy rule: other workers only ever see first names.

## Eligibility engine

Each rule is a pure function from a context to a result. `checkEligibility` runs all six, marks the worker eligible only if every rule passes, and picks one worker-facing reason by a fixed order.

```typescript
// src/domain/rules/index.ts
export type RuleContext = {
  worker: Worker;
  shift: Shift;
  role: Role;
  site: Site;
  workerShifts: Shift[];            // shifts already rostered or accepted
  unavailability: Unavailability[]; // this worker's windows
  hasDeclined: boolean;
};

export type Rule = (ctx: RuleContext) => RuleResult;

const RULES: Rule[] = [availability, overlap, qualification, site, hours, declined];
const REASON_ORDER: RuleId[] = ["overlap", "hours", "availability", "qualification", "site"];

export function checkEligibility(ctx: RuleContext): Eligibility {
  const results = RULES.map((rule) => rule(ctx));
  const eligible = results.every((r) => r.pass);
  const reason = eligible
    ? REASON_ORDER.map((id) => results.find((r) => r.rule === id))
        .find((r) => r?.workerReason)?.workerReason ?? null
    : null;
  return { workerId: ctx.worker.id, shiftId: ctx.shift.id, eligible, results, reason };
}
```

| Rule | Passes when | Worker sees (on pass) | Manager sees (on fail) |
| --- | --- | --- | --- |
| `availability` | No unavailability window overlaps the shift | "You're free Thursday" (only when they have time marked unavailable within a day either side) | "Unavailable Thursday" |
| `overlap` | No other shift of theirs overlaps | "Doesn't clash with your Friday shift" (only when they have a shift within a day either side) | "Already working 7 am – 3 pm" |
| `qualification` | The role needs none, or they hold it and it hasn't expired by the shift's end | "You're qualified for Personal care" (only when the role needs one) | "Qualification expired 2 Jan" or "Not qualified for Personal care" |
| `site` | The site is in their approved list | "You've worked at Northcote before" | "Not approved for Northcote" |
| `hours` | This shift keeps their Monday-to-Sunday total within their limit, and leaves at least their minimum break before and after their nearest shifts | "Keeps you under 38 hours this week" (only when they already have hours that week) | "Would go over 38 hours" or "Less than 10 h break after Friday shift" |
| `declined` | They haven't declined this shift | (nothing) | "Declined earlier" |

Implementation notes:

- **Time zone.** Keep ISO strings with offsets. Format and work out weekdays and weeks with `Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Melbourne" })`, so the demo reads correctly from any machine.
- **Intervals are half-open** (`[start, end)`), so a shift ending at 3 pm doesn't clash with one starting at 3 pm.
- **Reason order is a product choice,** not logic. It lives in one constant so it's easy to test variations in usability sessions. It runs from most to least specific: overlap, hours and availability only give a line when something nearby makes it worth saying, and site always has one, so it's the fallback. (Changed 13 Dec from availability first, which made every offer read "You're free Thursday".)
- **No AI in this layer.** The engine should be fully deterministic and explainable, as the PRD's Explainability requirement asks.

**Unit tests (Vitest)**

- Each rule: one pass case, one fail case, and the edge case that matters (back-to-back shifts, a qualification expiring mid-shift, exactly at the hours limit, a break one minute short).
- `checkEligibility`: all pass gives the reason from the first rule in `REASON_ORDER` that has one; any fail gives `eligible: false` and `reason: null`.
- A table-driven test over the seed data, asserting the expected eligible workers for each seeded shift. This catches seed edits that quietly break the demo.

## Lifecycle, events and store

The store holds seed data, an append-only event list and a simulated clock. Every status on screen comes from a selector over those three, so the board and the phone can never disagree.

**Shift status, worked out in this order** (`src/domain/lifecycle.ts`)

| Check | Status |
| --- | --- |
| A `ShiftWithdrawn` event exists | `withdrawn` |
| The latest `OfferAccepted` hasn't been followed by `AcceptUndone` or `ShiftCancelledByWorker` for that worker | `filled` |
| The clock has passed the shift's start | `expired` |
| It starts within `AT_RISK_HOURS` (12) of the clock and hasn't been widened to the marketplace | `at_risk` |
| At least one `OffersSent` exists | `offered` |
| Otherwise | `open` |

The board's four columns are `open`, `offered`, `at_risk` and `filled`. Expired and withdrawn shifts drop off the board into a small "Closed" count. A widened shift counts as `offered`, so widening moves it out of At risk (FR-10).

On the phone, a shift someone else has just taken (or that was withdrawn) stays in the feed for `JUST_CHANGED_MINUTES` (60 simulated minutes), so the "Just filled" and withdrawn card states can show; then it drops off.

**Offer status for one worker:** `accepted` if they're the current winner; `lost` if someone else is; `declined` if they declined; `withdrawn` if the shift was; `seen` if an `OfferSeen` exists; otherwise `sent`.

**Store shape and actions** (`src/store/useDemoStore.ts`)

```typescript
type DemoState = {
  seed: Seed;
  events: DemoEvent[];
  now: ISODateTime;              // simulated clock
  viewerWorkerId: string;        // whose phone the worker pane shows
  undo: { shiftId: string; workerId: string; expiresAtMs: number } | null; // real time
  banner: { text: string; urgent: boolean } | null;
  aiSummaryEnabled: boolean;
};

type DemoActions = {
  openShift(shiftId: string): void;      // ShiftOpened, then OffersSent to eligible team workers
  markSeen(shiftId: string): void;       // when the viewer opens the offer
  accept(shiftId: string): "accepted" | "lost";
  undoAccept(): void;                    // only inside the 10-second window
  decline(shiftId: string, reason?: DeclineReason): void;
  markUnavailable(start: ISODateTime, end: ISODateTime): void;
  cancelMyShift(shiftId: string, reason: string): void; // shift reopens and re-offers
  widen(shiftId: string): void;          // ShiftWidened, then OffersSent to eligible marketplace workers
  withdraw(shiftId: string): void;
  simulateOtherAccept(shiftId: string): void; // another offered worker takes it
  advanceClock(minutes: number): void;
  setViewer(workerId: string): void;
  reset(): void;
};
```

**Rules for the tricky parts**

- **Race.** `accept` checks the derived status first. If the shift is already `filled`, it appends nothing and returns `"lost"`, and the card shows "Just filled" with up to two similar open shifts (same role, within three days). In one store this is trivially atomic; a server version would need a conditional write.
- **Undo.** The 10-second window runs on real time (`setTimeout`), not the simulated clock, so it feels right during a demo even if the scenario is fast-forwarding.
- **Re-offering.** After `cancelMyShift`, the shift goes back to `open` and offers go to eligible team workers again, leaving out the person who cancelled.
- **Eligibility at render.** Feeds re-run the engine every render. If a worker marks Thursday unavailable, Thursday offers leave their feed straight away and move to "Not shown to you" with the reason.
- **Banner.** `OffersSent` to the viewer sets one banner per batch ("2 new shifts you can take"). It's urgent-styled only when a shift starts within 12 hours.

**Selectors** (`src/domain/selectors.ts`): `shiftStatus`, `offerStatus`, `boardColumns` (with offered, seen and declined-by-reason counts), `feedFor(workerId)` grouped by day, `myShifts(workerId)`, `notShownFor(workerId)`, `whyNot(shiftId, workerId)`, and `declineSummaryInput(shiftId)` for the optional AI route.

## UI

One route, `/`, shows a demo bar on top, the manager board on the left and a phone frame on the right. Below 1024 px wide, a two-tab switcher shows one pane at a time.

**Demo bar** (`components/demo`)

- Clock readout ("Thu 14 Jan, 6:02 am") with +15 min and +1 h buttons.
- "Play sick call", "Step", "Someone else accepts" (for the race) and "Reset".
- Viewer picker: whose phone the right pane shows.
- "AI summary" toggle, hidden unless the env var is set.
- A small "Sample data" label, always visible.

**Worker pane** (`components/worker`), inside a 390 × 844 phone frame

| Component | What it does |
| --- | --- |
| `Banner` | One line for a new batch of offers; `aria-live="polite"`; urgent style near start |
| `Feed` | Day groups ("THU 14 JAN"), soonest first; empty state with a link to update availability |
| `OfferCard` | Time (largest), pay for the shift, site · role · travel, source chip, reason line, Decline and Accept buttons (44 px tall) |
| `OfferDetail` | Radix Dialog as a bottom sheet: breaks, who else is on (first names), address, travel note, manager note |
| `DeclineSheet` | Four one-tap reasons and Skip; "Already busy" then offers "Mark this time unavailable?" |
| `UndoToast` | "Shift accepted" with Undo for 10 seconds, then "Added to My shifts" |
| `MyShifts` | Accepted shifts, with Cancel (asks for a reason) |
| `NotShownList` | Collapsed by default; each hidden shift with its failing rule in plain words |

Card states to build: default, seen, pending (spinner on Accept), accepted, just filled (Accept disabled plus similar shifts), withdrawn.

**Manager pane** (`components/manager`)

| Component | What it does |
| --- | --- |
| `Board` | Columns in this order: At risk, Open, Offered, Filled; a "Closed" count underneath |
| `ShiftCard` | Time, site · role, "Starts in 5 h" when at risk, "5 offered · 3 seen", declines grouped ("2 too far"), filled by first name and time to fill |
| `WidenButton` | On At risk cards only: "Offer to marketplace" |
| `WhyNotPopover` | Radix Popover listing team workers not offered, each with the manager-facing reason |
| `DeclineSummary` | Optional one-line AI summary under the declines, with a "generated" label |

When a card changes column, give it a short highlight (respecting reduced motion) and announce the change in a polite live region.

**Design tokens** (`styles/tokens.css`), for the invented Rota brand

```css
:root {
  --bg: #F6F6F3;        /* page */
  --surface: #FFFFFF;   /* cards, phone */
  --ink: #1C1F23;       /* text */
  --muted: #5B6470;     /* secondary text, 5.9:1 on white */
  --line: #E2E4E8;      /* borders */
  --accent: #2F55D4;    /* primary action only */
  --accent-ink: #FFFFFF;
  --status-open: #5B6470;
  --status-offered: #2F55D4;
  --status-risk: #A24B00;   /* always with an icon and the word "At risk" */
  --status-filled: #1F7A4D; /* always with an icon and the word "Filled" */
  --radius: 14px;
  --space: 8px;
}
```

One sans-serif family (Inter or the system stack), tabular figures for times and pay, at most three type sizes in the phone. Status is never shown by colour alone.

## Seed data and the sick-call scenario

The seed is a week of aged-care shifts at three sites, with 12 workers, each failing at most one rule, so every rule shows up in the demo. All names, sites and figures are invented.

**Sites and roles**

| Sites | Roles (qualification needed) |
| --- | --- |
| Northcote, Brunswick, Coburg | Personal care (personal care certificate) · Kitchen hand (food safety certificate) · Cleaner (none) |

**Workers**

| Worker | Pool | Set up to show |
| --- | --- | --- |
| Priya S. | Team | Eligible for most shifts; the default phone viewer |
| Sam T. | Team | Eligible; used for "Someone else accepts" |
| Hamish D. | Team | Eligible; declines with "Too far" in the scenario |
| Zoe F. | Team | Eligible; declines with "Already busy" and marks the time unavailable |
| Jordan K. | Team | Unavailable Thursday (`availability`) |
| Aisha R. | Team | Personal care certificate expired 2 Jan (`qualification`) |
| Tom B. | Team | 36 hours already this week, limit 38 (`hours`) |
| Lena V. | Team | Already working Thursday 6 am – 2 pm at Coburg (`overlap`) |
| Ravi P. | Team | Not approved for Northcote (`site`) |
| Kate M. | Team | Finished at 11 pm Wednesday, minimum break 10 h (`hours`, break) |
| Noor A. | Marketplace | Kitchen hand; shows the widen step |
| Ben H. | Marketplace | Personal care at Brunswick only |

**Shifts:** about 20 across Thu 14 Jan to Wed 20 Jan 2027, built by a small helper in `seed.ts`. Two matter for the demo:

- `sh-thu-am-ntc`: Thursday 7 am – 3 pm, Northcote, Personal care, $312. Opened by the sick call.
- `sh-thu-pm-bwk`: Thursday 3 pm – 11 pm, Brunswick, Kitchen hand, $298. Offered the day before, with three "Too far" declines in the seed events, so it's At risk once the clock starts. The seed's event list holds those offers and declines.

**Scenario script** (`src/domain/scenario.ts`)

The clock starts at Thu 14 Jan 2027, 6:00 am (Melbourne time). "Play" runs a step every 2.5 seconds; "Step" runs one at a time.

1. **6:02 am** · Open `sh-thu-am-ntc` with the manager note "Mei called in sick".
2. **6:03 am** · Rules run; offers go to Priya, Sam, Hamish and Zoe. Priya's phone shows the banner.
3. **6:05 am** · Priya, Sam and Hamish see the offer. The board shows "4 offered · 3 seen".
4. **6:09 am** · Hamish declines: too far.
5. **6:11 am** · Zoe declines: already busy, and marks Thursday unavailable. The manager's why-not list now shows her reason.
6. **6:14 am** · **Waits for the presenter** to tap Accept on Priya's phone. The undo toast shows; the card moves to Filled: "Filled by Priya in 11 min".
7. **6:20 am** · Points the presenter at `sh-thu-pm-bwk` in At risk with "3 said too far". The presenter clicks "Offer to marketplace"; Noor gets the offer.

Step 6 waiting for a real tap is deliberate: the live moment is the point of the demo. "Reset" puts the seed and the clock back.

## Optional AI decline summary

**Deferred.** Not part of this build (decided 13 Dec 2026). The design is kept here in case it comes back later.

The numbers are worked out in code and checked in code; a model only turns them into one sentence. If the model is off, slow or wrong, a plain template sentence shows instead, so the demo never depends on it.

**Flow**

1. `declineSummaryInput(shiftId)` builds the facts from the event log. No names or worker IDs go in.
2. The card calls `POST /api/decline-summary` with those facts, once per shift per change in its events (cached by `shiftId` plus event count).
3. The route calls the model through the Vercel AI SDK, with the model ID set by `AI_MODEL` and the provider key from the environment.
4. A deterministic check runs on the reply. It must be one sentence, under 25 words, and every number in it must appear in the input. Failing any of those returns the template instead.
5. The card shows the sentence with a small "Generated" label.

```typescript
// input to the route
type DeclineSummaryInput = {
  shiftLabel: string;          // "Thu 3 pm – 11 pm, Brunswick, Kitchen hand"
  hoursToStart: number;        // 9
  offered: number;             // 6
  seen: number;                // 5
  declines: Record<DeclineReason, number>; // { too_far: 3, pay: 0, already_busy: 1, other: 0 }
  marketplaceAvailable: boolean;
};

// template fallback, also used when the toggle is off
// "4 declined, mostly too far (3). Starts in 9 h. Marketplace is available."
```

**Prompt (system)**

> Write one sentence of 25 words or fewer for a roster manager about why an open shift hasn't been filled. Use only the numbers and reasons given. Don't guess at causes beyond them. Don't mention pay rates or awards. If the marketplace is available and the shift starts within 12 hours, you may suggest offering it there. Plain Australian English.

**Switches:** the toggle only appears when `NEXT_PUBLIC_AI_SUMMARY=1`; the route returns the template when `AI_MODEL` or the key is missing. Log input, output and whether the check passed to the console, which gives you material for the walkthrough.

## Testing

Unit tests cover the domain layer, where the rules live; five Playwright specs cover the core paths from the PRD. Run unit tests and typecheck in CI on every push; the e2e suite can run on demand.

**Unit (Vitest, `tests/unit`)**

- Rules: pass, fail and edge case for each (see Eligibility engine).
- `checkEligibility`: reason order, all-fail and one-fail cases.
- Lifecycle: every row of the status table, including undo after accept, cancel after accept, and expiry.
- Selectors: board counts (offered, seen, declines by reason), feed grouping and order, `notShownFor`, `whyNot`.
- Seed snapshot: the expected eligible workers for every seeded shift.
- AI check: the number check rejects a reply with a number not in the input, and the template handles every reason mix.

**End-to-end (Playwright, `tests/e2e`)**

| Spec | Given | When | Then | PRD |
| --- | --- | --- | --- | --- |
| `accept.spec.ts` | Priya has the Thursday offer | She taps Accept | Undo toast shows for 10 s; the shift is in My shifts; the board card is in Filled | FR-4, FR-6 |
| `race.spec.ts` | Priya is viewing the offer | "Someone else accepts" runs | Her card reads "Just filled" and Accept is disabled | FR-5 |
| `hidden.spec.ts` | Jordan is unavailable Thursday | The Thursday shift opens | It isn't in Jordan's feed; it's in his "Not shown to you" list; the manager's why-not shows "Unavailable Thursday" | FR-1, FR-11, FR-14 |
| `decline.spec.ts` | Zoe has the offer | She declines with "Already busy" and marks the time unavailable | It leaves her feed; the board shows one "already busy" decline | FR-8 |
| `at-risk.spec.ts` | The Brunswick shift starts in under 12 h | The manager clicks "Offer to marketplace" | It moves from At risk to Offered; Noor has the offer | FR-9, FR-10 |

**Accessibility checks**

- Run `@axe-core/playwright` on the demo page in each e2e spec, and fail on serious or critical issues.
- A manual pass with VoiceOver on the phone pane, plus keyboard-only on the board, before recording the walkthrough. The PRD says this is designed for, not tested with users, and that stays true.

## Build plan

Eleven tickets, domain first and UI second, so the rules are tested before anything is drawn. Session 1 ends with a working loop; session 2 adds the edges, the scenario and the walkthrough.

| # | Ticket | Done when | Session |
| --- | --- | --- | --- |
| T1 | Scaffold: Next.js, TypeScript strict, Tailwind, Vitest, Playwright, tokens.css | `npm test` and `npm run build` pass on an empty page | 1 |
| T2 | Domain types and seed data | Seed loads; snapshot test lists eligible workers per shift (failing until T3) | 1 |
| T3 | Six rules and `checkEligibility` | All rule tests and the seed snapshot pass | 1 |
| T4 | Lifecycle and selectors | Status-table and board-count tests pass | 1 |
| T5 | Store and actions | Accept, undo, decline, widen and race covered by store tests | 1 |
| T6 | Worker pane: feed, card, detail, decline sheet, undo toast | Priya can accept and decline by hand | 1 |
| T7 | Manager board and why-not popover | Board updates live when Priya acts | 1 |
| T8 | Edge states, My shifts, "Not shown to you", banner | Just filled, empty, pending and withdrawn states all render | 2 |
| T9 | Demo bar, clock, scenario and reset | The scenario runs end to end and waits at step 6 | 2 |
| T10 | Accessibility pass, e2e specs, deploy, record walkthrough | Five e2e specs and axe pass; unlisted Vercel link works on a phone | 2 |
| T11 | Deferred: AI decline summary | Template fallback works with the key unset; the check rejects a bad number | 2 |

**Kickoff prompt for Claude Code**

Export this doc as Markdown into the new repo as `docs/implementation-spec.md`, then start with:

```markdown
Read docs/implementation-spec.md. It's the spec for a small demo app,
"Rota", showing open shifts from a worker's phone and a manager's board.

Work through the build plan one ticket at a time, starting with T1.
For each ticket:
- Tell me your plan in a few lines before writing code.
- Keep src/domain free of React imports.
- Write the tests in the ticket's "Done when" column first, then the code.
- Run typecheck and tests, and stop when the ticket is done so I can review.

Rules:
- No AI or randomness in the eligibility rules. They must be deterministic.
- Times are ISO strings with offsets; format with Intl in Australia/Melbourne.
- All names, sites and pay are sample data from the spec. Don't invent more.
- Don't add libraries beyond the stack table without asking.

Start with T1.
```

It stops after each ticket on purpose. Reviewing each step, and saying in the walkthrough what you checked or changed, is the "use AI to prototype, then check it" habit the role asks for.

**Open decisions before T2**

- [x] Seed data: aged care (decided 13 Dec).
- [x] AI decline summary: not in this build (decided 13 Dec).
