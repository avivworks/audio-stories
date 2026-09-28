import type { NarrationAsset, NarrationRepository } from "@/interfaces/repositories";
import type { Db } from "./client";

export class SupabaseNarrationRepository implements NarrationRepository {
  constructor(private readonly db: Db) {}

  async createPending(versionId: string, slotKeys: string[]) {
    const { error } = await this.db.from("narration_assets").upsert(
      slotKeys.map((slot_key) => ({
        version_id: versionId,
        slot_key,
        source: "generated",
        status: "pending",
      })),
      { onConflict: "version_id,slot_key", ignoreDuplicates: true },
    );
    if (error) throw new Error(`Could not create narration assets: ${error.message}`);
  }

  async list(versionId: string): Promise<NarrationAsset[]> {
    const { data, error } = await this.db.from("narration_assets").select("*").eq("version_id", versionId);
    if (error) throw new Error(`Could not read narration assets: ${error.message}`);
    return data.map((row) => ({
      slotKey: row.slot_key,
      source: row.source as NarrationAsset["source"],
      status: row.status as NarrationAsset["status"],
      storagePath: row.storage_path,
      durationMs: row.duration_ms,
      error: row.error,
    }));
  }

  async markReady(
    versionId: string,
    slotKey: string,
    audio: { source: "generated" | "uploaded"; storagePath: string; durationMs: number },
  ) {
    const { error } = await this.db.from("narration_assets").upsert({
      version_id: versionId,
      slot_key: slotKey,
      source: audio.source,
      status: "ready",
      storage_path: audio.storagePath,
      duration_ms: audio.durationMs,
      error: null,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(`Could not store narration asset: ${error.message}`);
  }

  async markFailed(versionId: string, slotKey: string, message: string) {
    const { error } = await this.db
      .from("narration_assets")
      .update({ status: "failed", error: message, updated_at: new Date().toISOString() })
      .eq("version_id", versionId)
      .eq("slot_key", slotKey);
    if (error) throw new Error(`Could not mark narration failed: ${error.message}`);
  }

  async resetFailed(versionId: string) {
    const { data, error } = await this.db
      .from("narration_assets")
      .update({ status: "pending", error: null, updated_at: new Date().toISOString() })
      .eq("version_id", versionId)
      .eq("status", "failed")
      .select("slot_key");
    if (error) throw new Error(`Could not reset narration: ${error.message}`);
    return data.map((row) => row.slot_key);
  }
}
