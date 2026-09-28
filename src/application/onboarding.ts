import type { ProfileRepository } from "@/interfaces/profiles";
import { ChildProfileInputSchema } from "@/schemas/profile";

// Consent must name every provider currently in use; a new provider means consenting again (plan R2).
export async function hasCurrentConsent(parentId: string, providers: string[], profiles: ProfileRepository) {
  const accepted = await profiles.latestConsent(parentId);
  return accepted !== null && providers.every((provider) => accepted.includes(provider));
}

export async function acceptConsent(parentId: string, providers: string[], profiles: ProfileRepository) {
  await profiles.recordConsent(parentId, providers);
}

export type CreateChildResult = { ok: true; id: string } | { ok: false; errors: string[] };

export async function createChildProfile(
  parentId: string,
  raw: unknown,
  profiles: ProfileRepository,
): Promise<CreateChildResult> {
  const input = ChildProfileInputSchema.safeParse(raw);
  if (!input.success) {
    return {
      ok: false,
      errors: input.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
    };
  }
  const child = await profiles.createChild(parentId, input.data);
  return { ok: true, id: child.id };
}
