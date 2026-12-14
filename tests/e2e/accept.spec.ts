// FR-4, FR-6: Priya accepts the Thursday offer.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./axe";
import { column, openSickCall, phoneOf } from "./helpers";

test("Priya accepts: undo for 10 s, then it's in My shifts and Filled on the board", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?phone=1");
  await openSickCall(page);
  const p = phoneOf(page, "Priya S.");
  await p.getByRole("article", { name: "Thu 14 Jan, 7 am – 3 pm" }).getByRole("button", { name: "Accept" }).click();

  await page.clock.runFor(1_000); // the brief "Accepting…" state
  const toast = p.getByRole("status").filter({ hasText: "Shift accepted" });
  await expect(toast).toBeVisible();
  await expect(toast.getByRole("button", { name: "Undo" })).toBeVisible();

  // The installed clock also runs in real time, so keep the checks inside the window quick.
  await page.clock.runFor(8_500);
  await expect(toast.getByRole("button", { name: "Undo" })).toBeVisible(); // still within 10 s
  await page.clock.runFor(2_000);
  await expect(p.getByText("Added to My shifts")).toBeVisible();

  await expect(column(page, /Filled/).getByRole("article", { name: "Today, 7 am – 3 pm, Northcote" })).toContainText(
    "Filled by Priya S.",
  );
  await p.getByRole("tab", { name: "My shifts" }).click();
  await expect(p.getByText("Thu 14 Jan").first()).toBeVisible();
  await expect(p).toContainText("7 am – 3 pm");
  await expectNoSeriousA11yIssues(page);
});
