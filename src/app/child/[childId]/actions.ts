"use server";

import { z } from "zod";
import { childLibrary, type PlayableStory } from "@/application/child-library";
import { SupabaseAudioStore } from "@/infrastructure/supabase/audio-store";
import { SupabaseChildLibrary } from "@/infrastructure/supabase/child-library";
import { SupabasePilotEvents } from "@/infrastructure/supabase/pilot-events";
import { requireConsentedParent } from "../../_server/session";

const ChildEvent = z.object({
  type: z.enum([
    "child_mode_entered",
    "play_started",
    "play_completed",
    "pick_made",
    "choice_made",
    "prompt_unanswered",
  ]),
  childProfileId: z.uuid(),
  storyId: z.uuid().optional(),
  versionId: z.uuid().optional(),
  properties: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
});

// Records a child-mode pilot event as the signed-in parent (plan R37). Never throws into the player.
export async function recordChildEvent(raw: unknown) {
  const event = ChildEvent.safeParse(raw);
  if (!event.success) return;
  const { db } = await requireConsentedParent();
  await new SupabasePilotEvents(db).record(event.data);
}

// Fresh signed audio URLs, used when the old ones expired during a long session (plan R25).
export async function refreshLibrary(childProfileId: string): Promise<PlayableStory[]> {
  const { db } = await requireConsentedParent();
  return childLibrary(childProfileId, {
    library: new SupabaseChildLibrary(db),
    audio: new SupabaseAudioStore(db),
  });
}
