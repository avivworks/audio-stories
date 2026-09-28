import type { AudioStore } from "@/interfaces/audio-store";
import type { ChildLibraryReader } from "@/interfaces/child-library";
import type { StoryDocument } from "@/schemas/story/v1/story";

// Long enough for a listening session; the player asks for fresh URLs if they expire (plan R25).
const URL_LIFETIME_SECONDS = 60 * 60;

export interface PlayableStory {
  storyId: string;
  versionId: string;
  isBaseline: boolean;
  document: StoryDocument;
  audio: Record<string, string>;
}

export async function childLibrary(
  childProfileId: string,
  deps: { library: ChildLibraryReader; audio: AudioStore },
): Promise<PlayableStory[]> {
  const stories = await deps.library.listPublished(childProfileId);
  return Promise.all(
    stories.map(async (story) => ({
      storyId: story.storyId,
      versionId: story.versionId,
      isBaseline: story.isBaseline,
      document: story.document,
      audio: Object.fromEntries(
        await Promise.all(
          story.manifest.slots.map(
            async (slot) => [slot.key, await deps.audio.signedUrl(slot.path, URL_LIFETIME_SECONDS)] as const,
          ),
        ),
      ),
    })),
  );
}
