"use server";

import { redirect } from "next/navigation";
import { acceptConsent } from "@/application/onboarding";
import { AI_PROVIDERS } from "@/infrastructure/providers";
import { requireParent } from "../_server/session";

export async function accept() {
  const { parentId, profiles } = await requireParent();
  await acceptConsent(parentId, AI_PROVIDERS, profiles);
  redirect("/parent");
}
