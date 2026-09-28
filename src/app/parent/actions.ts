"use server";

import { revalidatePath } from "next/cache";
import { createChildProfile } from "@/application/onboarding";
import { requireConsentedParent } from "../_server/session";

export type AddChildState = { errors: string[] };

export async function addChild(_prev: AddChildState, form: FormData): Promise<AddChildState> {
  const { parentId, profiles } = await requireConsentedParent();
  const result = await createChildProfile(
    parentId,
    {
      nickname: String(form.get("nickname") ?? ""),
      ageYears: Number(form.get("ageYears")),
      preferences: String(form.get("preferences") ?? ""),
    },
    profiles,
  );
  if (!result.ok) return { errors: result.errors };
  revalidatePath("/parent");
  return { errors: [] };
}

export async function signOut() {
  const { db } = await requireConsentedParent();
  await db.auth.signOut();
}
