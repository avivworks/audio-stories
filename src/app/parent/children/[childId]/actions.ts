"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createStory } from "@/application/story-service";
import { LanguageSchema, ShapeIdSchema } from "@/schemas/story/v1/story";
import { requireConsentedParent } from "../../../_server/session";
import { parentServices } from "../../../_server/services";

const NewStoryForm = z.object({
  childProfileId: z.uuid(),
  shape: ShapeIdSchema,
  language: LanguageSchema,
  world: z.string().trim().min(1).max(1000),
  characters: z.string().trim().min(1).max(1000),
  preferences: z.string().trim().max(500),
  contentRules: z.string().trim().max(1000),
});

export type NewStoryState = { errors: string[] };

export async function createStoryAction(_prev: NewStoryState, form: FormData): Promise<NewStoryState> {
  const { db, parentId, profiles } = await requireConsentedParent();
  const input = NewStoryForm.safeParse(Object.fromEntries(form));
  if (!input.success)
    return { errors: input.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`) };
  // Row-level security already hides other parents' children; this gives a clear error instead.
  if (!(await profiles.getChild(input.data.childProfileId))) return { errors: ["Child not found"] };

  const { childProfileId, shape, language, ...inputs } = input.data;
  const { storyId } = await createStory(
    { parentId, childProfileId, shape, language, inputs },
    await parentServices(db),
  );
  redirect(`/parent/stories/${storyId}`);
}
