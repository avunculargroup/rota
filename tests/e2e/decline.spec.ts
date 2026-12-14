// FR-8: Zoe declines as already busy and marks the time unavailable.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./axe";
import { column, openSickCall, phoneOf, viewAs } from "./helpers";

test("Zoe's decline leaves her feed and shows on the board as already busy", async ({ page }) => {
  await page.goto("/?phone=1");
  await openSickCall(page);
  await viewAs(page, "Zoe F.");
  const p = phoneOf(page, "Zoe F.");
  const offer = p.getByRole("article", { name: "Thu 14 Jan, 7 am – 3 pm" });
  await offer.getByRole("button", { name: "Decline" }).click();

  const sheet = page.getByRole("dialog", { name: "Not this one?" });
  await sheet.getByRole("radio", { name: "Already busy" }).click();
  await expect(sheet.getByRole("radio", { name: "Mark unavailable" })).toBeChecked();
  await expectNoSeriousA11yIssues(page);
  await sheet.getByRole("button", { name: "Decline shift" }).click();

  await expect(offer).toHaveCount(0);
  const card = column(page, /At risk/).getByRole("article", { name: "Today, 7 am – 3 pm, Northcote" });
  await expect(card).toContainText("1 declined");
  await expect(card).toContainText("1 already busy");
  await expectNoSeriousA11yIssues(page);
});
