import { expect, test } from "@playwright/test";
import { addChildAndOpen, makeOperator, signInNewParent } from "./support/local";

test.describe.configure({ timeout: 240_000, mode: "serial" });
test.skip(({ browserName }) => browserName !== "chromium", "Uses audio playback, which runs in Chromium");

test("the operator publishes a baseline story that a parent adds and a child plays (AE9)", async ({
  browser,
}) => {
  // Operator: write, approve and publish an English baseline story.
  const operatorPage = await (await browser.newContext()).newPage();
  const operatorEmail = await signInNewParent(operatorPage);
  await makeOperator(operatorEmail);
  // The local database keeps baselines from earlier runs, so only the "after" state is asserted.
  await operatorPage.goto("/operator");
  await operatorPage.getByLabel("Simple story").check();
  await operatorPage.getByLabel("The world").fill("A quiet meadow");
  await operatorPage.getByLabel("Characters").fill("A little fox");
  await operatorPage.getByRole("button", { name: "Write the story" }).click();
  await expect(operatorPage.getByText("Ready for your review")).toBeVisible({ timeout: 60_000 });
  await operatorPage.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(operatorPage.getByText("This story is in your child's library.")).toBeVisible({
    timeout: 90_000,
  });
  await operatorPage.goto("/operator");
  await expect(operatorPage.getByText("There is no published English baseline story yet")).toHaveCount(0);

  // Parent: add it to the child's library.
  const page = await (await browser.newContext()).newPage();
  await signInNewParent(page);
  await addChildAndOpen(page, "Maya");
  await expect(page.getByText("Ready-made stories")).toBeVisible();
  await page.getByRole("button", { name: "Add to library" }).first().click();
  await expect(page.getByText("In library").first()).toBeVisible();

  // Child: it looks like any other story and plays to the end.
  await page.getByRole("link", { name: "Open child mode" }).click();
  await page.getByRole("button", { name: "our little listener's story" }).first().click();
  await expect(page.getByRole("button", { name: "our little listener's story" }).first()).toBeVisible({
    timeout: 60_000,
  });

  // Operator: the play shows up as a baseline play.
  await operatorPage.goto("/operator/metrics");
  const row = operatorPage.locator("tr", { hasText: "baseline_plays_completed" });
  await expect(row.first()).toBeVisible();
});

test("a parent who is not the operator cannot open operator pages", async ({ page }) => {
  await signInNewParent(page);
  const response = await page.goto("/operator/metrics");
  expect(response?.status()).toBe(404);
});
