import type { Result } from "@/domain/shared/result";
import type { VersionState } from "@/domain/story/lifecycle";
import type { AgeYears } from "@/schemas/profile";
import type { Language, ShapeId, StoryDocument } from "@/schemas/story/v1/story";
import type { ValidationFailure } from "./errors";

// What the parent typed for a version; kept with the version so regeneration and review can reuse it.
export interface StoryInputs {
  world: string;
  characters: string;
  preferences: string;
  contentRules: string;
  note?: string;
}

export interface VersionRecord {
  id: string;
  storyId: string;
  versionNumber: number;
  state: VersionState;
  shape: ShapeId;
  language: Language;
  inputs: StoryInputs;
  document: StoryDocument | null;
  failure: unknown;
}

export interface NotFound {
  kind: "not_found";
  message: string;
}

export interface NewStory {
  parentId: string;
  childProfileId: string | null;
  isBaseline: boolean;
  shape: ShapeId;
  language: Language;
  inputs: StoryInputs;
}

export interface StoryRepository {
  // Creates a story and its first version in `generating`.
  createStory(story: NewStory): Promise<{ storyId: string; versionId: string }>;
  // Adds the next version of a story, starting in `state`.
  createVersion(
    storyId: string,
    version: {
      state: VersionState;
      shape: ShapeId;
      language: Language;
      inputs: StoryInputs;
      document?: StoryDocument | null;
    },
  ): Promise<{ versionId: string; versionNumber: number }>;
  getVersion(versionId: string): Promise<Result<VersionRecord, ValidationFailure | NotFound>>;
  // The child a version's story is for, or null for baseline stories that belong to no child.
  getChildForVersion(versionId: string): Promise<{ nickname: string; ageYears: AgeYears } | null>;
  updateVersion(
    versionId: string,
    changes: { state?: VersionState; document?: StoryDocument; failure?: unknown; inputs?: StoryInputs },
  ): Promise<void>;
}

export type JobKind = "generate_version" | "narrate_clip";

export interface Job {
  id: number;
  kind: JobKind;
  versionId: string;
  slotKey: string | null;
  attempts: number;
  maxAttempts: number;
}

export interface JobQueue {
  enqueue(job: { kind: JobKind; versionId: string; slotKey?: string }): Promise<number>;
  // Claims one ready job (or one whose lease expired), or null when none is ready.
  claim(leaseSeconds: number): Promise<Job | null>;
  succeed(jobId: number): Promise<void>;
  // Schedules another attempt after `delaySeconds`.
  retryLater(jobId: number, error: string, delaySeconds: number): Promise<void>;
  fail(jobId: number, error: string): Promise<void>;
}
