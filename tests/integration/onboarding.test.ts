import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { acceptConsent, createChildProfile, hasCurrentConsent } from "@/application/onboarding";
import { SupabaseProfileRepository } from "@/infrastructure/supabase/profile-repository";
import { createParent, type TestParent } from "./support/supabase";

const providers = ["Anthropic", "ElevenLabs", "Google"];
const anon = () =>
  createClient(process.env.TEST_SUPABASE_URL!, process.env.TEST_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });

describe("invitation-only accounts (R1)", () => {
  it("does not create an account for an uninvited email asking for a sign-in link", async () => {
    const { error } = await anon().auth.signInWithOtp({
      email: `stranger-${randomUUID()}@example.test`,
      options: { shouldCreateUser: false },
    });
    expect(error).not.toBeNull();
  });

  it("rejects public sign-up", async () => {
    const { error } = await anon().auth.signUp({
      email: `stranger-${randomUUID()}@example.test`,
      password: "x-123456789",
    });
    expect(error).not.toBeNull();
  });
});

describe("consent (R2)", () => {
  let parent: TestParent;
  beforeAll(async () => {
    parent = await createParent();
  });

  it("is missing until the parent accepts, then current", async () => {
    const profiles = new SupabaseProfileRepository(parent.db);
    expect(await hasCurrentConsent(parent.id, providers, profiles)).toBe(false);
    await acceptConsent(parent.id, providers, profiles);
    expect(await hasCurrentConsent(parent.id, providers, profiles)).toBe(true);
  });

  it("must be given again when a new provider is added", async () => {
    const profiles = new SupabaseProfileRepository(parent.db);
    expect(await hasCurrentConsent(parent.id, [...providers, "New TTS"], profiles)).toBe(false);
  });
});

describe("child profiles (R3, R4)", () => {
  let parent: TestParent;
  let other: TestParent;
  beforeAll(async () => {
    [parent, other] = await Promise.all([createParent(), createParent()]);
  });

  it("creates a profile with only nickname, age and preferences", async () => {
    const profiles = new SupabaseProfileRepository(parent.db);
    const result = await createChildProfile(
      parent.id,
      { nickname: "Noa", ageYears: 4, preferences: "boats" },
      profiles,
    );
    expect(result.ok).toBe(true);
    expect(await profiles.listChildren(parent.id)).toEqual([
      { id: result.ok ? result.id : "", nickname: "Noa", ageYears: 4, preferences: "boats" },
    ]);
  });

  it("rejects an age outside 3–6 and any extra field such as a birthdate", async () => {
    const profiles = new SupabaseProfileRepository(parent.db);
    expect(
      (await createChildProfile(parent.id, { nickname: "A", ageYears: 7, preferences: "" }, profiles)).ok,
    ).toBe(false);
    expect(
      (
        await createChildProfile(
          parent.id,
          { nickname: "A", ageYears: 4, preferences: "", birthdate: "2021-01-01" },
          profiles,
        )
      ).ok,
    ).toBe(false);
  });

  it("keeps several profiles apart from another parent's", async () => {
    const profiles = new SupabaseProfileRepository(parent.db);
    await createChildProfile(parent.id, { nickname: "Ido", ageYears: 6, preferences: "" }, profiles);
    expect((await profiles.listChildren(parent.id)).map((c) => c.nickname).sort()).toEqual(["Ido", "Noa"]);
    expect(await new SupabaseProfileRepository(other.db).listChildren(parent.id)).toEqual([]);
  });
});
