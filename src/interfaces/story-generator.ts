import type { Result } from "@/domain/shared/result";
import type { AgeYears } from "@/schemas/profile";
import type { Language, ShapeId, StoryDocument } from "@/schemas/story/v1/story";
import type { CallOptions, ProviderFailure, ValidationFailure } from "./errors";

// Everything a provider may see about a story request; nothing else about the child (plan R29).
export interface StoryRequest {
  shape: ShapeId;
  language: Language;
  childNickname: string;
  ageYears: AgeYears;
  world: string;
  characters: string;
  preferences: string;
  contentRules: string;
  // Parent's note when regenerating, or the failure reasons on an automatic retry.
  note?: string;
}

export interface StoryGenerator {
  // Returns a document that already matches the story schema; story rules are checked by the caller.
  generate(
    request: StoryRequest,
    options?: CallOptions,
  ): Promise<Result<StoryDocument, ProviderFailure | ValidationFailure>>;
}
