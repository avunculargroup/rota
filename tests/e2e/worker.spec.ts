import { expect, test, type Page } from "@playwright/test";

// At 6 am Thursday Priya has two offers from Wednesday: Fri 3 pm – 11 pm at Northcote
// and Sun 7 am – 3 pm (cleaning) at Coburg.
const phone = (page: Page) => page.getByRole("region", { name: "Priya S.'s phone" });


test.beforeEach(async ({ page }) => {
  await page.goto("/?phone=1");
});

test("Priya sees her offers, soonest first, each with one reason", async ({ page }) => {
  const p = phone(page);
  await expect(p.getByRole("heading", { name: "Fri 15 Jan" })).toBeVisible();
  await expect(p.getByRole("heading", { name: "Sun 17 Jan" })).toBeVisible();
  const fri = p.getByRole("article").first();
  await expect(fri).toContainText("3 pm – 11 pm");
  await expect(fri).toContainText("$312 for this shift");
  await expect(fri).toContainText("Northcote · Personal care · 12 min away");
  await expect(fri).toContainText("Your team");
  await expect(fri).toContainText("You're qualified for Personal care.");
});

test("Priya accepts, sees the undo toast, and can undo", async ({ page }) => {
  const p = phone(page);
  const fri = p.getByRole("article").filter({ hasText: "3 pm – 11 pm" });
  await fri.getByRole("button", { name: "Accept" }).click();
  const toast = p.getByRole("status").filter({ hasText: "Shift accepted" });
  await expect(toast).toBeVisible();
  await expect(fri).toHaveCount(0);

  await toast.getByRole("button", { name: /Undo/ }).click();
  await expect(p.getByRole("article").filter({ hasText: "3 pm – 11 pm" })).toBeVisible();
});

test("after 10 seconds the toast says the shift is in My shifts", async ({ page }) => {
  await page.clock.install();
  await page.reload();
  const p = phone(page);
  await p.getByRole("article").filter({ hasText: "3 pm – 11 pm" }).getByRole("button", { name: "Accept" }).click();
  await page.clock.runFor(1_000); // the pending step
  await expect(p.getByText("Shift accepted")).toBeVisible();
  await page.clock.runFor(10_500);
  await expect(p.getByText("Added to My shifts")).toBeVisible();
  await p.getByRole("tab", { name: "My shifts" }).click();
  await expect(p.getByRole("article").filter({ hasText: "3 pm – 11 pm" })).toBeVisible();
});

test("Priya opens the details, then accepts from the sheet", async ({ page }) => {
  const p = phone(page);
  await p.getByRole("button", { name: /3 pm – 11 pm.*details/ }).click();
  const sheet = page.getByRole("dialog", { name: /3 pm – 11 pm/ });
  await expect(sheet).toContainText("Why you're seeing this");
  await expect(sheet).toContainText("Northcote · about 12 min by car");
  await sheet.getByRole("button", { name: "Accept" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(p.getByText("Shift accepted")).toBeVisible();
});

test("Priya declines with a reason", async ({ page }) => {
  const p = phone(page);
  await p.getByRole("article").filter({ hasText: "7 am – 3 pm" }).getByRole("button", { name: "Decline" }).click();
  const sheet = page.getByRole("dialog", { name: "Not this one?" });
  await sheet.getByRole("radio", { name: "Too far" }).click();
  await sheet.getByRole("button", { name: "Decline shift" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(p.getByRole("article").filter({ hasText: "7 am – 3 pm" })).toHaveCount(0);
});

test("Already busy offers to mark the time unavailable", async ({ page }) => {
  const p = phone(page);
  await p.getByRole("article").filter({ hasText: "7 am – 3 pm" }).getByRole("button", { name: "Decline" }).click();
  const sheet = page.getByRole("dialog", { name: "Not this one?" });
  await expect(sheet.getByText(/as unavailable\?/)).toHaveCount(0);
  await sheet.getByRole("radio", { name: "Already busy" }).click();
  await expect(sheet.getByText("Mark Sunday 7 am – 3 pm as unavailable? You won't get offers for that time.")).toBeVisible();
  await sheet.getByRole("button", { name: "Decline shift" }).click();
  await expect(p.getByRole("article").filter({ hasText: "7 am – 3 pm" })).toHaveCount(0);
});

test("Keep it in my list closes the sheet without declining", async ({ page }) => {
  const p = phone(page);
  await p.getByRole("article").filter({ hasText: "7 am – 3 pm" }).getByRole("button", { name: "Decline" }).click();
  await page.getByRole("button", { name: "Keep it in my list" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(p.getByRole("article").filter({ hasText: "7 am – 3 pm" })).toBeVisible();
});

test("tap targets on the phone are at least 44 px", async ({ page }) => {
  const targets = phone(page).locator("button, [role=tab], a");
  for (const box of await targets.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()))) {
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }
});
