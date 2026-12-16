// The unlisted link has to work on a phone: the phone view is the page, one clear way in, nothing off the side.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./axe";
import { board, demoBar, phoneOf } from "./helpers";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test("on a phone there's one thing to press, and the sick call plays to the end", async ({ page }) => {
  await page.goto("/");
  const noSideScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(await noSideScroll()).toBe(true);
  await expect(demoBar(page)).toBeHidden();
  await expect(board(page)).toBeHidden();
  await expect(page.getByTestId("board-note")).toBeVisible();
  await expect(page.getByText(/Priya, a care worker/)).toBeVisible();

  await page.getByRole("button", { name: "Play the 6 am sick call" }).tap();
  const story = page.getByRole("region", { name: "Sick call story" });
  await expect(story).toBeVisible();
  await story.getByRole("button", { name: "Pause" }).tap();
  // Once it plays, the intro shrinks to one line so the feed sits near the top.
  await expect(page.getByTestId("board-note")).toBeHidden();
  await expect(page.getByRole("region", { name: "About this demo" })).toContainText("Priya S.’s phone");
  const next = story.getByRole("button", { name: "Next" });
  const p = phoneOf(page, "Priya S.");
  const mei = p.getByRole("article", { name: "Thu 14 Jan, 7 am – 3 pm" });

  // Step 2: Mei's shift lands on Priya's phone marked New, and is scrolled clear of the bar.
  await next.tap();
  await expect(mei.getByTestId("offer-new")).toBeVisible();
  await expect
    .poll(async () => {
      const c = (await mei.boundingBox())!;
      const b = (await story.boundingBox())!;
      return c.y > 0 && c.y < b.y;
    })
    .toBe(true);
  const manager = story.getByTestId("manager-sees");
  await expect(manager.locator("[data-changed]")).toHaveText(/4 offered/);

  // Step 3: off Priya's phone, the manager's card shows what moved and by how much. Priya has seen it, so it's no longer New.
  await next.tap();
  await expect(manager).toContainText("4 offered");
  await expect(manager.locator("[data-changed]")).toHaveText(/3 seen/);
  await expect(mei.getByTestId("offer-new")).toHaveCount(0);
  await next.tap();
  await expect(manager.locator("[data-changed]")).toHaveText(/1 said no/);
  for (let i = 0; i < 2; i++) await next.tap();
  await expect(story).toContainText("Step 6 of 8 · waiting for you");
  await expect(story).not.toContainText(/board/i);

  // Waiting: a hint instead of Pause and Next, and the Accept it means is scrolled clear of the bar.
  await expect(next).toHaveCount(0);
  await expect(story.getByTestId("story-hint")).toBeVisible();
  // Nothing moved on the manager's card at this step, so nothing is marked.
  await expect(manager.locator("[data-changed]")).toHaveCount(0);
  const accept = mei.getByRole("button", { name: "Accept" });
  await expect(accept).toHaveClass(/story-target/);
  await expect
    .poll(async () => {
      const a = (await accept.boundingBox())!;
      const b = (await story.boundingBox())!;
      return a.y > 0 && a.y + a.height <= b.y;
    })
    .toBe(true);

  // The story bar stays on screen while the feed scrolls under it.
  await page.mouse.wheel(0, 500);
  await expect(story).toBeInViewport();

  await accept.tap();
  await expect(p.getByText("Shift accepted")).toBeVisible();
  const toast = (await p.getByRole("status").filter({ hasText: "Shift accepted" }).boundingBox())!;
  const bar = (await story.boundingBox())!;
  expect(toast.y + toast.height).toBeLessThanOrEqual(bar.y);

  // It says what happened and waits for Next. No board on a phone: the manager widens Brunswick by themselves.
  await expect(story).toContainText("It's yours");
  await expect(manager).toContainText("Filled by Priya S.");
  // The shift doesn't just vanish from the feed: My shifts says it has a new one.
  await expect(p.getByTestId("mine-new")).toContainText("1 new");
  await story.getByRole("button", { name: "Next" }).tap();
  await expect(story).toContainText("Step 7 of 8");
  // The accept toast clears so it doesn't cover the next step.
  await expect(p.getByText("Shift accepted")).toBeHidden();
  await expect(manager).toContainText("Brunswick");
  await story.getByRole("button", { name: "Next" }).tap();
  await expect(story).toContainText("Step 8 of 8");
  await expect(story.getByRole("button", { name: "Play again" })).toBeVisible();
  await story.getByRole("button", { name: "Show Noor’s phone" }).tap();
  await expect(phoneOf(page, "Noor A.")).toBeVisible();
  expect(await noSideScroll()).toBe(true);
  await expectNoSeriousA11yIssues(page);
});

test("on a phone, More holds only the phone's controls, with plain labels", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "More" }).tap();
  const sheet = page.getByRole("dialog", { name: "Demo options" });
  await expect(sheet).toBeVisible();
  // Only what changes the phone: the clock controls live with the board on desktop.
  await expect(sheet.getByText("Skip ahead")).toHaveCount(0);
  await expect(sheet.getByRole("button", { name: "Someone else takes a shift first" })).toBeVisible();
  await sheet.getByLabel("Viewing as").selectOption({ label: "Sam T." });
  await sheet.getByRole("button", { name: "Done" }).tap();
  await expect(sheet).toBeHidden();
  await expect(page.getByText(/looking at Sam T..s phone/)).toBeVisible();
  await expectNoSeriousA11yIssues(page);
});

test("on a phone the feed scrolls with the page, and a sheet opens on screen and lets go", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Play the 6 am sick call" }).tap();
  await page.getByRole("region", { name: "Sick call story" }).getByRole("button", { name: "Pause" }).tap();
  await page.getByRole("region", { name: "Sick call story" }).getByRole("button", { name: "Next" }).tap();
  const p = phoneOf(page, "Priya S.");

  // No inner scroll box: the page itself is taller than the screen and scrolls.
  const scrollable = await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight);
  expect(scrollable).toBe(true);
  const panelScrolls = await page.locator("#phone-panel").evaluate((el) => el.scrollHeight > el.clientHeight + 1);
  expect(panelScrolls).toBe(false);

  // Scroll down, decline a shift: the sheet's buttons are on screen, not below the fold.
  await page.mouse.wheel(0, 400);
  const card = p.getByRole("article").filter({ has: page.getByRole("button", { name: "Decline" }) }).last();
  await card.getByRole("button", { name: "Decline" }).tap();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  // Poll past the 200 ms slide-up.
  await expect.poll(async () => { const b = (await sheet.boundingBox())!; return b.y + b.height; }).toBeLessThanOrEqual(844 + 1);
  await expect(sheet.getByRole("button", { name: /decline/i }).last()).toBeInViewport();

  // Close it: the page scrolls again.
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  const before = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).not.toBe(before === 0 ? -1 : 0);
  expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe("hidden");
});
