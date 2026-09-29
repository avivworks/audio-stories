import type { Language } from "@/schemas/story/v1/story";
import type { VoiceSpec } from "./narration-synthesizer";

export interface BenchmarkPassage {
  id: string;
  focus: string;
  text: string;
}

export interface BenchmarkClip {
  id: string;
  language: Language;
  passageId: string;
  voice: VoiceSpec;
  storagePath: string;
  durationMs: number;
}

// The five criteria the Product Owner asked for (plan R40).
export interface BenchmarkRating {
  naturalness: number;
  pronunciation: number;
  followed: "yes" | "partly" | "no";
  pleasant: number;
  namesAndDialogue: number;
  notes: string;
}

export interface BenchmarkRepository {
  saveClip(clip: Omit<BenchmarkClip, "id">): Promise<void>;
  listClips(language: Language): Promise<BenchmarkClip[]>;
  createSession(language: Language, childAge: number | null): Promise<string>;
  getSession(sessionId: string): Promise<{ id: string; language: Language } | null>;
  rate(sessionId: string, clipId: string, rating: BenchmarkRating): Promise<void>;
  ratedClipIds(sessionId: string): Promise<string[]>;
}
