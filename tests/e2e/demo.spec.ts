import { expect, test, type Page } from "@playwright/test";
import { boardControls, phoneControls } from "./helpers";

const bar = (page: Page) => page.getByRole("region", { name: "Demo controls" });
const board = (page: Page) => page.getByRole("region", { name: "Manager's board" });
const column = (page: Page, name: RegExp) => board(page).getByRole("region", { name });
const clock = (page: Page) => page.getByTestId("demo-clock");
const caption = (page: Page) => page.getByTestId("demo-caption");
const hint = (page: Page) => bar(page).getByTestId("story-hint");

/** Play starts the story at step 1; with the page clock installed, Pause holds it there. */
async function startPaused(page: Page) {
  await page.clock.install();
  await page.goto("/?phone=1");
  await bar(page).getByRole("button", { name: "Play the 6 am sick call" }).click();
  await bar(page).getByRole("button", { name: "Pause" }).click();
}

async function nextTimes(page: Page, n: number) {
  for (let i = 0; i < n; i++) await bar(page).getByRole("button", { name: "Next" }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/?phone=1");
});

test("before the story: an intro with one filled button; the phone toggle is an outline button", async ({ page }) => {
  await page.goto("/");
  await expect(bar(page)).toContainText("You’re the manager");
  const play = bar(page).getByRole("button", { name: "Play the 6 am sick call" });
  await expect(play).toBeVisible();
  await expect(bar(page).getByRole("button", { name: "Next" })).toHaveCount(0);
  const toggle = boardControls(page).getByRole("button", { name: "See the worker’s phone" });
  const bg = (l: typeof play) => l.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await bg(toggle)).not.toBe(await bg(play));
  expect(await bg(toggle)).toBe("rgb(255, 255, 255)");
});

test("the sick-call scenario runs end to end, waiting for the presenter with a hint", async ({ page }) => {
  await startPaused(page);
  await nextTimes(page, 5);
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6:14 am");
  await expect(caption(page)).toContainText("Step 6 of 8 · waiting for you");

  const sick = column(page, /At risk/).getByRole("article").filter({ hasText: "7 am – 3 pm" });
  await expect(sick).toContainText("4 offered · 4 seen · 2 declined");
  await expect(sick).toContainText("1 said too far · 1 already busy");

  // Waiting: no Pause or Next to press, just a hint and the highlighted Accept.
  await expect(hint(page)).toContainText("Tap Accept on Priya's phone");
  await expect(bar(page).getByRole("button", { name: "Next" })).toHaveCount(0);
  await expect(bar(page).getByRole("button", { name: "Pause" })).toHaveCount(0);
  const phone = page.getByRole("region", { name: "Priya S.'s phone" });
  const accept = phone.getByRole("article", { name: "Thu 14 Jan, 7 am – 3 pm" }).getByRole("button", { name: "Accept" });
  await expect(accept).toHaveClass(/story-target/);
  await expect(accept).toBeInViewport();

  // Before Priya's turn her Accept on Mei's shift was held back; now it's live, and Undo is off during the story.
  await accept.click();
  await page.clock.runFor(1_000); // "Accepting…"
  await expect(phone.getByRole("status").filter({ hasText: "Shift accepted" })).toContainText("Added to My shifts");
  await expect(phone.getByRole("button", { name: /Undo/ })).toHaveCount(0);
  const filled = column(page, /Filled/).getByRole("article", { name: "Today, 7 am – 3 pm, Northcote" });
  await expect(filled).toContainText("Filled by Priya S. in 11 min");
  await expect(filled).toContainText("Just now");
  await expect(filled).toBeInViewport(); // the phone is open, and the Filled column is still on screen
  // It says what happened and waits for Next, however long people look.
  await expect(caption(page)).toContainText("Priya has it");
  await page.clock.runFor(60_000);
  await expect(caption(page)).toContainText("Priya has it");
  await nextTimes(page, 1);
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6:20 am");
  await expect(caption(page)).toContainText("Step 7 of 8 · waiting for you");
  const widen = column(page, /At risk/).getByRole("button", { name: "Offer to marketplace" });
  await expect(widen).toHaveClass(/story-target/);
  await widen.click();
  await expect(caption(page)).toContainText("goes out to the marketplace");
  await nextTimes(page, 1);
  await expect(caption(page)).toContainText("Step 8 of 8");
  await expect(bar(page).getByTestId("story-summary")).toContainText("Nobody made a phone call");

  // The end: no greyed-out Resume. Show Noor's phone, Play again.
  await expect(bar(page).getByRole("button", { name: "Resume" })).toHaveCount(0);
  await expect(bar(page).getByRole("button", { name: "Play again" })).toBeEnabled();
  await bar(page).getByRole("button", { name: "Show Noor’s phone" }).click();
  const noor = page.getByRole("region", { name: "Noor A.'s phone" });
  await expect(noor.getByRole("article").filter({ hasText: "3 pm – 11 pm" })).toContainText("Brunswick");
  await expect(bar(page).getByRole("button", { name: "Show Noor’s phone" })).toHaveCount(0);
  await expect(caption(page)).toContainText("This is Noor's phone");

  // Zoe marked all of Thursday unavailable, so no one else can take Noor's shift.
  const race = phoneControls(page).getByRole("button", { name: "Someone else takes a shift first" });
  await expect(race).toBeDisabled();
  await expect(phoneControls(page)).toContainText("No one else can take Noor’s open offers right now.");

  await bar(page).getByRole("button", { name: "Play again" }).click();
  await expect(caption(page)).toContainText("Step 1 of 8");
  await expect(bar(page).getByRole("button", { name: "Pause" })).toBeVisible();
});

