"use server";

import { headers } from "next/headers";
import { createSessionClient } from "@/infrastructure/supabase/session";

export type SignInState = { status: "idle" | "sent" | "error" };

export async function requestSignInLink(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim();
  if (!email) return { status: "error" };
  const db = await createSessionClient();
  const origin = (await headers()).get("origin") ?? "";
  // shouldCreateUser: false keeps the pilot invitation-only (plan R1).
  const { error } = await db.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: `${origin}/parent` },
  });
  return { status: error ? "error" : "sent" };
}
