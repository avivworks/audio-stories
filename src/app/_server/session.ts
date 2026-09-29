import { notFound, redirect } from "next/navigation";
import { hasCurrentConsent } from "@/application/onboarding";
import { AI_PROVIDERS } from "@/infrastructure/providers";
import { SupabaseProfileRepository } from "@/infrastructure/supabase/profile-repository";
import { createSessionClient } from "@/infrastructure/supabase/session";

// The signed-in parent, or a redirect to sign-in.
export async function requireParent() {
  const db = await createSessionClient();
  const { data } = await db.auth.getClaims();
  const parentId = data?.claims?.sub;
  if (!parentId) redirect("/sign-in");
  return { db, parentId, profiles: new SupabaseProfileRepository(db) };
}

// A signed-in parent who has accepted the current consent, or a redirect to consent.
export async function requireConsentedParent() {
  const session = await requireParent();
  if (!(await hasCurrentConsent(session.parentId, AI_PROVIDERS, session.profiles))) redirect("/consent");
  return session;
}

// The pilot operator, or a 404 for everyone else.
export async function requireOperator() {
  const session = await requireConsentedParent();
  if (!(await session.profiles.isOperator(session.parentId))) notFound();
  return session;
}
