import { transition, type VersionEvent } from "@/domain/story/lifecycle";
import { SHAPES, promptKeys, segmentKeys } from "@/domain/story/shapes";
import { audioPath, type AudioStore } from "@/interfaces/audio-store";
import type { NarrationSynthesizer } from "@/interfaces/narration-synthesizer";
import type {
  Job,
  JobQueue,
  NarrationRepository,
  StoryRepository,
  VersionRecord,
} from "@/interfaces/repositories";
import type { Manifest } from "@/schemas/story/v1/manifest";
import type { StoryDocument } from "@/schemas/story/v1/story";
import { RetryableJobError } from "../jobs/errors";

export interface NarrationDeps {
  stories: StoryRepository;
  narration: NarrationRepository;
  audio: AudioStore;
  queue: JobQueue;
  synthesizer: NarrationSynthesizer;
}

// A version still being narrated: running, or with some clips failed and waiting for a fix.
const isBeingNarrated = (state: VersionRecord["state"]) =>
  state === "narrating" || state === "narration_failed";

// Every narrated slot of a document: its segments, then its prompts.
export function narratedSlots(
  document: StoryDocument,
): { key: string; kind: "segment" | "prompt"; text: string }[] {
  const shape = SHAPES[document.shape];
  return [
    ...segmentKeys(shape).map((key) => ({
      key,
      kind: "segment" as const,
      text: document.segments[key]!.text,
    })),
    ...promptKeys(shape).map((key) => ({ key, kind: "prompt" as const, text: document.prompts[key]!.text })),
  ];
}

// Called right after approval: one narration job per slot (plan R15).
export async function startNarration(versionId: string, deps: NarrationDeps): Promise<void> {
  const version = await readVersion(versionId, deps);
  if (!version.document) throw new Error(`Version ${versionId} has no document to narrate`);
  if (!(await move(version, "narration_started", deps))) return;
  const slots = narratedSlots(version.document).map((slot) => slot.key);
  await deps.narration.createPending(versionId, slots);
  for (const slotKey of slots) await deps.queue.enqueue({ kind: "narrate_clip", versionId, slotKey });
}

export async function narrateClip(job: Job, deps: NarrationDeps): Promise<void> {
  const version = await readVersion(job.versionId, deps);
  // Other clips keep going after one fails, so the parent only has to fix the failed one (AE2).
  if (!isBeingNarrated(version.state) || !version.document || !job.slotKey) return;
  const assets = await deps.narration.list(version.id);
  // An uploaded recording (or an earlier run) may already cover this slot.
  if (assets.find((asset) => asset.slotKey === job.slotKey)?.status === "ready") {
    await finishIfComplete(version.id, deps);
    return;
  }
  const slot = narratedSlots(version.document).find((s) => s.key === job.slotKey);
  if (!slot) throw new Error(`Slot ${job.slotKey} is not part of version ${version.id}`);

  const spoken = await deps.synthesizer.synthesize(slot.text, version.language);
  if (!spoken.ok) {
    if (spoken.error.retryable) throw new RetryableJobError(spoken.error.message);
    await failSlot(version, slot.key, spoken.error.message, deps);
    return;
  }
  const path = audioPath(version.storyId, version.id, slot.key);
  await deps.audio.put(path, spoken.value.audio, spoken.value.mimeType);
  await deps.narration.markReady(version.id, slot.key, {
    source: "generated",
    storagePath: path,
    durationMs: spoken.value.durationMs,
  });
  await finishIfComplete(version.id, deps);
}

// Called when a retryable narration failure runs out of attempts.
export async function giveUpNarration(job: Job, message: string, deps: NarrationDeps): Promise<void> {
  const version = await readVersion(job.versionId, deps);
  if (!isBeingNarrated(version.state) || !job.slotKey) return;
  await failSlot(version, job.slotKey, message, deps);
}

