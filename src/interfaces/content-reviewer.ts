import type { Result } from "@/domain/shared/result";
import type { AgeYears } from "@/schemas/profile";
import type { StoryDocument } from "@/schemas/story/v1/story";
import type { CallOptions, ProviderFailure } from "./errors";

export interface ReviewContext {
  ageYears: AgeYears;
  contentRules: string;
}

export interface ReviewVerdict {
  approved: boolean;
  // Why the story was rejected; empty when approved.
  reasons: string[];
}

// A separate safety review of generated content, independent of the generator (plan R11, KTD4).
export interface ContentReviewer {
  review(
    story: StoryDocument,
    context: ReviewContext,
    options?: CallOptions,
  ): Promise<Result<ReviewVerdict, ProviderFailure>>;
}
