import type { Page } from "@playwright/test";

export const board = (page: Page) => page.getByRole("region", { name: "Manager's board" });
export const column = (page: Page, name: RegExp) => board(page).getByRole("region", { name });
export const phoneOf = (page: Page, name: string) => page.getByRole("region", { name: `${name}'s phone` });
export const demoBar = (page: Page) => page.getByRole("region", { name: "Demo controls" });
export const boardControls = (page: Page) => page.getByRole("region", { name: "Board controls" });
export const phoneControls = (page: Page) => page.getByRole("region", { name: "Phone controls" });

/**
 * The sick call opens and goes to the team, as the manager would do it by hand: what story
 * steps 1 and 2 do, without starting the story (which turns Skip ahead and the race off).
 */
export async function openSickCall(page: Page) {
  await page.waitForFunction(() => Boolean(window.__rota));
  await page.evaluate(() => window.__rota!.getState().openShift("sh-thu-am-ntc"));
}

export async function viewAs(page: Page, label: string) {
  await phoneControls(page).getByLabel("Viewing as").selectOption({ label });
}
