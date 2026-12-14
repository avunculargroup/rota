import { expect, test, type Page } from "@playwright/test";
import type { DemoStoreApi } from "../../src/store/useDemoStore";

// T9 adds the demo bar; until then tests drive the store directly.
const act = (page: Page, fn: (store: DemoStoreApi) => void) =>
  page.evaluate(`(${fn.toString()})(window.__rota)`);
const phone = (page: Page) => page.getByRole("region", { name: /'s phone$/ });

test.beforeEach(async ({ page }) => {
  await page.goto("/?phone=1");
  await page.waitForFunction(() => Boolean(window.__rota));
});

test("Accept shows a pending state, then confirms", async ({ page }) => {
  const fri = phone(page).getByRole("article").filter({ hasText: "3 pm – 11 pm" });
  await fri.getByRole("button", { name: "Accept" }).click();
  await expect(fri.getByRole("button", { name: "Accepting…" })).toBeDisabled();
  await expect(phone(page).getByText("Shift accepted")).toBeVisible();
});

test("a new batch of offers shows one banner, urgent near the start", async ({ page }) => {
  await act(page, (s) => s.getState().openShift("sh-thu-am-ntc"));
  const banner = phone(page).getByRole("status").filter({ hasText: "new shifts you can take" });
  await expect(banner).toHaveText("3 new shifts you can take");
  await expect(banner).toHaveAttribute("data-urgent", "true");
  await phone(page).getByRole("button", { name: "Dismiss" }).click();
  await expect(banner).toHaveCount(0);
});

test("when someone else takes the shift, the card says Just filled and offers similar shifts", async ({ page }) => {
  await act(page, (s) => s.getState().openShift("sh-thu-am-ntc"));
  await act(page, (s) => s.getState().simulateOtherAccept("sh-thu-am-ntc"));
  const card = phone(page).getByRole("article").filter({ hasText: "Just filled" });
  await expect(card).toContainText("7 am – 3 pm");
  await expect(card).toContainText("Just filled by someone else. Sorry, you weren't quite in time.");
  await expect(card.getByRole("button", { name: "Accept" })).toBeDisabled();
  const similar = phone(page).getByRole("list", { name: "Similar shifts you can take" });
  await expect(similar.getByRole("button", { name: /Fri 15 Jan · 3 pm – 11 pm/ })).toBeVisible();
});

test("losing the race while Accept is pending shows Just filled, not a toast", async ({ page }) => {
  await act(page, (s) => s.getState().openShift("sh-thu-am-ntc"));
  const card = phone(page).getByRole("article").filter({ hasText: "7 am – 3 pm" }).first();
  await card.getByRole("button", { name: "Accept" }).click();
  await act(page, (s) => s.getState().simulateOtherAccept("sh-thu-am-ntc"));
  await expect(phone(page).getByText("Just filled by someone else", { exact: false })).toBeVisible();
  await expect(phone(page).getByText("Shift accepted")).toHaveCount(0);
});

test("a withdrawn shift says so and can't be accepted", async ({ page }) => {
  await act(page, (s) => s.getState().withdraw("sh-fri-pm-ntc"));
  const card = phone(page).getByRole("article").filter({ hasText: "withdrew" });
  await expect(card).toContainText("Your manager withdrew this shift.");
  await expect(card.getByRole("button", { name: "Accept" })).toBeDisabled();
});

test("an empty feed says so, and Not shown to you explains each hidden shift", async ({ page }) => {
  await act(page, (s) => s.getState().setViewer("w-tom"));
  const p = page.getByRole("region", { name: "Tom B.'s phone" });
  await expect(p.getByText("No extra shifts you can take right now")).toBeVisible();
  const toggle = p.getByRole("button", { name: /Not shown to you \(\d+\)/ });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  const list = p.getByRole("list", { name: "Not shown to you" });
  await expect(list.getByRole("listitem").filter({ hasText: "Fri 15 Jan · 7 am – 3 pm" })).toContainText(
    "This would take you over 38 hours this week.",
  );
  await expect(list.getByRole("listitem").filter({ hasText: "Thu 14 Jan · 3 pm – 11 pm" })).toContainText(
    "This role needs a food safety certificate.",
  );
  await expect(p.getByText("Think one of these is wrong? Let your manager know.")).toBeVisible();
});

test("Change availability shows the times a worker marked unavailable", async ({ page }) => {
  await act(page, (s) => {
    s.getState().openShift("sh-thu-am-ntc");
    s.getState().setViewer("w-jordan");
  });
  const p = page.getByRole("region", { name: "Jordan K.'s phone" });
  await p.getByRole("button", { name: /Not shown to you/ }).click();
  const item = p.getByRole("listitem").filter({ hasText: "Northcote · Personal care" }).first();
  await expect(item).toContainText("You marked Thursday as unavailable.");
  await item.getByRole("button", { name: "Change availability" }).click();
  const sheet = page.getByRole("dialog", { name: "Your availability" });
  await expect(sheet).toContainText("Thu 14 Jan, all day");
});

test("My shifts shows the new shift, and Can't make it? cancels and re-offers it", async ({ page }) => {
  await phone(page).getByRole("article").filter({ hasText: "3 pm – 11 pm" }).getByRole("button", { name: "Accept" }).click();
  await expect(phone(page).getByText("Shift accepted")).toBeVisible();
  await phone(page).getByRole("tab", { name: "My shifts" }).click();
  const mine = phone(page).getByRole("article").filter({ hasText: "3 pm – 11 pm" });
  await expect(mine).toContainText("Accepted just now");
  await mine.getByRole("button", { name: "Can't make it?" }).click();
  const sheet = page.getByRole("dialog", { name: "Can't make it?" });
  await sheet.getByRole("radio", { name: "I'm unwell" }).click();
  await sheet.getByRole("button", { name: "Cancel shift" }).click();
  await expect(phone(page).getByRole("article").filter({ hasText: "3 pm – 11 pm" })).toHaveCount(0);
  const board = page.getByRole("region", { name: "Manager's board" });
  await expect(board.getByRole("region", { name: /Offered/ }).getByRole("article").filter({ hasText: "Fri, 3 pm – 11 pm" })).toBeVisible();
});

test("rostered shifts in My shifts don't offer to cancel", async ({ page }) => {
  await phone(page).getByRole("tab", { name: "My shifts" }).click();
  const mon = phone(page).getByRole("article").filter({ hasText: "7 am – 3 pm" });
  await expect(mon).toBeVisible();
  await expect(mon.getByRole("button", { name: "Can't make it?" })).toHaveCount(0);
});

test("the undo toast belongs to whoever accepted", async ({ page }) => {
  await phone(page).getByRole("article").filter({ hasText: "3 pm – 11 pm" }).getByRole("button", { name: "Accept" }).click();
  await expect(phone(page).getByText("Shift accepted")).toBeVisible();
  await act(page, (s) => s.getState().setViewer("w-tom"));
  await expect(page.getByRole("region", { name: "Tom B.'s phone" }).getByText("Shift accepted")).toHaveCount(0);
});
