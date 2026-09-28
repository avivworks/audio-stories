import { describe, expect, it } from "vitest";
import { editTarget, transition, type VersionState } from "@/domain/story/lifecycle";

const next = (state: VersionState, event: Parameters<typeof transition>[1]) => {
  const result = transition(state, event);
  return result.ok ? result.value : `error:${result.error.code}`;
};

describe("transition", () => {
  it("follows the happy path from generation to publication", () => {
    expect(next("generating", "generation_succeeded")).toBe("in_review");
    expect(next("in_review", "approve")).toBe("approved");
    expect(next("approved", "narration_started")).toBe("narrating");
    expect(next("narrating", "narration_completed")).toBe("published");
    expect(next("published", "remove")).toBe("removed");
  });

  it("supports failure and retry for generation and narration", () => {
    expect(next("generating", "generation_failed")).toBe("failed");
    expect(next("failed", "retry")).toBe("generating");
    expect(next("narrating", "narration_failed")).toBe("narration_failed");
    expect(next("narration_failed", "retry")).toBe("narrating");
  });

  it("lets a parent regenerate or discard a draft in review", () => {
    expect(next("in_review", "regenerate")).toBe("generating");
    expect(next("in_review", "discard")).toBe("discarded");
  });

  it("rejects approving a version that is still generating", () => {
    expect(next("generating", "approve")).toBe("error:illegal_transition");
  });

  it("rejects approving a published version", () => {
    expect(next("published", "approve")).toBe("error:illegal_transition");
  });

  it("treats removed and discarded as final", () => {
    expect(next("removed", "retry")).toBe("error:illegal_transition");
    expect(next("discarded", "approve")).toBe("error:illegal_transition");
  });
});

describe("editTarget", () => {
  it("edits a draft in review in place", () => {
    expect(editTarget("in_review")).toEqual({ ok: true, value: "same_version" });
  });

  it.each(["approved", "narrating", "narration_failed", "published"] as const)(
    "creates a new version when editing a %s version",
    (state) => {
      expect(editTarget(state)).toEqual({ ok: true, value: "new_version" });
    },
  );

  it.each(["generating", "failed", "discarded", "removed"] as const)(
    "refuses to edit a %s version",
    (state) => {
      const result = editTarget(state);
      expect(result.ok).toBe(false);
    },
  );
});
