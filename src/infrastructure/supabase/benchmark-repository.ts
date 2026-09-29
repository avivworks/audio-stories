import type { BenchmarkClip, BenchmarkRating, BenchmarkRepository } from "@/interfaces/benchmark";
import type { Language } from "@/schemas/story/v1/story";
import type { Db } from "./client";

export class SupabaseBenchmarkRepository implements BenchmarkRepository {
  constructor(private readonly db: Db) {}

  async saveClip(clip: Omit<BenchmarkClip, "id">) {
    const { error } = await this.db.from("benchmark_clips").upsert(
      {
        language: clip.language,
        passage_id: clip.passageId,
        provider: clip.voice.provider,
        voice: clip.voice.voiceId,
        model: clip.voice.model ?? null,
        storage_path: clip.storagePath,
        duration_ms: clip.durationMs,
      },
      { onConflict: "passage_id,provider,voice,model" },
    );
    if (error) throw new Error(`Could not save benchmark clip: ${error.message}`);
  }

  async listClips(language: Language): Promise<BenchmarkClip[]> {
    const { data, error } = await this.db.from("benchmark_clips").select("*").eq("language", language);
    if (error) throw new Error(`Could not list benchmark clips: ${error.message}`);
    return data.map((row) => ({
      id: row.id,
      language: row.language as Language,
      passageId: row.passage_id,
      voice: {
        provider: row.provider as BenchmarkClip["voice"]["provider"],
        voiceId: row.voice,
        ...(row.model ? { model: row.model } : {}),
      },
      storagePath: row.storage_path,
      durationMs: row.duration_ms,
    }));
  }

  async createSession(language: Language, childAge: number | null) {
    const { data, error } = await this.db
      .from("benchmark_sessions")
      .insert({ language, child_age: childAge })
      .select("id")
      .single();
    if (error) throw new Error(`Could not start benchmark session: ${error.message}`);
    return data.id;
  }

  async getSession(sessionId: string) {
    const { data } = await this.db
      .from("benchmark_sessions")
      .select("id, language")
      .eq("id", sessionId)
      .maybeSingle();
    return data ? { id: data.id, language: data.language as Language } : null;
  }

  async rate(sessionId: string, clipId: string, rating: BenchmarkRating) {
    const { error } = await this.db.from("benchmark_ratings").upsert({
      session_id: sessionId,
      clip_id: clipId,
      naturalness: rating.naturalness,
      pronunciation: rating.pronunciation,
      followed: rating.followed,
      pleasant: rating.pleasant,
      names_and_dialogue: rating.namesAndDialogue,
      notes: rating.notes,
    });
    if (error) throw new Error(`Could not save rating: ${error.message}`);
  }

  async ratedClipIds(sessionId: string) {
    const { data, error } = await this.db
      .from("benchmark_ratings")
      .select("clip_id")
      .eq("session_id", sessionId);
    if (error) throw new Error(`Could not read ratings: ${error.message}`);
    return data.map((row) => row.clip_id);
  }
}
