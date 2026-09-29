"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { SupabaseBenchmarkRepository } from "@/infrastructure/supabase/benchmark-repository";
import { LanguageSchema } from "@/schemas/story/v1/story";
import { requireOperator } from "../../_server/session";

export async function startSessionAction(form: FormData) {
  const { db } = await requireOperator();
  const input = z
    .object({ language: LanguageSchema, childAge: z.coerce.number().int().min(2).max(8).optional() })
    .parse({ language: form.get("language"), childAge: form.get("childAge") || undefined });
  const sessionId = await new SupabaseBenchmarkRepository(db).createSession(
    input.language,
    input.childAge ?? null,
  );
  redirect(`/operator/benchmark/${sessionId}`);
}

const score = z.coerce.number().int().min(1).max(5);
const Rating = z.object({
  sessionId: z.uuid(),
  clipId: z.uuid(),
  naturalness: score,
  pronunciation: score,
  followed: z.enum(["yes", "partly", "no"]),
  pleasant: score,
  namesAndDialogue: score,
  notes: z.string().max(1000),
});

export async function rateAction(form: FormData) {
  const { db } = await requireOperator();
  const { sessionId, clipId, ...rating } = Rating.parse(Object.fromEntries(form));
  await new SupabaseBenchmarkRepository(db).rate(sessionId, clipId, rating);
  revalidatePath(`/operator/benchmark/${sessionId}`);
}
