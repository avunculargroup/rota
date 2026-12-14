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
- [ ] **Controls** opens the demo controls. **Step** twice shows "Step 2 of 8".
- [ ] The **Phone** tab shows Priya's phone in full, and Accept shows the undo toast.
- [ ] **Board** shows the columns. **Offer to marketplace** works with a tap.
- [ ] **Reset** puts everything back.

## Manual accessibility pass

axe runs in every e2e spec and fails on serious or critical issues. Keyboard-only use is covered by `keyboard.spec.ts`. These checks still need a person:

- [ ] **VoiceOver on the phone pane** (iPhone or macOS Safari). An offer card reads its time, pay, site and reason in order. The new-offers banner is announced once. "Shift accepted. You can undo for 10 seconds." is announced once, and the countdown isn't read out every second. Every sheet is announced as a dialog with its title.
- [ ] **Keyboard only on the board**. Tab reaches the site filter, then each card's buttons. The focus ring is always visible. Escape closes a sheet and focus goes back to the button that opened it.
- [ ] **200% zoom**. Nothing overlaps, and the panes stack.

As the PRD says, this is designed for these users but not tested with them. Say so in the walkthrough.

## Record the walkthrough (about 3 minutes)

Use a 1440 × 900 browser window with both panes visible. Press **Reset** first. Press **Step** to move at your own pace, or **Play sick call** to run it hands-free. Play holds at the two waits either way.

| Step | Clock | On screen | Say |
| --- | --- | --- | --- |
| Start | 6:00 am | Board: one shift at risk, Friday filled by Sam in 12 min | "It's 6 am at three aged-care homes. Sample data, invented names." |
| 1 | 6:02 | Thursday 7 am at Northcote opens | "Mei has called in sick. The manager opens her shift." |
| 2 | 6:03 | Priya's phone shows a banner for her new shifts, with the Thursday one on top | "The rules pick who can take it. Only four people get the offer, and each one sees why it fits them." |
| 3 | 6:05 | Card: 4 offered · 3 seen | "The manager can see it's been seen without chasing anyone." |
| 4–5 | 6:09–6:11 | 1 too far, 1 already busy. Open "Why weren't others offered?" | "Declines are one tap, and the reasons add up. The manager can see why others weren't asked: Jordan is unavailable Thursday." |
| 6 | 6:14, waits | Tap **Accept** on Priya's phone. Show the undo toast, then Filled by Priya S. in 11 min | "Eleven minutes from offer to cover, with no phone tree." |
| 7 | 6:20, waits | Brunswick tonight: 3 said too far. Click **Offer to marketplace** | "When the team can't cover it, the manager widens it in one click." |
| 8 | 6:20 | Switch the phone to Noor A. (marketplace) | "Noor, a marketplace worker with the right certificate, now has the offer." |
| Race | any | Reset, Step ×2, then **Someone else accepts** | "If two people tap at once, the slower one sees 'Just filled' and similar shifts, not an error." |

Close by saying it's a prototype on sample data, with deterministic rules and no AI, and that it hasn't been tested with users yet.
