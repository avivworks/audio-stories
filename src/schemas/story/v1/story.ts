import { z } from "zod";
import { ICON_KEYS } from "./icons";

export const SHAPE_IDS = ["linear", "shape1", "shape2", "shape3"] as const;
export const LANGUAGES = ["en", "he"] as const;

export const ShapeIdSchema = z.enum(SHAPE_IDS);
export const LanguageSchema = z.enum(LANGUAGES);

export const OptionSchema = z.strictObject({
  label: z.string().trim().min(1),
  icon: z.enum(ICON_KEYS),
});

export const PromptSchema = z.strictObject({
  text: z.string(),
  options: z.tuple([OptionSchema, OptionSchema]),
});

export const SegmentSchema = z.strictObject({
  text: z.string(),
});

// Story version document, schema v1 (docs/DATA_MODEL.md).
export const StoryDocumentSchema = z.strictObject({
  schemaVersion: z.literal(1),
  shape: ShapeIdSchema,
  language: LanguageSchema,
  title: z.string().trim().min(1),
  segments: z.record(z.string(), SegmentSchema),
  prompts: z.record(z.string(), PromptSchema),
});

export type ShapeId = z.infer<typeof ShapeIdSchema>;
export type Language = z.infer<typeof LanguageSchema>;
export type StoryOption = z.infer<typeof OptionSchema>;
export type StoryPrompt = z.infer<typeof PromptSchema>;
export type StoryDocument = z.infer<typeof StoryDocumentSchema>;
