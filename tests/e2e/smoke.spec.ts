import { expect, test } from "@playwright/test";

test("the demo page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Open shifts" })).toBeVisible();
  await expect(page.getByText("Sample data")).toBeVisible();
});
