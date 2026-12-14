// FR-9, FR-10: the Brunswick shift starts within 12 h and the team has said no.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./axe";
import { column, phoneOf, viewAs } from "./helpers";

test("Offer to marketplace moves it from At risk to Offered, and Noor gets it", async ({ page }) => {
  await page.goto("/");
  const risk = column(page, /At risk/).getByRole("article", { name: "Tonight, 3 pm – 11 pm, Brunswick" });
  await expect(risk).toContainText("starts in 9 h");
  await expectNoSeriousA11yIssues(page);

  await risk.getByRole("button", { name: "Offer to marketplace" }).click();
  await expect(column(page, /At risk · 0/)).toBeVisible();
  const offered = column(page, /Offered/).getByRole("article", { name: "Tonight, 3 pm – 11 pm, Brunswick" });
  await expect(offered).toContainText("Offered on the marketplace");

  await viewAs(page, "Noor A. (marketplace)");
  await expect(phoneOf(page, "Noor A.").getByRole("article", { name: "Thu 14 Jan, 3 pm – 11 pm" })).toContainText("Brunswick");
  await expectNoSeriousA11yIssues(page);
});
