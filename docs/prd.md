# PRD: Open shifts

Dec 13, 2026 · @Chris Pollard

## Document details

| Field | Value |
| --- | --- |
| Owner | @Chris Pollard |
| Status | Draft |
| Version | 0.1 |
| Last updated | Dec 13, 2026 |
| Reviewers | \[Design lead\], \[Engineering lead\], \[Head of Product\] |
| Related | [Spec](https://claude.ai/artifact/ECL1NGgSFDwWB8YtqWatXK) · [Team walkthrough deck](https://claude.ai/artifact/UTK2pbSFRg1TGicTzKfs9f) |

This is a concept PRD, written for a demo. It's built on public information and assumptions, not on customer research or knowledge of any company's internal systems. "Rota" is a working name for the prototype. Assumptions are marked as they come up.

## Summary

Open shifts often go to workers who can't take them, so managers fill gaps by phone. This PRD proposes showing each worker only the shifts they're eligible for, with one plain reason on each offer, and giving managers a board that puts at-risk shifts first.

- **Problem:** offers reach the wrong people, workers learn to ignore them, and managers chase gaps outside the system.
- **Proposal:** eligibility worked out in code before any offer goes out; one feed for team and marketplace offers; a manager board with four statuses and a single escalation step.
- **The bet:** fewer, better-targeted offers with a reason will fill shifts faster and cut the calls managers make around the system.
- **First step:** a working prototype with sample data, to test the idea with workers, managers and Design before anything goes on a roadmap.

## Background and problem

Frontline employers in aged care, hospitality and similar sectors fill gaps in the roster every day, often at short notice. The rostering system usually knows who is rostered, available and qualified, but that knowledge doesn't always shape who gets asked.

**What happens today (assumed, to confirm with customers)**

1. A shift opens, often after an early-morning sick call.
2. Offers go out broadly, including to people who are unavailable, unqualified or already working.
3. Some workers decline or ignore the offer. Others stop paying attention to offers at all.
4. The manager can't easily see who has seen the offer, so they phone and text around the system.
5. If no one internal takes it, the shift goes to an agency or the marketplace, usually late and at higher cost.

**Evidence so far**

| Source | What it says | Strength |
| --- | --- | --- |
| Public App Store review of a legacy shift app | A worker was offered shifts on days they'd marked unavailable, then phoned by a manager asking why they'd declined | One anecdote |
| Public job ad for a worker-experience product role | Names "making it easier for workers to find and accept extra shifts while giving roster managers a clear view of which shifts are filled" as a priority | Signals the problem is recognised |
| Public product announcements in the sector | Vendors are moving to connect internal shift fill with marketplaces and agencies in one system | Market direction |

None of this is customer research. The first job after the prototype is to talk to workers and managers and check each step above.

## Goals, non-goals and success metrics

The goal is more open shifts filled by the right person, sooner, with less chasing. Targets are left open until there are baselines to set them against.

**Goals**

1. Workers see only shifts they can take, and understand why each one is offered.
2. Workers can accept or decline a shift in under a minute, one-handed.
3. Managers can see at a glance what's filled, what's at risk and what needs them.
4. Escalation to the marketplace is a deliberate step, not the default.

**Non-goals**

- Building rosters or changing how shifts are created.
- Calculating pay or interpreting awards.
- Agency and labour-hire workflows beyond labelling the offer's source.
- Timesheets, clocking in and out, or payroll.

**Success metrics**

| Metric | Type | Why it matters | Target |
| --- | --- | --- | --- |
| Share of open shifts filled before start | Primary | The outcome everyone wants | \[after baseline\] |
| Median time from shift opening to filled | Primary | Speed matters most for short-notice gaps | \[after baseline\] |
| Offer acceptance rate | Worker | Better targeting should lift it | \[after baseline\] |
| Offers sent to unavailable or ineligible workers | Worker | Should fall close to zero | \[after baseline\] |
| Calls or messages managers send outside the system | Manager | The chasing this is meant to replace | \[after baseline\] |
| Workers muting offer notifications | Guardrail | Rising means we're adding noise | Should not rise |
| No-shows on accepted shifts | Guardrail | Fast accepts shouldn't mean unreliable ones | Should not rise |
| Shifts filled in breach of a rule | Guardrail | Compliance can't slip | Zero |

## Users and user stories

Two people share every open shift: the worker who might take it and the manager who needs it filled. Both descriptions are assumptions to test.

|  | Worker | Roster manager |
| --- | --- | --- |
| Who | Casual or part-time frontline worker across one to three sites | Facility or venue manager responsible for cover |
| Where | Phone, one-handed, on a break | Desk or tablet, sometimes a phone on the floor |
| Job to be done | "When a shift comes up that I could work, let me decide and lock it in within a minute." | "When a shift opens, show me it's being filled by the right person, and tell me early if it isn't." |

**Worker stories**

| ID | As a worker, I want to… | So that… |
| --- | --- | --- |
| US-1 | see only shifts I can actually work | I don't waste time on offers that don't fit |
| US-2 | see when, pay and where at a glance | I can decide quickly |
| US-3 | know why I'm being offered a shift | I trust the offers I get |
| US-4 | accept with one tap and undo a mistake | accepting is fast but forgiving |
| US-5 | decline with a quick reason | I'm not asked again for the same thing |
| US-6 | know straight away if someone else took it | I don't think I've got a shift I haven't |

**Manager stories**

| ID | As a manager, I want to… | So that… |
| --- | --- | --- |
| US-7 | see every open shift by status, at-risk first | I know where to spend my time |
| US-8 | see who an offer went to, who has seen it and why people declined | I don't have to phone around to find out |
| US-9 | widen an at-risk shift to the marketplace in one step | I can escalate on purpose, not by default |
| US-10 | see why a particular worker wasn't offered a shift | I can trust the rules, or spot when they're wrong |

## Requirements

Seven P0 requirements make the core loop work: eligibility, the reason line, the feed, accept, the race, and the manager board. Everything else improves it.

**Functional requirements**

| ID | Requirement | Priority | Stories |
| --- | --- | --- | --- |
| FR-1 | Before any offer goes out, check each worker against six rules: not marked unavailable; no overlapping shift; holds the role's qualification and it's current; approved for the site; stays under their weekly hours and keeps their minimum break; hasn't declined this shift. | P0 | US-1 |
| FR-2 | Each offer shows one plain-language reason, taken from a passing rule ("You're free Thursday"). | P0 | US-3 |
| FR-3 | The worker feed lists eligible shifts soonest first, grouped by day, showing time, pay for the shift, site, role and source (team or marketplace). | P0 | US-2 |
| FR-4 | A worker can accept from the card or the details, sees a confirmed state, and can undo within 10 seconds. | P0 | US-4 |
| FR-5 | If a shift is filled or withdrawn while a worker is viewing it, the card updates at once, Accept is disabled, and similar shifts are shown. Only one worker can win a shift. | P0 | US-6 |
| FR-6 | The manager board shows every open shift under Open, Offered, At risk or Filled, and updates without a refresh. | P0 | US-7 |
| FR-7 | Each board card shows how many workers were offered, how many have seen it, and declines grouped by reason. | P0 | US-8 |
| FR-8 | A worker can decline with an optional one-tap reason. Choosing "Already busy" offers to mark that time unavailable. | P1 | US-5 |
| FR-9 | A shift becomes At risk when it's unfilled within a set time of its start (12 hours in the prototype, configurable). | P1 | US-7 |
| FR-10 | A manager can widen an at-risk shift to the marketplace in one action, and the card shows the change. | P1 | US-9 |
| FR-11 | A manager can see the failing rule for any worker who wasn't offered a shift. | P1 | US-10 |
| FR-12 | New offers are batched into one notification, quiet hours are respected, and urgent styling is kept for shifts starting soon. | P1 | US-2 |
| FR-13 | Accepted shifts appear in My shifts. Cancelling inside a set window asks for a reason, tells the manager and returns the shift to Open. | P1 | US-4 |
| FR-14 | A collapsed "Not shown to you" list shows hidden shifts and the rule that hid each one. | P2 | US-3 |
| FR-15 | Optional AI decline summary for managers: counts and reasons are computed in code, and a model only writes the sentence. Behind a toggle. | P2 | US-8 |
| FR-16 | Cascade offering as an alternative to first-to-accept: offer to best-fit workers first, then widen after a set time. | P2 | US-9 |

**Non-functional requirements**

| Area | Requirement |
| --- | --- |
| Accessibility | Aim for WCAG 2.2 AA: 4.5:1 text contrast, 44 × 44 px tap targets, layouts that hold at 200% text, labels for screen readers, status never shown by colour alone. |
| Explainability | Every eligibility decision is logged with each rule's result, so any offer, or any missing offer, can be explained. |
| Integrity | Accepting is atomic: exactly one worker gets a shift, however many tap at once. |
| Performance | The feed is usable within about 2 seconds on a mid-range phone on mobile data (prototype target). |
| Poor connection | A cached feed shows when it was last updated. Accepting shows a clear pending state, then confirmed or failed. |
| Privacy | Workers see only first names of others on a shift. Decline reasons are visible to managers only. |
| Language | Plain English, short words, Australian spelling. No internal jargon such as "eligible" or "fulfilment" in the worker view. |
| Audit | An append-only event log records who did what and when; it drives the board and can be replayed. |

## Experience and design

The worker view is built for a three-second glance on a phone; the manager view is built for scanning many shifts at once. Screens are in the [team walkthrough deck](https://claude.ai/artifact/UTK2pbSFRg1TGicTzKfs9f) (slides 6 and 8), and the shift lifecycle diagram is in the [spec](https://claude.ai/artifact/ECL1NGgSFDwWB8YtqWatXK).

**Key flows**

1. **Accept an offer.** Notification, then the feed, then the offer card, then Accept with a 10-second undo, then My shifts. The manager's card moves to Filled.
2. **Decline an offer.** Decline, then an optional reason. "Already busy" offers to mark the time unavailable. The manager sees the reason grouped with others.
3. **Lose the race.** The card shows "Just filled", Accept is disabled and similar shifts are offered.
4. **Rescue an at-risk shift.** The shift moves to At risk near its start time. The manager reviews declines and widens it to the marketplace, and the card returns to Offered.

**Design principles**

1. **Order by what decides the shift.** When, then pay, then where and how far, then role. Source and reason come last, in quieter type.
2. **One reason, in plain words.** A single sentence, not a list of checks.
3. **Forgiving, not fussy.** Undo instead of "Are you sure?", except where the stakes are higher, such as overtime or a new site.
4. **One feed.** Team and marketplace offers in one list with a source chip, not two tabs.
5. **The board shows what needs the manager.** At risk first, with one clear next step.
6. **Honest about state.** Pending, confirmed, failed and "last updated" are always visible.

**Design questions for Design**

- Should swipe-to-accept stay as a shortcut beside the buttons, or go?
- How should a marketplace offer introduce a site the worker has never been to?
- What's the right urgent treatment that doesn't train people to ignore it?

## Release plan

The work moves in four phases, and each one has to pass a gate before the next starts. The prototype phase is the current one. Durations are left open until the team agrees the gates.

Phases: Prototype → (gate: team agrees it's worth testing) → Discovery → (gate: problem confirmed, baselines set) → Usability test → (gate: testers can say why an offer was shown) → Pilot.

The pilot ends with a roadmap decision: if fill rate and time to fill improve and the guardrails hold, the feature earns a place on the roadmap. If not, the findings still feed the worker app's backlog.

## Risks, dependencies and open questions

The biggest risk is that the assumptions are wrong, so the first milestone is research, not build.

**Risks**

| Risk | Impact | Mitigation |
| --- | --- | --- |
| The problem is smaller or different than assumed | High | Interview workers and managers before any build beyond the prototype |
| Eligibility data (availability, qualifications, hours) is incomplete or stale | High | Show the reason line so bad data is visible; let workers flag a wrong reason |
| Hiding shifts feels unfair to workers | Medium | Test the "Not shown to you" list; explain each hidden shift |
| First-to-accept rewards whoever is fastest, not best fit | Medium | Compare with cascade offering in the pilot |
| Fewer offers means fewer fills in thin labour pools | Medium | Watch fill rate closely; widen to the marketplace earlier where pools are small |

**Dependencies**

- Reliable availability, qualification and site-approval data for every worker.
- A way to set weekly hours limits and minimum breaks per worker or award.
- Marketplace and agency integration for the escalation step.
- Push notification support in the worker app.

**Open questions**

- [ ] Who gets the shift: first to accept, manager approval, or cascade?
- [ ] Should shifts a worker can't take be hidden, listed with a reason, or shown greyed out?
- [ ] What are today's baselines for fill rate and time to fill?
- [ ] Is the AI decline summary useful enough to keep, or is a plain count enough?
- [ ] Which customer segment should pilot first: aged care or hospitality?
