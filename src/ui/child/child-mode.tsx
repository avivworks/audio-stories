"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { PlayableStory } from "@/application/child-library";
import { ChoiceIcon } from "@/ui/shared/choice-icon";
import type { IconKey } from "@/schemas/story/v1/icons";
import { ParentGate } from "./parent-gate";
import { Player } from "./player";

type ChildEvent = {
  type: string;
  childProfileId: string;
  storyId?: string;
  versionId?: string;
  properties?: { [key: string]: string | number | boolean | null };
};

// The picture a pre-reader recognizes a story by: its first choice icon, or a book.
const coverIcon = (story: PlayableStory): IconKey =>
  Object.values(story.document.prompts)[0]?.options[0].icon ?? "book";

export function ChildMode({
  childProfileId,
  initialStories,
  exitHref,
  record,
  refresh,
}: {
  childProfileId: string;
  initialStories: PlayableStory[];
  exitHref: string;
  record: (event: ChildEvent) => Promise<void>;
  refresh: (childProfileId: string) => Promise<PlayableStory[]>;
}) {
  const router = useRouter();
  const [stories, setStories] = useState(initialStories);
  const [playing, setPlaying] = useState<PlayableStory | null>(null);

  useEffect(() => {
    void record({ type: "child_mode_entered", childProfileId });
  }, [record, childProfileId]);

  const recordForStory = useCallback(
    (event: { type: string; properties?: ChildEvent["properties"] }) => {
      if (!playing) return;
      void record({
        ...event,
        childProfileId,
        storyId: playing.storyId,
        versionId: playing.versionId,
        properties: { ...event.properties, baseline: playing.isBaseline },
      });
    },
    [record, childProfileId, playing],
  );

  const open = (story: PlayableStory) => {
    // Full screen where the browser allows it; home-screen launches are already chrome-free.
    void document.documentElement.requestFullscreen?.().catch(() => {});
    void record({
      type: "play_started",
      childProfileId,
      storyId: story.storyId,
      versionId: story.versionId,
      properties: { shape: story.document.shape, baseline: story.isBaseline },
    });
    setPlaying(story);
  };

  const onAudioExpired = useCallback(async () => {
    const fresh = await refresh(childProfileId);
    setStories(fresh);
    return fresh.find((story) => story.storyId === playing?.storyId) ?? null;
  }, [refresh, childProfileId, playing]);

  const onDone = useCallback(() => setPlaying(null), []);

  return (
    <div className="min-h-dvh bg-amber-100 select-none">
      <ParentGate
        onUnlock={() => {
          void document.exitFullscreen?.().catch(() => {});
          router.push(exitHref);
        }}
      />
      {playing ? (
        <Player
          key={playing.versionId}
          story={playing}
          record={recordForStory}
          onAudioExpired={onAudioExpired}
          onDone={onDone}
        />
      ) : (
        <ul className="grid grid-cols-2 gap-6 p-6 pt-16 sm:grid-cols-3">
          {stories.map((story) => (
            <li key={story.storyId}>
              <button
                type="button"
                aria-label={story.document.title}
                onClick={() => open(story)}
                className="flex aspect-square w-full items-center justify-center rounded-3xl bg-white shadow-lg active:scale-95"
              >
                <ChoiceIcon icon={coverIcon(story)} size={120} label={story.document.title} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
