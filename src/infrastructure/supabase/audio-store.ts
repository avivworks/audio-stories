import type { AudioStore } from "@/interfaces/audio-store";
import type { Db } from "./client";

const BUCKET = "story-audio";

// Writes need the service client; signed URLs are made for whoever may read the path.
export class SupabaseAudioStore implements AudioStore {
  constructor(private readonly db: Db) {}

  async put(path: string, audio: Uint8Array, mimeType: string) {
    const { error } = await this.db.storage
      .from(BUCKET)
      .upload(path, new Blob([audio.slice()], { type: mimeType }), { contentType: mimeType, upsert: true });
    if (error) throw new Error(`Could not store audio at ${path}: ${error.message}`);
  }

  async signedUrl(path: string, expiresInSeconds: number) {
    const { data, error } = await this.db.storage.from(BUCKET).createSignedUrl(path, expiresInSeconds);
    if (error) throw new Error(`Could not sign ${path}: ${error.message}`);
    return data.signedUrl;
  }
}
