# Rota: open shifts demo

A small Next.js demo that shows a frontline worker's phone and a roster manager's board side by side, using invented aged-care sample data. It's a prototype for a product walkthrough, not a product.

## Read these first

- `docs/implementation-spec.md`: the build spec. Architecture, domain model, rules, store, UI, seed data, tests and the ticket plan (T1 to T10). This is the source of truth.
- `design/README.md` and `design/tokens.json`: the Rota design system. Use these values exactly.
- `design/mockups/*.png`: what each screen should look like. The matching `.html` files are static references with inline styles; don't copy their markup wholesale.
- `docs/prd.md`: the why. Read it for context, but build to the implementation spec.

## How we work

- One ticket at a time from the build plan in `docs/implementation-spec.md`. Say your plan in a few lines first, write the "Done when" tests, then the code. Stop when the ticket is done so I can review.
- Keep `src/domain` free of React imports.
- Run `npm run typecheck` and `npm test` before saying a ticket is done.
- Don't add libraries beyond the stack table in the spec without asking.

## Rules

- The eligibility rules are deterministic. No AI, no randomness.
- Times are ISO strings with offsets; format with `Intl` in `Australia/Melbourne`.
- All names, sites and pay come from the seed in the spec. Don't invent more.
- The AI decline summary (T11) is deferred. Don't build it.
- Status is never shown by colour alone: always an icon and a word.
- Tap targets are at least 44px. Text meets 4.5:1 contrast.

## Design tokens in code

Turn `design/tokens.json` into CSS custom properties in `src/styles/tokens.css` (one `--name` per token, `--font-sans` for the family). `design/components.css` shows how each component uses them.
