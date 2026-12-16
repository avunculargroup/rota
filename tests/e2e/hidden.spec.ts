// FR-1, FR-11, FR-14: Jordan is unavailable on Thursday, so he isn't offered the sick call.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./axe";
import { column, openSickCall, phoneOf } from "./helpers";

test("the Thursday shift is hidden from Jordan, explained to him and to the manager", async ({ page }) => {
  await page.goto("/?phone=1");
  await openSickCall(page);
  // Jordan isn't in the picker (he's there to be ruled out), so switch to him directly.
  await page.evaluate(() => window.__rota!.getState().setViewer("w-jordan"));
  const p = phoneOf(page, "Jordan K.");

  await expect(p.getByRole("article", { name: "Thu 14 Jan, 7 am – 3 pm" })).toHaveCount(0);
  await p.getByRole("button", { name: /Not shown to you/ }).click();
  const hidden = p.getByRole("list", { name: "Not shown to you" }).getByRole("listitem");
  await expect(hidden.filter({ hasText: "Thu 14 Jan · 7 am – 3 pm" })).toContainText("You marked Thursday as unavailable.");

  const card = column(page, /At risk/).getByRole("article", { name: "Today, 7 am – 3 pm, Northcote" });
  await card.getByRole("button", { name: "Why weren't others offered?" }).click();
  await expect(card.getByRole("list", { name: "Not offered" }).getByRole("listitem").filter({ hasText: "Jordan K." })).toContainText(
    "Unavailable Thursday",
  );
  await expectNoSeriousA11yIssues(page);
});
