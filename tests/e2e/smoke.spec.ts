import { expect, test } from "@playwright/test";

test("the demo page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Rota", level: 1 })).toBeVisible();
  await expect(page.getByText("Sample data", { exact: true }).filter({ visible: true })).toBeVisible();
});
