// The unlisted link has to work on a phone: one pane at a time, nothing off the side.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./axe";
import { board, demoBar, phoneOf } from "./helpers";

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

  await expect(board(page)).toBeVisible();
  await page.getByRole("tab", { name: "Phone" }).click();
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
