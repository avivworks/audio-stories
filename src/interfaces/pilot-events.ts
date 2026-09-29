// Pilot measurement events (plan R37). Structural references only: never story text.
export type PilotEventType =
  | "story_created"
  | "review_opened"
  | "segment_edited"
  | "regenerated"
  | "discarded"
  | "quick_approve_tapped"
  | "approved"
  | "recording_uploaded"
  | "story_removed"
  | "baseline_added"
  | "child_mode_entered"
  | "play_started"
  | "play_completed"
  | "pick_made"
  | "choice_made"
  | "prompt_unanswered";

export interface PilotEvent {
  type: PilotEventType;
  childProfileId?: string | null;
  storyId?: string | null;
  versionId?: string | null;
  // Small structural facts: shape, slot key, option index, milliseconds. No free text.
  properties?: Record<string, string | number | boolean | null>;
}

export interface PilotEvents {
  record(event: PilotEvent): Promise<void>;
}
