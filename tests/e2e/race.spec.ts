// FR-5: someone else takes the shift while Priya is looking at it.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./axe";
import { column, openSickCall, phoneControls, phoneOf } from "./helpers";

test("Priya's card reads Just filled and Accept is disabled", async ({ page }) => {
  await page.goto("/?phone=1");
  await openSickCall(page);
  const card = phoneOf(page, "Priya S.").getByRole("article", { name: "Thu 14 Jan, 7 am – 3 pm" });
  await expect(card.getByRole("button", { name: "Accept" })).toBeEnabled();

  await phoneControls(page).getByRole("button", { name: "Someone else takes a shift first" }).click();
  await expect(card).toContainText("Just filled");
  await expect(card.getByRole("button", { name: "Accept" })).toBeDisabled();
  await expect(phoneOf(page, "Priya S.")).toContainText("Similar shifts you can take");
  await expect(column(page, /Filled/).getByRole("article", { name: "Today, 7 am – 3 pm, Northcote" })).toBeVisible();
  await expectNoSeriousA11yIssues(page);
});
