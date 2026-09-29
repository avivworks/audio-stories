import type { Result } from "@/domain/shared/result";
import type { VersionState } from "@/domain/story/lifecycle";
import type { AgeYears } from "@/schemas/profile";
import type { Manifest } from "@/schemas/story/v1/manifest";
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

export interface StorySummary {
  storyId: string;
  childProfileId: string | null;
  isBaseline: boolean;
  publishedVersionId: string | null;
  removedAt: string | null;
  createdAt: string;
  latest: {
    versionId: string;
    versionNumber: number;
    state: VersionState;
    shape: ShapeId;
    language: Language;
    title: string | null;
  };
}

export interface StoryRepository {
  // Stories of one child profile, newest first, each with its latest version.
  listForChild(childProfileId: string): Promise<StorySummary[]>;
  getStory(storyId: string): Promise<StorySummary | null>;
  // Baseline stories (operator-owned, non-personalized); published only unless told otherwise.
  listBaselines(options: { includeUnpublished: boolean }): Promise<StorySummary[]>;
  // Links a published baseline story into a child's library (plan R34).
  addToLibrary(childProfileId: string, storyId: string): Promise<void>;
  libraryStoryIds(childProfileId: string): Promise<string[]>;
  // Hides a story from the child's library (R17) or shows it again.
  setRemoved(storyId: string, removed: boolean): Promise<void>;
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
  // Marks a narrating version published with its manifest and points the story at it, in one step
  // (plan R16). False when the version was no longer narrating, so nothing changed.
  publishVersion(versionId: string, manifest: Manifest): Promise<boolean>;
  // The child a version's story is for, or null for baseline stories that belong to no child.
  getChildForVersion(versionId: string): Promise<{ nickname: string; ageYears: AgeYears } | null>;
  // Changes the version only if it is still in `expectedState`; false when another request moved it
  // first, so a stale or duplicate job cannot overwrite a version that has moved on.
  updateVersion(
    versionId: string,
    changes: { state?: VersionState; document?: StoryDocument; failure?: unknown; inputs?: StoryInputs },
    expectedState: VersionState,
  ): Promise<boolean>;
}

export interface NarrationAsset {
  slotKey: string;
  source: "generated" | "uploaded";
  status: "pending" | "ready" | "failed";
  storagePath: string | null;
  durationMs: number | null;
  error: string | null;
}

export interface NarrationRepository {
  // Adds a pending generated asset for each slot that has none yet.
  createPending(versionId: string, slotKeys: string[]): Promise<void>;
  list(versionId: string): Promise<NarrationAsset[]>;
  markReady(
    versionId: string,
    slotKey: string,
    audio: { source: "generated" | "uploaded"; storagePath: string; durationMs: number },
  ): Promise<void>;
  markFailed(versionId: string, slotKey: string, error: string): Promise<void>;
  // Moves failed assets back to pending and returns their slots.
  resetFailed(versionId: string): Promise<string[]>;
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
