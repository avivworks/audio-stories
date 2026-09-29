import type { PilotEvent, PilotEvents } from "@/interfaces/pilot-events";
import type { Json } from "./database.types";
import type { Db } from "./client";

// Records events as the signed-in parent; failures never break the parent's or child's flow.
export class SupabasePilotEvents implements PilotEvents {
  constructor(private readonly db: Db) {}

  async record(event: PilotEvent) {
    const { error } = await this.db.from("pilot_events").insert({
      event_type: event.type,
      child_profile_id: event.childProfileId ?? null,
      story_id: event.storyId ?? null,
      version_id: event.versionId ?? null,
      properties: (event.properties ?? {}) as Json,
    });
    if (error) console.error(`Could not record pilot event ${event.type}: ${error.message}`);
  }
}
