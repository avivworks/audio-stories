import { err, ok, type BusinessError, type Result } from "@/domain/shared/result";

export type VersionState =
  | "generating"
  | "failed"
  | "in_review"
  | "discarded"
  | "approved"
  | "narrating"
  | "narration_failed"
  | "published"
  | "removed";

export type VersionEvent =
  | "generation_succeeded"
  | "generation_failed"
  | "retry"
  | "regenerate"
  | "discard"
  | "approve"
  | "narration_started"
  | "narration_completed"
  | "narration_failed"
  | "remove";

// Story version lifecycle from the plan's Product Contract diagram.
const TRANSITIONS: Record<VersionState, Partial<Record<VersionEvent, VersionState>>> = {
  generating: { generation_succeeded: "in_review", generation_failed: "failed" },
  failed: { retry: "generating" },
  in_review: { approve: "approved", regenerate: "generating", discard: "discarded" },
  discarded: {},
  approved: { narration_started: "narrating" },
  narrating: { narration_completed: "published", narration_failed: "narration_failed" },
  narration_failed: { retry: "narrating" },
  published: { remove: "removed" },
  removed: {},
};

export function transition(state: VersionState, event: VersionEvent): Result<VersionState, BusinessError> {
  const target = TRANSITIONS[state][event];
  if (!target) {
    return err({
      kind: "business",
      code: "illegal_transition",
      message: `Cannot ${event} a ${state} version`,
    });
  }
  return ok(target);
}

// Where a parent's edit lands: drafts change in place; approved or later versions spawn a new draft (plan R14).
export function editTarget(state: VersionState): Result<"same_version" | "new_version", BusinessError> {
  if (state === "in_review") return ok("same_version");
  if (
    state === "approved" ||
    state === "narrating" ||
    state === "narration_failed" ||
    state === "published"
  ) {
    return ok("new_version");
  }
  return err({ kind: "business", code: "not_editable", message: `A ${state} version cannot be edited` });
}
