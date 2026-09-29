import { err, ok, type BusinessError, type Result } from "@/domain/shared/result";
import { editTarget, transition, type VersionEvent } from "@/domain/story/lifecycle";
import type { LanguageProfile } from "@/domain/story/language";
import { validateStory } from "@/domain/story/rules";
import type { PilotEvents } from "@/interfaces/pilot-events";
import type { JobQueue, StoryInputs, StoryRepository, VersionRecord } from "@/interfaces/repositories";
import type { Language, ShapeId, StoryDocument } from "@/schemas/story/v1/story";
import { retryNarration, startNarration, uploadRecording, type NarrationDeps } from "./narration/narration";

export interface StoryServiceDeps {
  // Acting as the parent: row-level security limits every read and write to their own stories.
  stories: StoryRepository;
  queue: JobQueue;
  // Runs as the server, since narration publishes; call it only after reading the version above.
  narration: NarrationDeps;
  events: PilotEvents;
  languages: Record<Language, LanguageProfile>;
  // Wakes the job runner right away instead of waiting for the one-minute sweep.
  wakeRunner: () => void;
}

export type SlotRef = { kind: "segment" | "prompt"; key: string };

export async function createStory(
  request: {
    parentId: string;
    childProfileId: string;
    shape: ShapeId;
    language: Language;
    inputs: StoryInputs;
  },
  deps: StoryServiceDeps,
): Promise<{ storyId: string; versionId: string }> {
  const created = await deps.stories.createStory({ ...request, isBaseline: false });
  await deps.queue.enqueue({ kind: "generate_version", versionId: created.versionId });
  deps.wakeRunner();
  await deps.events.record({
    type: "story_created",
    childProfileId: request.childProfileId,
    storyId: created.storyId,
    versionId: created.versionId,
    properties: { shape: request.shape, language: request.language },
  });
  return created;
}

// A non-personalized baseline story, owned by the operator and written for a generic listener
// (plan R34). It goes through the same review, approval and narration as any story.
export async function createBaselineStory(
  request: { operatorId: string; shape: ShapeId; language: Language; inputs: StoryInputs },
  deps: StoryServiceDeps,
): Promise<{ storyId: string; versionId: string }> {
  const created = await deps.stories.createStory({
    parentId: request.operatorId,
    childProfileId: null,
    isBaseline: true,
    shape: request.shape,
    language: request.language,
    inputs: request.inputs,
  });
  await deps.queue.enqueue({ kind: "generate_version", versionId: created.versionId });
  deps.wakeRunner();
  return created;
}

export async function addBaselineToLibrary(childProfileId: string, storyId: string, deps: StoryServiceDeps) {
  const story = await deps.stories.getStory(storyId);
  if (!story?.isBaseline || !story.publishedVersionId) return err(business("not_found", "Story not found"));
  await deps.stories.addToLibrary(childProfileId, storyId);
  await deps.events.record({ type: "baseline_added", childProfileId, storyId });
  return ok({ storyId });
}

// Regenerates the whole story with the parent's note (plan R13). A draft is regenerated in place;
// an approved or published story gets a new version while the published one stays live (R14, R16).
export async function regenerate(versionId: string, note: string, deps: StoryServiceDeps) {
  const read = await readVersion(versionId, deps);
  if (!read.ok) return read;
  const version = read.value;
  const inputs: StoryInputs = { ...version.inputs, note: note.trim() || undefined };
  let target = version.id;
  if (version.state === "in_review") {
    const moved = await move(version, "regenerate", deps, { inputs });
    if (!moved.ok) return moved;
  } else {
    const where = editTarget(version.state);
    if (!where.ok) return where;
    ({ versionId: target } = await deps.stories.createVersion(version.storyId, {
      state: "generating",
      shape: version.shape,
      language: version.language,
      inputs,
    }));
  }
  await deps.queue.enqueue({ kind: "generate_version", versionId: target });
  deps.wakeRunner();
  await deps.events.record({ type: "regenerated", storyId: version.storyId, versionId: target });
  return ok({ versionId: target });
}

export async function retryGeneration(versionId: string, deps: StoryServiceDeps) {
  const read = await readVersion(versionId, deps);
  if (!read.ok) return read;
  const moved = await move(read.value, "retry", deps);
  if (!moved.ok) return moved;
  await deps.queue.enqueue({ kind: "generate_version", versionId });
  deps.wakeRunner();
  return ok({ versionId });
}

