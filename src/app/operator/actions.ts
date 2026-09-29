"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createBaselineStory } from "@/application/story-service";
import { LanguageSchema, ShapeIdSchema } from "@/schemas/story/v1/story";
import { requireOperator } from "../_server/session";
import { parentServices } from "../_server/services";

const BaselineForm = z.object({
  shape: ShapeIdSchema,
  language: LanguageSchema,
  world: z.string().trim().min(1).max(1000),
  characters: z.string().trim().min(1).max(1000),
  preferences: z.string().trim().max(500),
  contentRules: z.string().trim().max(1000),
});

export async function createBaselineAction(_prev: { errors: string[] }, form: FormData) {
  const { db, parentId } = await requireOperator();
  const input = BaselineForm.safeParse(Object.fromEntries(form));
  if (!input.success)
    return { errors: input.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`) };
  const { shape, language, ...inputs } = input.data;
  const { storyId } = await createBaselineStory(
    { operatorId: parentId, shape, language, inputs },
    await parentServices(db),
  );
  redirect(`/operator/stories/${storyId}`);
}

const TagForm = z.object({
  parentId: z.uuid(),
  tag: z.enum(["existing_device_user", "cohort_english", "cohort_hebrew"]),
  on: z.enum(["true", "false"]),
});

export async function setTagAction(form: FormData) {
  const { db } = await requireOperator();
  const input = TagForm.parse(Object.fromEntries(form));
  if (input.on === "true") {
    await db
      .from("family_tags")
      .upsert({ parent_id: input.parentId, tag: input.tag }, { ignoreDuplicates: true });
  } else {
    await db.from("family_tags").delete().eq("parent_id", input.parentId).eq("tag", input.tag);
  }
  revalidatePath("/operator/families");
}
