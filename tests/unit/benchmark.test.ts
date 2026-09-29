import { describe, expect, it } from "vitest";
import { benchmarkPath, sessionOrder } from "@/application/benchmark";

const clips = Array.from({ length: 12 }, (_, i) => ({ id: `clip-${i}` }));

describe("benchmark listening order", () => {
  it("is the same every time for one session", () => {
    expect(sessionOrder("session-1", clips)).toEqual(sessionOrder("session-1", clips));
  });

  it("differs between sessions and keeps every clip", () => {
    const a = sessionOrder("session-1", clips).map((c) => c.id);
    const b = sessionOrder("session-2", clips).map((c) => c.id);
    expect(a).not.toEqual(b);
    expect([...a].sort()).toEqual(clips.map((c) => c.id).sort());
  });
});

describe("benchmark audio paths", () => {
  it("keeps provider, voice and model apart and safe for storage", () => {
    expect(
      benchmarkPath("he", "he-names", { provider: "elevenlabs", voiceId: "abc/1", model: "eleven_v4" }),
    ).toBe("he/he-names/elevenlabs-abc_1-eleven_v4.mp3");
    expect(benchmarkPath("en", "en-choice", { provider: "google", voiceId: "en-US-Chirp3-HD-A" })).toBe(
      "en/en-choice/google-en-US-Chirp3-HD-A.mp3",
    );
  });
});