// A parent's own recording fills a slot; it is the Hebrew fallback when TTS falls short (plan R20).
export async function uploadRecording(
  versionId: string,
  slotKey: string,
  recording: { audio: Uint8Array; durationMs: number },
  deps: NarrationDeps,
): Promise<void> {
  const version = await readVersion(versionId, deps);
  if (!isBeingNarrated(version.state) || !version.document) {
    throw new Error(`Recordings can only be added to a version being narrated (it is ${version.state})`);
  }
  if (!narratedSlots(version.document).some((slot) => slot.key === slotKey)) {
    throw new Error(`Slot ${slotKey} is not part of this story`);
  }
  const path = audioPath(version.storyId, version.id, slotKey);
  await deps.audio.put(path, recording.audio, "audio/mpeg");
  await deps.narration.markReady(version.id, slotKey, {
    source: "uploaded",
    storagePath: path,
    durationMs: recording.durationMs,
  });
  await finishIfComplete(version.id, deps);
}

// Re-runs narration for every slot that has no audio yet (plan R18). If every slot already has
// audio (the parent uploaded the missing ones), there is nothing to re-run and it publishes now.
export async function retryNarration(versionId: string, deps: NarrationDeps): Promise<void> {
  const version = await readVersion(versionId, deps);
  if (!(await move(version, "retry", deps))) return;
  await deps.narration.resetFailed(versionId);
  for (const asset of await deps.narration.list(versionId)) {
    if (asset.status === "pending")
      await deps.queue.enqueue({ kind: "narrate_clip", versionId, slotKey: asset.slotKey });
  }
  await publishIfComplete(versionId, deps);
}

// Called whenever a slot gets audio. A version that had a failed clip goes back to narrating once
// every slot has audio again, so it can publish without the parent pressing Retry.
async function finishIfComplete(versionId: string, deps: NarrationDeps): Promise<void> {
  const version = await readVersion(versionId, deps);
  if (version.state === "narration_failed") {
    const assets = await deps.narration.list(versionId);
    if (!assets.every((asset) => asset.status === "ready")) return;
    if (!(await move(version, "retry", deps))) return;
  }
  await publishIfComplete(versionId, deps);
}

// Publishes once every slot has audio; until then the previous published version stays live (R16).
export async function publishIfComplete(versionId: string, deps: NarrationDeps): Promise<boolean> {
  const version = await readVersion(versionId, deps);
  if (version.state !== "narrating" || !version.document) return false;
  const assets = new Map((await deps.narration.list(versionId)).map((asset) => [asset.slotKey, asset]));
  const slots = narratedSlots(version.document);
  if (!slots.every((slot) => assets.get(slot.key)?.status === "ready")) return false;

  const manifest: Manifest = {
    slots: slots.map((slot) => ({
      key: slot.key,
      kind: slot.kind,
      path: assets.get(slot.key)!.storagePath!,
      durationMs: assets.get(slot.key)!.durationMs ?? 0,
    })),
  };
  const next = transition(version.state, "narration_completed");
  if (!next.ok) return false;
  return deps.stories.publishVersion(versionId, manifest);
}

async function failSlot(version: VersionRecord, slotKey: string, message: string, deps: NarrationDeps) {
  await deps.narration.markFailed(version.id, slotKey, message);
  if (version.state === "narrating") await move(version, "narration_failed", deps);
}

async function readVersion(versionId: string, deps: Pick<NarrationDeps, "stories">) {
  const read = await deps.stories.getVersion(versionId);
  if (!read.ok) throw new Error(read.error.message);
  return read.value;
}

// False when another request moved the version first; the caller then leaves it alone.
async function move(version: VersionRecord, event: VersionEvent, deps: Pick<NarrationDeps, "stories">) {
  const next = transition(version.state, event);
  if (!next.ok) throw new Error(next.error.message);
  return deps.stories.updateVersion(version.id, { state: next.value }, version.state);
}
