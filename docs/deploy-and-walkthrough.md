# Deploy and walkthrough

How to deploy the demo, check it, and record the walkthrough. This is T10's hand-off: the parts that need a person.

## Deploy to Vercel

There's no backend and no environment variables, so the default Next.js settings work.

1. In Vercel, choose **Add New → Project** and import `avunculargroup/rota`.
2. Leave the framework as Next.js and the build command as `npm run build`. Add no environment variables. The AI summary (T11) is deferred, so `NEXT_PUBLIC_AI_SUMMARY` stays unset.
3. Deploy. The demo is live at https://rota.chrispollard.com.au and is linked publicly from the Rota case study on chrispollard.com.au/rota. The page still sets `robots: noindex`, so search engines won't list it.
4. Optional: turn on **Deployment Protection** if only the team should open it.

## Check it on a phone

Open the link on a real phone and run through this list. The `mobile.spec.ts` test covers the layout at 390 × 844, but not a real device.

- [ ] The page loads with no sideways scrolling.
- [ ] **Play the 6 am sick call** starts the story bar, and the intro above the phone shrinks to one line. Each step stays long enough to read, with a thin bar filling while it waits. **Next** moves on straight away, **Back** goes back a step and **Pause** stops it moving by itself.
- [ ] Under each caption, a small card shows what the manager sees on the story's shift. It flashes when it changes, and the number that moved at that step is tinted with a "+1" or "+3" beside it, so steps that happen off Priya's phone still show a change.
- [ ] At step 2, Mei's shift lands on Priya's phone with a "New" label and a ring, scrolled into view above the bar. The label goes at step 3, once Priya has seen it.
- [ ] After Accept at step 6, the **My shifts** tab says "1 new", and the "Shift accepted" toast clears when you press **Next**.
- [ ] Before step 6, Accept and Decline on Mei's shift are greyed out with a line saying you'll take it at step 6.
- [ ] At step 6 the bar shows a hint instead of the controls, and the highlighted **Accept** sits above the bar. Tapping it shows "It's yours" and waits for **Next**.
- [ ] At the end, a short summary appears, **Show Noor's phone** switches to Noor and **Play again** restarts.
- [ ] **More** › **Start over** puts everything back.

## Manual accessibility pass

axe runs in every e2e spec and fails on serious or critical issues. Keyboard-only use is covered by `keyboard.spec.ts`. These checks still need a person:

- [ ] **VoiceOver on the phone pane** (iPhone or macOS Safari). An offer card reads its time, pay, site and reason in order. The new-offers banner is announced once. "Shift accepted. You can undo for 10 seconds." is announced once, and the countdown isn't read out every second. Every sheet is announced as a dialog with its title.
- [ ] **Keyboard only on the board**. Tab reaches the site filter, then each card's buttons. The focus ring is always visible. Escape closes a sheet and focus goes back to the button that opened it.
- [ ] **200% zoom**. Nothing overlaps, and the panes stack.

As the PRD says, this is designed for these users but not tested with them. Say so in the walkthrough.

## Record the walkthrough (about 3 minutes)

Use a 1440 × 900 browser window. Press **Start over** if the story has run. Press **Play the 6 am sick call**. Each step stays on screen long enough to read before the story moves on by itself; press **Next** to move on sooner, **Back** to go back a step, or **Pause** to talk over a step. The board marks the shift the story is about with "In the story", and a card flashes when its numbers change. The phone opens at step 2, when the offer reaches Priya. At the two waits the controls give way to a hint and the button to press is highlighted; once you press it the caption says what happened and the story waits for **Next**. **Skip ahead** steps aside and **Someone else takes a shift first** is off while the story plays.

| Step | Clock | On screen | Say |
| --- | --- | --- | --- |
| Start | 6:00 am | Board: one shift at risk, Friday filled by Sam in 12 min | "It's 6 am at three aged-care homes. Sample data, invented names." |
| 1 | 6:02 | Thursday 7 am at Northcote opens | "Mei has called in sick. The manager opens her shift." |
| 2 | 6:03 | Priya's phone shows a banner for her new shifts, with the Thursday one on top | "The rules pick who can take it. Only four people get the offer, and each one sees why it fits them." |
| 3 | 6:05 | Card: 4 offered · 3 seen | "The manager can see it's been seen without chasing anyone." |
| 4–5 | 6:09–6:11 | 1 too far, 1 already busy. Open "Why weren't others offered?" | "Declines are one tap, and the reasons add up. The manager can see why others weren't asked: Jordan is unavailable Thursday." |
| 6 | 6:14, waits | Tap **Accept** on Priya's phone. Show the undo toast, then Filled by Priya S. in 11 min | "Eleven minutes from offer to cover, with no phone tree." |
| 7 | 6:20, waits | Brunswick tonight: 3 said too far. Click **Offer to marketplace** | "When the team can't cover it, the manager widens it in one click." |
| 8 | 6:20 | Press **Show Noor's phone** (marketplace) | "Noor, a marketplace worker with the right certificate, now has the offer." |
| Race | any | **Start over**, open a shift, then **Someone else takes a shift first** above the phone | "If two people tap at once, the slower one sees 'Just filled' and similar shifts, not an error." |

Close by saying it's a prototype on sample data, with deterministic rules and no AI, and that it hasn't been tested with users yet.
