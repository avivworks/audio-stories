"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import type { PlayableStory } from "@/application/child-library";
import { ChoiceIcon } from "@/ui/shared/choice-icon";
import { advance, pathSignature, startPlayer } from "./player-machine";

// How long the buttons wait after a prompt before it is repeated once (plan R33).
const NO_TAP_MS = 8000;

// Starts a clip from the beginning on the shared audio element; resolves false if the browser
// needs a tap first (autoplay rules).
async function startClip(element: HTMLAudioElement, url: string): Promise<boolean> {
  if (element.src !== url) element.src = url;
  element.currentTime = 0;
  try {
    await element.play();
    return true;
  } catch {
    return false;
  }
}

type RecordEvent = (event: {
  type: string;
  properties?: { [key: string]: string | number | boolean | null };
}) => void;

export function Player({
  story,
  record,
  onAudioExpired,
  onDone,
}: {
  story: PlayableStory;
  record: RecordEvent;
  onAudioExpired: () => Promise<PlayableStory | null>;
  onDone: () => void;
}) {
  const [state, dispatch] = useReducer(advance, story.document.shape, startPlayer);
  const [audioUrls, setAudioUrls] = useState(story.audio);
  const [needsTap, setNeedsTap] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  // performance.now() when the choice buttons appeared, to time the child's tap.
  const waitingSince = useRef<number>(0);
  const refreshed = useRef(false);
  const dir = story.document.language === "he" ? "rtl" : "ltr";

  // One audio element for every clip, so iOS keeps playing after the first tap (plan KTD8).
  const current = state.current;
  const currentUrl = current ? audioUrls[current.key] : undefined;
  // Each start supersedes the last one; a superseded play() rejects, and its late result must not
  // bring back the tap overlay over audio that a newer start got playing.
  const latestStart = useRef(0);
  const play = (url: string) => {
    if (!audio.current) return;
    const attempt = ++latestStart.current;
    void startClip(audio.current, url).then((played) => {
      if (attempt === latestStart.current) setNeedsTap(!played);
    });
  };
  useEffect(() => {
    if (currentUrl) play(currentUrl);
  }, [current, currentUrl]);

  const replay = () => {
    if (currentUrl) play(currentUrl);
  };

  // While the choice buttons show, repeat the prompt once if nothing is tapped.
  useEffect(() => {
    if (!state.awaiting) return;
    waitingSince.current = performance.now();
    const timer = setTimeout(() => {
      if (state.repeats === 0) record({ type: "prompt_unanswered", properties: { prompt: state.awaiting } });
      dispatch({ type: "no_tap_timeout" });
    }, NO_TAP_MS);
    return () => clearTimeout(timer);
  }, [state.awaiting, state.repeats, record]);

  useEffect(() => {
    if (state.done) {
      record({
        type: "play_completed",
        properties: { path: pathSignature(state), shape: story.document.shape },
      });
      onDone();
    }
  }, [state, story.document.shape, record, onDone]);

  // Interrupted playback resumes at the start of the current clip (plan R25).
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) audio.current?.pause();
      else if (state.current) setNeedsTap(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [state]);

  const onError = async () => {
    if (refreshed.current) return;
    refreshed.current = true;
    const fresh = await onAudioExpired();
    if (fresh) setAudioUrls(fresh.audio);
  };

  const choose = (option: 0 | 1, tappedAt: number) => {
    if (!state.awaiting) return;
    const properties = { option, ms: Math.round(tappedAt - waitingSince.current) };
    record(
      state.awaiting === "choice"
        ? { type: "choice_made", properties }
        : { type: "pick_made", properties: { ...properties, pick: state.awaiting } },
    );
    dispatch({ type: "tapped", option });
  };

  const prompt = state.awaiting ? story.document.prompts[state.awaiting] : null;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 p-6">
      <audio ref={audio} onEnded={() => dispatch({ type: "audio_ended" })} onError={onError} preload="auto" />
      {needsTap && (
        <button
          type="button"
          aria-label="Play"
          onClick={replay}
          className="flex h-40 w-40 items-center justify-center rounded-full bg-green-500 text-7xl text-white shadow-lg"
        >
          ▶
        </button>
      )}
      {prompt && (
        <div className="flex w-full max-w-2xl justify-center gap-6" dir={dir}>
          {prompt.options.map((option, index) => (
            <button
              key={option.label}
              type="button"
              aria-label={option.label}
              onClick={(event) => choose(index as 0 | 1, event.timeStamp)}
              className="flex aspect-square w-full max-w-64 items-center justify-center rounded-3xl bg-white shadow-lg active:scale-95"
            >
              <ChoiceIcon icon={option.icon} size={160} label={option.label} />
            </button>
          ))}
        </div>
      )}
      {!prompt && !needsTap && state.current && (
        <div aria-label="Listening" className="h-24 w-24 animate-pulse rounded-full bg-amber-300" />
      )}
    </div>
  );
}
