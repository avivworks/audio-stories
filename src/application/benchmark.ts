import type { BenchmarkClip, BenchmarkPassage, BenchmarkRepository } from "@/interfaces/benchmark";
import type { VoiceSampler, VoiceSpec } from "@/interfaces/narration-synthesizer";
import type { Language } from "@/schemas/story/v1/story";

export interface BenchmarkDeps {
  sampler: VoiceSampler;
  store: { put(path: string, audio: Uint8Array, mimeType: string): Promise<void> };
  clips: BenchmarkRepository;
}

const safe = (value: string) => value.replace(/[^A-Za-z0-9._-]/g, "_");

export const benchmarkPath = (language: Language, passageId: string, voice: VoiceSpec) =>
  `${language}/${safe(passageId)}/${voice.provider}-${safe(voice.voiceId)}${voice.model ? `-${safe(voice.model)}` : ""}.mp3`;

// Renders every passage with every candidate voice (plan R40). Failures are reported, not fatal.
export async function generateBenchmarkClips(
  language: Language,
  passages: BenchmarkPassage[],
  voices: VoiceSpec[],
  deps: BenchmarkDeps,
): Promise<{ created: number; failures: string[] }> {
  let created = 0;
  const failures: string[] = [];
  for (const passage of passages) {
    for (const voice of voices) {
      const spoken = await deps.sampler.speakWith(passage.text, language, voice);
      if (!spoken.ok) {
        failures.push(`${passage.id} / ${voice.provider}:${voice.voiceId}: ${spoken.error.message}`);
        continue;
      }
      const storagePath = benchmarkPath(language, passage.id, voice);
      await deps.store.put(storagePath, spoken.value.audio, spoken.value.mimeType);
      await deps.clips.saveClip({
        language,
        passageId: passage.id,
        voice,
        storagePath,
        durationMs: spoken.value.durationMs,
      });
      created++;
    }
  }
  return { created, failures };
}

// A listening order that is stable for one session and different between sessions, so position
// effects average out and providers cannot be guessed from order.
export function sessionOrder<T extends Pick<BenchmarkClip, "id">>(sessionId: string, clips: T[]): T[] {
  const score = (clipId: string) => {
    let hash = 2166136261;
    for (const char of `${sessionId}:${clipId}`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    return hash >>> 0;
  };
  return [...clips].sort((a, b) => score(a.id) - score(b.id));
}
