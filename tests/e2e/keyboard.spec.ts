// Keyboard only: the board and the phone can be driven without a mouse.
import { expect, test } from "@playwright/test";
import { column, phoneOf } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/?phone=1");
});

test("the board's filter, why-not and widen work from the keyboard", async ({ page }) => {
  const all = page.getByRole("radio", { name: "All sites" });
  await all.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Northcote" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Brunswick" })).toBeFocused(); // Radix moves focus on a timer
  await page.keyboard.press("Space");
  await expect(page.getByRole("radio", { name: "Brunswick" })).toHaveAttribute("aria-checked", "true");

  const risk = column(page, /At risk/).getByRole("article", { name: "Tonight, 3 pm – 11 pm, Brunswick" });
  const why = risk.getByRole("button", { name: "Why weren't others offered?" });
  await page.keyboard.press("Tab");
  await expect(why).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(why).toHaveAttribute("aria-expanded", "true");

  const widen = risk.getByRole("button", { name: "Offer to marketplace" });
  await widen.focus();
  await page.keyboard.press("Enter");
  await expect(column(page, /At risk · 0/)).toBeVisible();
});

test("the decline sheet keeps focus inside and gives it back on Escape", async ({ page }) => {
  const p = phoneOf(page, "Priya S.");
  const decline = p.getByRole("article").filter({ hasText: "7 am – 3 pm" }).getByRole("button", { name: "Decline" });
  await decline.focus();
  await page.keyboard.press("Enter");
  const sheet = page.getByRole("dialog", { name: "Not this one?" });
  await expect(sheet).toBeVisible();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    expect(await sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(decline).toBeFocused();
});
