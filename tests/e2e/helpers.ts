import type { Page } from "@playwright/test";

export const board = (page: Page) => page.getByRole("region", { name: "Manager's board" });
export const column = (page: Page, name: RegExp) => board(page).getByRole("region", { name });
export const phoneOf = (page: Page, name: string) => page.getByRole("region", { name: `${name}'s phone` });
export const demoBar = (page: Page) => page.getByRole("region", { name: "Demo controls" });
export const boardControls = (page: Page) => page.getByRole("region", { name: "Board controls" });
export const phoneControls = (page: Page) => page.getByRole("region", { name: "Phone controls" });

/** The sick call opens and goes to the team: scenario steps 1 and 2 (6:02 and 6:03). */
export async function openSickCall(page: Page) {
  const step = demoBar(page).getByRole("button", { name: "Step" });
  await step.click();
  await step.click();
}

export async function viewAs(page: Page, label: string) {
  await phoneControls(page).getByLabel("View as").selectOption({ label });
}
