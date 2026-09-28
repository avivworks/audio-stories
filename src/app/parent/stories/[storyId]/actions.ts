"use server";

import { revalidatePath } from "next/cache";
import {
  approve,
  discard,
  editSlot,
  quickApproveTapped,
  regenerate,
  removeStory,
  retryGeneration,
  retryNarrationFor,
  uploadSlotRecording,
} from "@/application/story-service";
import { mp3DurationMs } from "@/infrastructure/tts/mp3";
import { strings } from "@/ui/strings/en";
import { requireConsentedParent } from "../../../_server/session";
import { parentServices } from "../../../_server/services";

export type ActionState = { ok?: boolean; message?: string; errors?: string[] };

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

async function services() {
  const { db } = await requireConsentedParent();
  return parentServices(db);
}

const field = (form: FormData, name: string) => String(form.get(name) ?? "");

function done(
  storyId: string,
  result: { ok: boolean; error?: { message: string; reasons?: string[] } },
): ActionState {
  revalidatePath(`/parent/stories/${storyId}`);
  return result.ok ? { ok: true } : { errors: [result.error!.message, ...(result.error!.reasons ?? [])] };
}

export async function editSlotAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const kind = field(form, "kind") === "prompt" ? "prompt" : "segment";
  const result = await editSlot(
    field(form, "versionId"),
    { kind, key: field(form, "key") },
    field(form, "text"),
    await services(),
  );
  return done(field(form, "storyId"), result);
}

export async function regenerateAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return done(
    field(form, "storyId"),
    await regenerate(field(form, "versionId"), field(form, "note"), await services()),
  );
}

export async function retryGenerationAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return done(field(form, "storyId"), await retryGeneration(field(form, "versionId"), await services()));
}

export async function discardAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return done(field(form, "storyId"), await discard(field(form, "versionId"), await services()));
}

export async function approveAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const startedAt = Number(field(form, "reviewStartedAt"));
  const reviewMs = Number.isFinite(startedAt) && startedAt > 0 ? Date.now() - startedAt : null;
  return done(field(form, "storyId"), await approve(field(form, "versionId"), reviewMs, await services()));
}

export async function quickApproveAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await quickApproveTapped(field(form, "versionId"), await services());
  return { message: strings.story.quickApproveExplained };
}

export async function removeAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return done(field(form, "storyId"), await removeStory(field(form, "storyId"), await services()));
}

export async function retryNarrationAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return done(field(form, "storyId"), await retryNarrationFor(field(form, "versionId"), await services()));
}

export async function uploadRecordingAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const file = form.get("recording");
  if (!(file instanceof File) || file.size === 0) return { errors: ["Choose an MP3 file first."] };
  if (file.size > MAX_UPLOAD_BYTES) return { errors: ["That file is too large (15 MB maximum)."] };
  const audio = new Uint8Array(await file.arrayBuffer());
  const durationMs = mp3DurationMs(audio);
  if (durationMs === 0) return { errors: ["That doesn't look like an MP3 file."] };
  const result = await uploadSlotRecording(
    field(form, "versionId"),
    field(form, "key"),
    { audio, durationMs },
    await services(),
  );
  return done(field(form, "storyId"), result);
}