// Edits one segment's or prompt's text. The story rules run again before anything is saved (R11).
export async function editSlot(
  versionId: string,
  slot: SlotRef,
  text: string,
  deps: StoryServiceDeps,
): Promise<Result<{ versionId: string }, BusinessError & { reasons?: string[] }>> {
  const read = await readVersion(versionId, deps);
  if (!read.ok) return read;
  const version = read.value;
  if (!version.document) return err(business("no_document", "This version has no story yet"));
  const where = editTarget(version.state);
  if (!where.ok) return where;

  const edited = withText(version.document, slot, text);
  if (!edited) return err(business("unknown_slot", `This story has no ${slot.kind} ${slot.key}`));
  const checked = validateStory(edited, deps.languages);
  if (!checked.ok) {
    return err({
      ...business("rules_failed", "The edit breaks the story rules"),
      reasons: checked.failures.map((f) => (f.slot ? `${f.slot}: ${f.message}` : f.message)),
    });
  }

  let target = version.id;
  if (where.value === "same_version") {
    if (!(await deps.stories.updateVersion(version.id, { document: checked.story }, version.state))) {
      return err(changedMeanwhile);
    }
  } else {
    ({ versionId: target } = await deps.stories.createVersion(version.storyId, {
      state: "in_review",
      shape: version.shape,
      language: version.language,
      inputs: version.inputs,
      document: checked.story,
    }));
  }
  await deps.events.record({
    type: "segment_edited",
    storyId: version.storyId,
    versionId: target,
    properties: { slot: slot.key, kind: slot.kind },
  });
  return ok({ versionId: target });
}

export async function discard(versionId: string, deps: StoryServiceDeps) {
  const read = await readVersion(versionId, deps);
  if (!read.ok) return read;
  const moved = await move(read.value, "discard", deps);
  if (moved.ok) await deps.events.record({ type: "discarded", storyId: read.value.storyId, versionId });
  return moved;
}

// Approval locks the version and starts narration (R14, R15). The story rules run once more, since
// a draft's text can also be written straight through the database API rather than editSlot.
export async function approve(versionId: string, reviewMs: number | null, deps: StoryServiceDeps) {
  const read = await readVersion(versionId, deps);
  if (!read.ok) return read;
  if (read.value.document && !validateStory(read.value.document, deps.languages).ok) {
    return err(business("rules_failed", "This story breaks the story rules; edit or regenerate it first"));
  }
  const moved = await move(read.value, "approve", deps);
  if (!moved.ok) return moved;
  await startNarration(versionId, deps.narration);
  deps.wakeRunner();
  await deps.events.record({
    type: "approved",
    storyId: read.value.storyId,
    versionId,
    properties: { reviewMs, shape: read.value.shape },
  });
  return ok({ versionId });
}

// "Quick approve" only measures interest; review stays required during the pilot (R36).
export async function quickApproveTapped(versionId: string, deps: StoryServiceDeps) {
  const read = await readVersion(versionId, deps);
  if (!read.ok) return read;
  await deps.events.record({ type: "quick_approve_tapped", storyId: read.value.storyId, versionId });
  return ok({ versionId });
}

export async function removeStory(storyId: string, deps: StoryServiceDeps) {
  const story = await deps.stories.getStory(storyId);
  if (!story) return err(business("not_found", "Story not found"));
  await deps.stories.setRemoved(storyId, true);
  await deps.events.record({ type: "story_removed", childProfileId: story.childProfileId, storyId });
  return ok({ storyId });
}

export async function retryNarrationFor(versionId: string, deps: StoryServiceDeps) {
  const read = await readVersion(versionId, deps);
  if (!read.ok) return read;
  if (read.value.state !== "narration_failed") return err(business("illegal_transition", "Nothing to retry"));
  await retryNarration(versionId, deps.narration);
  deps.wakeRunner();
  return ok({ versionId });
}

export async function uploadSlotRecording(
  versionId: string,
  slotKey: string,
  recording: { audio: Uint8Array; durationMs: number },
  deps: StoryServiceDeps,
) {
  const read = await readVersion(versionId, deps);
  if (!read.ok) return read;
  try {
    await uploadRecording(versionId, slotKey, recording, deps.narration);
  } catch (error) {
    return err(business("upload_rejected", error instanceof Error ? error.message : String(error)));
  }
  await deps.events.record({
    type: "recording_uploaded",
    storyId: read.value.storyId,
    versionId,
    properties: { slot: slotKey },
  });
  return ok({ versionId });
}

function withText(document: StoryDocument, slot: SlotRef, text: string): StoryDocument | null {
  const copy = structuredClone(document);
  if (slot.kind === "segment") {
    if (!copy.segments[slot.key]) return null;
    copy.segments[slot.key] = { text };
  } else {
    const prompt = copy.prompts[slot.key];
    if (!prompt) return null;
    copy.prompts[slot.key] = { ...prompt, text };
  }
  return copy;
}

async function readVersion(
  versionId: string,
  deps: StoryServiceDeps,
): Promise<Result<VersionRecord, BusinessError>> {
  const read = await deps.stories.getVersion(versionId);
  if (!read.ok)
    return err(business(read.error.kind === "not_found" ? "not_found" : "invalid", read.error.message));
  return ok(read.value);
}

async function move(
  version: VersionRecord,
  event: VersionEvent,
  deps: StoryServiceDeps,
  extra: { inputs?: StoryInputs } = {},
): Promise<Result<{ versionId: string }, BusinessError>> {
  const next = transition(version.state, event);
  if (!next.ok) return next;
  if (!(await deps.stories.updateVersion(version.id, { state: next.value, ...extra }, version.state))) {
    return err(changedMeanwhile);
  }
  return ok({ versionId: version.id });
}

const business = (code: string, message: string): BusinessError => ({ kind: "business", code, message });

const changedMeanwhile = business(
  "conflict",
  "This story changed in the meantime. Reload the page and try again.",
);
