import { expect, test } from "@playwright/test";
import { admin, latestAuthLink, newEmail } from "./support/local";

test("an invited parent accepts the invite, consents and adds a child", async ({ page }) => {
  const email = newEmail();
  const { error } = await admin.auth.admin.inviteUserByEmail(email);
  expect(error).toBeNull();

  await page.goto(await latestAuthLink(email));
  await expect(page).toHaveURL(/\/consent$/);
  await expect(page.getByText("Anthropic (writes and safety-checks stories)")).toBeVisible();
  await page.getByRole("button", { name: "I agree" }).click();

  await expect(page).toHaveURL(/\/parent$/);
  await page.getByLabel("Nickname").fill("Noa");
  await page.getByLabel("Age").selectOption("5");
  await page.getByRole("button", { name: "Add child" }).click();
  await expect(page.getByRole("link", { name: /Noa/ })).toBeVisible();
});

test("a signed-out visitor is sent to sign-in", async ({ page }) => {
  await page.goto("/parent");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("an invited parent who has not consented is sent to consent from parent pages", async ({ page }) => {
  const email = newEmail();
  await admin.auth.admin.inviteUserByEmail(email);
  const link = (await latestAuthLink(email)).replace("next=/consent", "next=/parent");
  await page.goto(link);
  await expect(page).toHaveURL(/\/consent$/);
});

test("a sign-in link request for an uninvited address does not send a link", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(newEmail());
  await page.getByRole("button", { name: "Send sign-in link" }).click();
  await expect(page.getByText("The pilot is invitation-only.")).toBeVisible();
});

test("a broken sign-in link lands on sign-in with an explanation", async ({ page }) => {
  await page.goto("/auth/confirm?token_hash=bogus&type=email");
  await expect(page).toHaveURL(/\/sign-in\?error=link$/);
  await expect(page.getByText("That sign-in link didn't work")).toBeVisible();
});
