// The unlisted link has to work on a phone: the phone view is the page, nothing off the side.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./axe";
import { board, demoBar, openSickCall, phoneOf } from "./helpers";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test("on a phone the demo fits the screen and the controls fold away", async ({ page }) => {
  await page.goto("/");
  const noSideScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(await noSideScroll()).toBe(true);

  const step = demoBar(page).getByRole("button", { name: "Step" });
  await expect(step).toBeHidden();
  const toggle = demoBar(page).getByRole("button", { name: "Controls" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await step.click();
  await step.click();
  await expect(page.getByTestId("demo-caption")).toContainText("Step 2 of 8");

  await expect(board(page)).toBeHidden();
  await expect(page.getByTestId("board-note")).toBeVisible();
  const p = phoneOf(page, "Priya S.");
  await expect(p).toBeVisible();
  const box = (await p.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(await noSideScroll()).toBe(true);
  await p.getByRole("article", { name: "Thu 14 Jan, 7 am – 3 pm" }).getByRole("button", { name: "Accept" }).tap();
  await expect(p.getByText("Shift accepted")).toBeVisible();
  await expectNoSeriousA11yIssues(page);
});

test("on a phone the feed scrolls with the page, and a sheet opens on screen and lets go", async ({ page }) => {
  await page.goto("/");
  const toggle = demoBar(page).getByRole("button", { name: "Controls" });
  await toggle.click();
  await openSickCall(page);
  await toggle.click();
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
