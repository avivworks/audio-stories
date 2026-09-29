import { writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { addChildAndOpen, signInNewParent } from "./support/local";

test.describe.configure({ timeout: 180_000 });
test.skip(
  ({ browserName }) => browserName !== "chromium",
  "Server-side failure paths; one browser is enough",
);

async function createStory(page: Page, world: string) {
  await signInNewParent(page);
  await addChildAndOpen(page);
  await page.getByLabel("One choice").check();
  await page.getByLabel("The world").fill(world);
  await page.getByLabel("Characters").fill("Noa");
  await page.getByRole("button", { name: "Write the story" }).click();
}

test("a malformed model response ends in a retryable failure, never a partial draft", async ({ page }) => {
  await createStory(page, "A village [malformed]");
  await expect(page.getByText("We couldn't write this story.")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText("The story did not match the requested structure")).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("a narration failure keeps the story hidden until the parent uploads a recording (AE2)", async ({
  page,
}, testInfo) => {
  await createStory(page, "A village [tts-fail]");
  await expect(page.getByText("Ready for your review")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText("Some parts couldn't be recorded")).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText("Fixture narration failure")).toBeVisible();

  // A short silent MP3 stands in for the parent's own recording.
  const frame = Buffer.alloc(208);
  frame.set([0xff, 0xfb, 0x50, 0xc4]);
  const file = testInfo.outputPath("opening.mp3");
  writeFileSync(file, Buffer.concat(Array.from({ length: 40 }, () => frame)));
  await page.getByLabel("Upload recording opening").setInputFiles(file);
  await page.getByRole("button", { name: "Upload recording", exact: true }).click();
  await expect(page.getByText("This story is in your child's library.")).toBeVisible({ timeout: 60_000 });
});

test("an upload that is not an MP3 is refused with a clear message", async ({ page }, testInfo) => {
  await createStory(page, "A village [tts-fail]");
  await expect(page.getByText("Ready for your review")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText("Some parts couldn't be recorded")).toBeVisible({ timeout: 90_000 });
  const file = testInfo.outputPath("notes.mp3");
  writeFileSync(file, "not audio");
  await page.getByLabel("Upload recording opening").setInputFiles(file);
  await page.getByRole("button", { name: "Upload recording", exact: true }).click();
  await expect(page.getByText("That doesn't look like an MP3 file.")).toBeVisible();
});

test("discarding a rewrite of a live story keeps it live and still removable", async ({ page }) => {
  await createStory(page, "A village");
  await expect(page.getByText("Ready for your review")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText("This story is in your child's library.")).toBeVisible({ timeout: 90_000 });

  await page.getByRole("button", { name: "Rewrite the whole story" }).click();
  await expect(page.getByText("Ready for your review")).toBeVisible({ timeout: 60_000 });
  // While the rewrite waits for review, the live version can already be removed.
  await expect(page.getByRole("button", { name: "Remove from library" })).toBeVisible();
  await page.getByRole("button", { name: "Discard" }).click();

  await expect(page.getByText("This story is in your child's library.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Rewrite the whole story" })).toBeVisible();
  await page.getByRole("button", { name: "Remove from library" }).click();
  await expect(page.getByText("This story was removed from your child's library.")).toBeVisible();
});
