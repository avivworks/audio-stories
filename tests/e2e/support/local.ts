import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

// Local Supabase and its mail catcher (Mailpit), for end-to-end tests.
const status = JSON.parse(execFileSync("supabase", ["status", "-o", "json"], { encoding: "utf8" })) as Record<
  string,
  string
>;

export const admin = createClient(status.API_URL!, status.SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

export const newEmail = () => `parent-${randomUUID()}@example.test`;

// Waits for the newest email to `to` and returns the first link in it that goes to /auth/confirm.
export async function latestAuthLink(to: string): Promise<string> {
  const mailpit = status.MAILPIT_URL ?? status.INBUCKET_URL;
  for (let attempt = 0; attempt < 30; attempt++) {
    const search = await fetch(`${mailpit}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
    const { messages } = (await search.json()) as { messages: { ID: string }[] };
    if (messages?.[0]) {
      const message = (await (await fetch(`${mailpit}/api/v1/message/${messages[0].ID}`)).json()) as {
        HTML: string;
      };
      const href = message.HTML.match(/href="([^"]*\/auth\/confirm[^"]*)"/)?.[1];
      if (href) return href.replaceAll("&amp;", "&");
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`No auth email arrived for ${to}`);
}

// Invites a new parent, signs them in through the emailed link and accepts consent.
export async function signInNewParent(page: import("@playwright/test").Page) {
  const email = newEmail();
  const { error } = await admin.auth.admin.inviteUserByEmail(email);
  if (error) throw error;
  await page.goto(await latestAuthLink(email));
  await page.getByRole("button", { name: "I agree" }).click();
  await page.waitForURL(/\/parent$/);
  return email;
}

// Adds a child on the parent home page and opens the child's page.
export async function addChildAndOpen(page: import("@playwright/test").Page, nickname = "Noa") {
  await page.getByLabel("Nickname").fill(nickname);
  await page.getByRole("button", { name: "Add child" }).click();
  await page.getByRole("link", { name: new RegExp(nickname) }).click();
  await page.waitForURL(/\/parent\/children\//);
}

// Marks an already-invited parent as the pilot operator.
export async function makeOperator(email: string) {
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = data.users.find((u) => u.email === email);
  if (!user) throw new Error(`No user ${email}`);
  const { error } = await admin.from("parents").update({ is_operator: true }).eq("id", user.id);
  if (error) throw error;
}
