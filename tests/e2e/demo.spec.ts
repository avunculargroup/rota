import { expect, test, type Page } from "@playwright/test";
import { boardControls, phoneControls } from "./helpers";

const bar = (page: Page) => page.getByRole("region", { name: "Demo controls" });
const board = (page: Page) => page.getByRole("region", { name: "Manager's board" });
const column = (page: Page, name: RegExp) => board(page).getByRole("region", { name });
const clock = (page: Page) => page.getByTestId("demo-clock");
const caption = (page: Page) => page.getByTestId("demo-caption");

async function stepTimes(page: Page, n: number) {
  for (let i = 0; i < n; i++) await bar(page).getByRole("button", { name: "Step" }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/?phone=1");
});

test("the sick-call scenario runs end to end and waits for the presenter", async ({ page }) => {
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6 am");
  await stepTimes(page, 6);
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6:14 am");
  await expect(caption(page)).toContainText("Step 6 of 8 · waiting for you");

  const sick = column(page, /At risk/).getByRole("article").filter({ hasText: "7 am – 3 pm" });
  await expect(sick).toContainText("4 offered · 4 seen · 2 declined");
  await expect(sick).toContainText("1 said too far · 1 already busy");

  // Waiting: Step does nothing until Priya accepts.
  await stepTimes(page, 1);
  await expect(caption(page)).toContainText("Step 6 of 8 · waiting for you");

  const phone = page.getByRole("region", { name: "Priya S.'s phone" });
  await phone.getByRole("article", { name: "Thu 14 Jan, 7 am – 3 pm" }).getByRole("button", { name: "Accept" }).click();
  await expect(column(page, /Filled/).getByRole("article", { name: "Today, 7 am – 3 pm, Northcote" })).toContainText(
    "Filled by Priya S. in 11 min",
  );

  await stepTimes(page, 2);
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6:20 am");
  await expect(caption(page)).toContainText("Step 7 of 8 · waiting for you");
  await column(page, /At risk/).getByRole("button", { name: "Offer to marketplace" }).click();
  await stepTimes(page, 2);
  await expect(caption(page)).toContainText("Step 8 of 8");
  await expect(bar(page).getByRole("button", { name: "Step" })).toBeDisabled();

  await phoneControls(page).getByLabel("View as").selectOption({ label: "Noor A." });
  const noor = page.getByRole("region", { name: "Noor A.'s phone" });
  await expect(noor.getByRole("article").filter({ hasText: "3 pm – 11 pm" })).toContainText("Brunswick");
});

test("Play runs the script and holds at the first wait", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?phone=1");
  await bar(page).getByRole("button", { name: "Play sick call" }).click();
  await expect(bar(page).getByRole("button", { name: "Pause" })).toBeVisible();
  await page.clock.runFor(2_500 * 10);
  await expect(caption(page)).toContainText("Step 6 of 8 · waiting for you");
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6:14 am");
});

test("the clock buttons and Reset", async ({ page }) => {
  await boardControls(page).getByRole("button", { name: "15 min" }).click();
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6:15 am");
  await boardControls(page).getByRole("button", { name: "1 hour" }).click();
  await expect(clock(page)).toHaveText("Thu 14 Jan, 7:15 am");
  await stepTimes(page, 2);
  await bar(page).getByRole("button", { name: "Reset" }).click();
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6 am");
  await expect(caption(page)).toHaveCount(0);
  await expect(column(page, /Offered · 2/)).toBeVisible();
});

test("Someone else takes it: Priya's first live offer goes to another worker", async ({ page }) => {
  const phone = page.getByRole("region", { name: "Priya S.'s phone" });
  const card = phone.getByRole("article").filter({ hasText: "3 pm – 11 pm" }).first();
  await phoneControls(page).getByRole("button", { name: "Someone else takes it" }).click();
  await expect(card.getByRole("button", { name: "Accept" })).toBeDisabled();
  await expect(card).toContainText("Just filled");
});

test.describe("below 1024 px", () => {
  test.use({ viewport: { width: 800, height: 1000 } });

  test("the phone is the page and the board is swapped for a note", async ({ page }) => {
    await expect(page.getByRole("tablist", { name: "Pane" })).toHaveCount(0);
    await expect(board(page)).toBeHidden();
    await expect(page.getByTestId("board-note")).toContainText("desktop");
    await expect(page.getByRole("region", { name: "Priya S.'s phone" })).toBeVisible();
  });
});

test.describe("the phone on desktop", () => {
  test("starts hidden, opens on request, and the story brings it in for Priya's turn", async ({ page }) => {
    await page.goto("/");
    const phone = page.getByRole("region", { name: "Priya S.'s phone" });
    await expect(board(page)).toBeVisible();
    await expect(phone).toBeHidden();
    const toggle = boardControls(page).getByRole("button", { name: "See the worker’s phone" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(phone).toBeVisible();
    await boardControls(page).getByRole("button", { name: "Hide the phone" }).click();
    await expect(phone).toBeHidden();

    await stepTimes(page, 6);
    await expect(caption(page)).toContainText("Step 6 of 8 · waiting for you");
    await expect(phone).toBeVisible();
  });
});
