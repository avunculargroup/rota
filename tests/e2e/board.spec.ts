import { expect, test, type Page } from "@playwright/test";

const board = (page: Page) => page.getByRole("region", { name: "Manager's board" });
const column = (page: Page, name: RegExp) => board(page).getByRole("region", { name });
const phone = (page: Page) => page.getByRole("region", { name: "Priya S.'s phone" });

test.beforeEach(async ({ page }) => {
  await page.goto("/?phone=1");
});

test("the board starts with every opened shift in its column", async ({ page }) => {
  // One clock, in the top bar, not repeated on the board.
  await expect(page.getByTestId("demo-clock")).toHaveText("Thu 14 Jan, 6 am");
  await expect(board(page).getByText("Thu 14 Jan, 6 am")).toHaveCount(0);
  await expect(column(page, /At risk · 1/)).toBeVisible();
  await expect(column(page, /Open · 8/)).toBeVisible();
  await expect(column(page, /Offered · 2/)).toBeVisible();
  await expect(column(page, /Filled · 1/)).toBeVisible();
  await expect(board(page).getByText("Closed today: 1 expired")).toBeVisible();

  const risk = column(page, /At risk/).getByRole("article");
  await expect(risk).toContainText("Tonight, 3 pm – 11 pm");
  await expect(risk).toContainText("Brunswick · Kitchen hand · starts in 9 h");
  await expect(risk).toContainText("4 offered · 4 seen · 3 declined");
  await expect(risk).toContainText("3 said too far");
  await expect(risk.getByRole("button", { name: "Offer to marketplace" })).toBeVisible();
  await expect(column(page, /Filled/).getByRole("article")).toContainText("Filled by Sam T. in 12 min");
});

test("the board updates live when Priya accepts", async ({ page }) => {
  await phone(page).getByRole("article").filter({ hasText: "3 pm – 11 pm" }).getByRole("button", { name: "Accept" }).click();
  await expect(column(page, /Filled · 2/)).toBeVisible();
  await expect(column(page, /Offered · 1/)).toBeVisible();
  const card = column(page, /Filled/).getByRole("article").filter({ hasText: "Fri, 3 pm – 11 pm" });
  await expect(card).toContainText("Filled by Priya S. in 20 h");
  await expect(card).toContainText("Just now");
  await expect(page.getByRole("status").filter({ hasText: "moved to Filled" })).toHaveText(
    "Fri 3 pm – 11 pm at Northcote moved to Filled",
  );
});

test("the board shows Priya's decline, grouped by reason", async ({ page }) => {
  await phone(page).getByRole("article").filter({ hasText: "7 am – 3 pm" }).getByRole("button", { name: "Decline" }).click();
  await page.getByRole("radio", { name: "Too far" }).click();
  await page.getByRole("button", { name: "Decline shift" }).click();
  const sun = column(page, /Offered/).getByRole("article").filter({ hasText: "Sun, 7 am – 3 pm" });
  await expect(sun).toContainText("6 offered · 4 seen · 2 declined");
  await expect(sun).toContainText("1 said too far · 1 already busy");
});

test("opening an offer on the phone counts as seen", async ({ page }) => {
  await phone(page).getByRole("button", { name: /3 pm – 11 pm.*details/ }).click();
  await page.keyboard.press("Escape");
  await expect(column(page, /Offered/).getByRole("article").filter({ hasText: "Fri, 3 pm – 11 pm" })).toContainText("6 offered · 4 seen");
});

test("why weren't others offered lists each worker with a reason", async ({ page }) => {
  const risk = column(page, /At risk/).getByRole("article");
  const toggle = risk.getByRole("button", { name: "Why weren't others offered?" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const list = risk.getByRole("list", { name: "Not offered" });
  await expect(list.getByRole("listitem").filter({ hasText: "Tom B." })).toContainText("Not qualified for Kitchen hand");
  await expect(list.getByRole("listitem").filter({ hasText: "Sam T." })).toContainText("Less than 10 h break before Friday shift");
  await expect(list.getByRole("listitem").filter({ hasText: "Hamish" })).toHaveCount(0);
});

test("offering to the marketplace moves the shift from At risk to Offered", async ({ page }) => {
  await column(page, /At risk/).getByRole("button", { name: "Offer to marketplace" }).click();
  await expect(column(page, /At risk · 0/)).toBeVisible();
  const card = column(page, /Offered · 3/).getByRole("article").filter({ hasText: "Tonight, 3 pm – 11 pm" });
  await expect(card).toContainText("5 offered · 4 seen · 3 declined");
  await expect(card).toContainText("Offered on the marketplace");
});

test("the site filter narrows the board", async ({ page }) => {
  await board(page).getByRole("radio", { name: "Brunswick" }).click();
  await expect(column(page, /At risk · 1/)).toBeVisible();
  await expect(column(page, /Open · 2/)).toBeVisible();
  await expect(column(page, /Offered · 0/)).toBeVisible();
  await expect(column(page, /Filled · 0/)).toBeVisible();
});

test("board controls are at least 44 px", async ({ page }) => {
  for (const box of await board(page).locator("button").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()))) {
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});