test("Play runs the script and holds at the first wait", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?phone=1");
  await bar(page).getByRole("button", { name: "Play the 6 am sick call" }).click();
  await expect(bar(page).getByRole("button", { name: "Pause" })).toBeVisible();
  // Each step holds long enough to read: step 2 hasn't come after 3 seconds.
  await page.clock.runFor(3_000);
  await expect(caption(page)).toContainText("Step 1 of 8");
  await page.clock.runFor(120_000);
  await expect(caption(page)).toContainText("Step 6 of 8 · waiting for you");
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6:14 am");
});

test("Skip ahead sits by the clock, and steps aside while the story plays", async ({ page }) => {
  const fifteen = bar(page).getByRole("button", { name: "15 min" });
  await fifteen.click();
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6:15 am");
  await bar(page).getByRole("button", { name: "1 hour" }).click();
  await expect(clock(page)).toHaveText("Thu 14 Jan, 7:15 am");
  await expect(bar(page)).toContainText("A shift still unfilled 12 hours before it starts goes to At risk.");

  await page.clock.install();
  await page.goto("/?phone=1");
  await bar(page).getByRole("button", { name: "Play the 6 am sick call" }).click();
  await expect(bar(page).getByRole("button", { name: "1 hour" })).toHaveCount(0);
  await expect(bar(page)).toContainText("The clock follows the story");
  await expect(phoneControls(page).getByRole("button", { name: "Someone else takes a shift first" })).toBeDisabled();

  await bar(page).getByRole("button", { name: "Start over" }).click();
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6 am");
  await expect(caption(page)).toHaveCount(0);
  await expect(bar(page).getByRole("button", { name: "1 hour" })).toBeEnabled();
  await expect(column(page, /Offered · 2/)).toBeVisible();
});

test("Someone else takes a shift first: Priya's first live offer goes to another worker", async ({ page }) => {
  const phone = page.getByRole("region", { name: "Priya S.'s phone" });
  const card = phone.getByRole("article").filter({ hasText: "3 pm – 11 pm" }).first();
  await expect(phoneControls(page)).toContainText("Another worker accepts your first open offer");
  await phoneControls(page).getByRole("button", { name: "Someone else takes a shift first" }).click();
  await expect(card.getByRole("button", { name: "Accept" })).toBeDisabled();
  await expect(card).toContainText("Just filled");
});

test("the new-shifts banner counts down as Priya takes them; Mei's shift waits for her turn", async ({ page }) => {
  await startPaused(page);
  await nextTimes(page, 1);
  const phone = page.getByRole("region", { name: "Priya S.'s phone" });
  await expect(phone.getByRole("status").filter({ hasText: "new shifts" })).toContainText("3 new shifts");
  const mei = phone.getByRole("article", { name: "Thu 14 Jan, 7 am – 3 pm" });
  await expect(mei.getByRole("button", { name: "Accept" })).toBeDisabled();
  await expect(mei).toContainText("step 6 of the story");
  await phone.getByRole("article", { name: "Fri 15 Jan, 3 pm – 11 pm" }).getByRole("button", { name: "Accept" }).click();
  await page.clock.runFor(1_000);
  await expect(phone.getByRole("status").filter({ hasText: "new shifts" })).toContainText("2 new shifts");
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
  test("starts hidden, opens on request, and the story brings it in when the offer reaches Priya", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    const phone = page.getByRole("region", { name: "Priya S.'s phone" });
    await expect(board(page)).toBeVisible();
    await expect(phone).toBeHidden();
    const toggle = boardControls(page).getByRole("button", { name: "See the worker’s phone" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(phone).toBeVisible();
    // With the phone open at 1440 px, all four columns still sit side by side.
    await page.setViewportSize({ width: 1440, height: 900 });
    const tops = await board(page).getByRole("heading", { level: 3 }).evaluateAll((hs) => hs.map((h) => h.getBoundingClientRect().top));
    expect(new Set(tops).size).toBe(1);
    await boardControls(page).getByRole("button", { name: "Hide the phone" }).click();
    await expect(phone).toBeHidden();

    await bar(page).getByRole("button", { name: "Play the 6 am sick call" }).click();
    await bar(page).getByRole("button", { name: "Pause" }).click();
    await expect(phone).toBeHidden();
    await nextTimes(page, 1);
    await expect(caption(page)).toContainText("Step 2 of 8");
    await expect(phone).toBeVisible();
  });
});

test("the board marks the story's shift and Back steps back through the story", async ({ page }) => {
  await startPaused(page);
  const sick = column(page, /At risk/).getByRole("article").filter({ hasText: "7 am – 3 pm" });
  await expect(sick.getByTestId("story-focus")).toHaveText("In the story");
  await nextTimes(page, 3);
  await expect(sick).toContainText("1 declined");
  await bar(page).getByRole("button", { name: "Back" }).click();
  await expect(caption(page)).toContainText("Step 3 of 8");
  await expect(sick).toContainText("no declines");
  await expect(clock(page)).toHaveText("Thu 14 Jan, 6:05 am");
});
