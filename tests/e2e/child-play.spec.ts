import { expect, test, type Page } from "@playwright/test";
import { addChildAndOpen, admin, signInNewParent } from "./support/local";

test.describe.configure({ timeout: 180_000 });
// Audio playback in headless WebKit is unreliable, so the player is exercised in Chromium.
test.skip(({ browserName }) => browserName !== "chromium", "Audio playback runs in Chromium");

async function publishStory(page: Page, shapeLabel: string) {
  await page.getByLabel(shapeLabel).check();
  await page.getByLabel("The world").fill("A forest by the sea");
  await page.getByLabel("Characters").fill("Noa");
  await page.getByRole("button", { name: "Write the story" }).click();
  await expect(page.getByText("Ready for your review")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText("This story is in your child's library.")).toBeVisible({ timeout: 90_000 });
  return page.url().split("/").pop()!;
}

test("a child plays a Shape 3 story with two picks and a choice (AE4)", async ({ page }) => {
  await signInNewParent(page);
  await addChildAndOpen(page);
  const storyId = await publishStory(page, "Two picks + choice");

  await page.getByRole("link", { name: "Back" }).click();
  await page.getByRole("link", { name: "Open child mode" }).click();
  await page.getByRole("button", { name: "Noa's story" }).click();

  await page.getByRole("button", { name: "forest" }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: "rabbit" }).click({ timeout: 30_000 });
  await page.getByRole("button", { name: "wait" }).click({ timeout: 60_000 });
  // The ending plays, then the child is back at the library.
  await expect(page.getByRole("button", { name: "Noa's story" })).toBeVisible({ timeout: 60_000 });

  const { data } = await admin
    .from("pilot_events")
    .select("event_type, properties")
    .eq("story_id", storyId)
    .in("event_type", ["play_started", "pick_made", "choice_made", "play_completed"])
    .order("id");
  expect(data?.map((e) => e.event_type)).toEqual([
    "play_started",
    "pick_made",
    "pick_made",
    "choice_made",
    "play_completed",
  ]);
  expect(data?.at(-1)?.properties).toMatchObject({ path: "A1B2C2", shape: "shape3", baseline: false });
});

test("a short tap on the lock does not leave child mode; hold plus the sum does (AE6)", async ({ page }) => {
  await signInNewParent(page);
  await addChildAndOpen(page);
  const childUrl = page.url();
  await page.getByRole("link", { name: "Open child mode" }).click();
  const lock = page.getByRole("button", { name: "Parents: hold to exit" });

  await lock.click();
  await expect(page.getByRole("dialog", { name: "Parent check" })).toHaveCount(0);

  const box = (await lock.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(2300);
  await page.mouse.up();
  const question = await page.getByText(/what is \d+ \+ \d+/).innerText();
  const [a, b] = question.match(/\d+/g)!.map(Number);
  await page.getByRole("textbox").fill(String(a! + b!));
  await page.getByRole("button", { name: "Exit child mode" }).click();
  await expect(page).toHaveURL(childUrl);
});
