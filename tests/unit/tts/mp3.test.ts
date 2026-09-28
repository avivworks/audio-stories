import { describe, expect, it } from "vitest";
import { mp3DurationMs } from "@/infrastructure/tts/mp3";
import { fakeMp3 } from "../../support/fake-mp3";

describe("mp3DurationMs", () => {
  it("adds up the playing time of MPEG-1 Layer III frames", () => {
    // 100 frames × 1152 samples / 44100 Hz ≈ 2612 ms
    expect(mp3DurationMs(fakeMp3(100))).toBe(2612);
  });

  it("skips a leading ID3 tag", () => {
    const tag = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 20, ...new Array(20).fill(0)]);
    const audio = new Uint8Array([...tag, ...fakeMp3(10)]);
    expect(mp3DurationMs(audio)).toBe(Math.round((10 * 1152 * 1000) / 44100));
  });

  it("returns 0 for bytes that contain no frames", () => {
    expect(mp3DurationMs(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]))).toBe(0);
  });
});
