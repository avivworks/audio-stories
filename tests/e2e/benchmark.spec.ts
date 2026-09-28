import { expect, test } from "@playwright/test";
import { admin, makeOperator, signInNewParent } from "./support/local";

test.skip(({ browserName }) => browserName !== "chromium", "Operator tool; one browser is enough");

test("a benchmark session shows numbered clips without provider or voice names", async ({ page }) => {
  for (const [voice, provider] of [
    ["e2e-voice-el", "elevenlabs"],
    ["e2e-voice-g", "google"],
  ] as const) {
    const path = `he/e2e/${voice}.mp3`;
    await admin.storage.from("benchmark-audio").upload(path, new Blob([new Uint8Array(208)]), {
      contentType: "audio/mpeg",
      upsert: true,
    });
    await admin
      .from("benchmark_clips")
      .upsert(
        { language: "he", passage_id: "e2e", provider, voice, storage_path: path, duration_ms: 26 },
        { onConflict: "passage_id,provider,voice,model" },
      );
  }
  const email = await signInNewParent(page);
  await makeOperator(email);
  await page.goto("/operator/benchmark");
  await page.getByRole("button", { name: "Start a listening session" }).click();
  await expect(page.getByText("Clip 1", { exact: true })).toBeVisible();
  const body = await page.locator("main").innerText();
  expect(body).not.toMatch(/elevenlabs|google|e2e-voice/i);

  await page.locator("li").first().getByLabel("Natural (1–5)").selectOption("4");
  await page.locator("li").first().getByLabel("Pronunciation (1–5)").selectOption("3");
  await page.locator("li").first().getByLabel("Did the child follow it?").selectOption("yes");
  await page.locator("li").first().getByLabel("Pleasant to hear again (1–5)").selectOption("5");
  await page.locator("li").first().getByLabel("Names and dialogue (1–5)").selectOption("2");
  await page.locator("li").first().getByRole("button", { name: "Save rating" }).click();
  await expect(page.locator("li").first().getByText("Rated")).toBeVisible();
});
