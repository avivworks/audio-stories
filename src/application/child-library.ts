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
  // One signing request for every clip in the library.
  const urls = await deps.audio.signedUrls(
    stories.flatMap((story) => story.manifest.slots.map((slot) => slot.path)),
    URL_LIFETIME_SECONDS,
  );
  // A story missing any clip's audio is left out, so one broken file never blocks the others.
  return stories.flatMap((story) =>
    story.manifest.slots.every((slot) => urls[slot.path])
      ? [
          {
            storyId: story.storyId,
            versionId: story.versionId,
            isBaseline: story.isBaseline,
            document: story.document,
            audio: Object.fromEntries(story.manifest.slots.map((slot) => [slot.key, urls[slot.path]!])),
          },
        ]
      : [],
  );
}
