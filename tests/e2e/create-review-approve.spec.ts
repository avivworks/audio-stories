import { expect, test } from "@playwright/test";
import { addChildAndOpen, signInNewParent } from "./support/local";

test.describe.configure({ timeout: 120_000 });

test("a parent creates, reviews, edits and approves a story until it is in the child's library", async ({
  page,
}) => {
  await signInNewParent(page);
  await addChildAndOpen(page);

  await page.getByLabel("One choice").check();
  await page.getByLabel("The world").fill("A seaside village with a lighthouse");
  await page.getByLabel("Characters").fill("Noa and her grandmother");
  await page.getByRole("button", { name: "Write the story" }).click();

  await expect(page.getByText("Ready for your review")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("heading", { name: "Noa's story" })).toBeVisible();

  // Edit the opening in place.
  await page.getByRole("button", { name: "Edit" }).first().click();
  const editor = page.locator("textarea[name=text]");
  await editor.fill(`${await editor.inputValue()} The lighthouse blinked hello.`);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("The lighthouse blinked hello.").first()).toBeVisible();

  // Quick approve only records interest (AE7).
  await page.getByRole("button", { name: "Quick approve" }).click();
  await expect(page.getByText("please read and approve each story yourself")).toBeVisible();
  await expect(page.getByText("Ready for your review")).toBeVisible();

  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText("This story is in your child's library.")).toBeVisible({ timeout: 60_000 });
});

test("a failed generation shows its reason and can be retried", async ({ page }) => {
  await signInNewParent(page);
  await addChildAndOpen(page);
  await page.getByLabel("The world").fill("A broken world [fail]");
  await page.getByLabel("Characters").fill("Noa");
  await page.getByRole("button", { name: "Write the story" }).click();
  await expect(page.getByText("We couldn't write this story.")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText("Fixture generation failure")).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("an edit that breaks the story rules is refused with the reason", async ({ page }) => {
  await signInNewParent(page);
  await addChildAndOpen(page);
  await page.getByLabel("Two picks + choice").check();
  await page.getByLabel("The world").fill("A forest and a sea");
  await page.getByLabel("Characters").fill("Noa");
  await page.getByRole("button", { name: "Write the story" }).click();
  await expect(page.getByText("Ready for your review")).toBeVisible({ timeout: 60_000 });

  // The shared middle may not name an upfront pick (R8).
  const middle = page
    .locator("div", { has: page.getByText("Everyone hears") })
    .filter({ hasText: "The breeze" })
    .last();
  await middle.getByRole("button", { name: "Edit" }).click();
  await page.locator("textarea[name=text]").fill("Back from the forest, everyone rested.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("The edit breaks the story rules")).toBeVisible();
});
