# Rota

Open shifts, made clear for the people who work them.

Rota is an invented brand for a demo prototype: a phone screen where a frontline worker sees and accepts extra shifts, and a desktop board where a roster manager sees what's filled. It isn't a real product and doesn't copy any company's look. This system is small on purpose: one light theme, one typeface, a handful of components.

## Who it's for

- **Workers** on a phone, often one-handed, on a break, sometimes on a poor connection. Many speak English as a second language.
- **Roster managers** at a desk, scanning many shifts at once, usually in a hurry after an early sick call.

## Content fundamentals

- **Plain words, short sentences.** "You're free Thursday", not "You meet the availability criteria".
- **Say what decides the shift first.** When, then pay, then where and how far, then role.
- **One reason, not a list.** Every offer carries one sentence saying why it's there.
- **No internal jargon** in the worker view: never "eligible", "fulfilment" or "roster days forward".
- **Dates and money:** "Thu 14 Jan, 7 am – 3 pm" and "$312 for this shift". Use an en dash with spaces for time ranges, lower-case am and pm, no ":00".
- **Australian spelling** throughout.
- **First names only** when showing other workers ("Filled by Priya S.").

## Visual foundations

- **Calm, neutral ground** (`bg`, `surface`) so the few coloured things mean something.
- **One accent, for one job.** `accent` marks the primary action and the Offered status, nothing else. Don't use it for decoration, headings or links in body text.
- **Status is never colour alone.** Every status pairs its colour with an icon and a word: `status-open`, `status-offered`, `status-risk`, `status-filled`. Risk and filled differ in lightness as well as hue.
- **Borders, not shadows.** Cards use a 1px `line` border on `surface`. Only sheets and the undo toast lift, with `shadow-sheet`.
- **Big tap targets.** Anything tappable is at least `tap-min` (44px) in both directions. Primary actions sit in the bottom third of the phone screen.
- **Spacing** runs on an 8px rhythm: `space-2`, `space-4`, `space-6`, `space-8`, with `space-1` and `space-3` for tight spots.
- **Corners:** `radius-sm` for chips and badges, `radius-md` for cards, `radius-lg` for sheets, `radius-pill` for buttons.
- **Type:** Inter (or the system sans stack). At most three sizes on one phone screen. Tabular figures for times, pay and counts.
- **Motion:** short and functional only (a card moving to Filled, a badge changing). Respect reduced-motion settings.

## Iconography

No icon set ships with this system. Status icons are simple geometric marks drawn inline: an open ring for Open, an arrow for Offered, a triangle with a bar for At risk, a tick for Filled. They're 16px, stroke 2px, in the status colour, always beside the status word. No emoji, no illustrations.

## Accessibility

- Text meets 4.5:1 on its ground; control borders and focus rings meet 3:1.
- Visible `focus` ring (2px, offset 2px) on every interactive element.
- Layouts hold at 200% text size: cards stack and wrap rather than truncate.
- New offers and board changes are announced in a polite live region.

## Components

Button, Chip, StatusBadge, OfferCard, ShiftCard and UndoToast, styled by `components/bundle.css`. Previews are plain HTML using its classes; there's no JavaScript bundle.
