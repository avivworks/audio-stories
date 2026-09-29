import { beforeAll, describe, expect, it } from "vitest";
import type { Json } from "@/infrastructure/supabase/database.types";
import { admin, createChild, createParent, type TestParent } from "./support/supabase";

type Metric = {
  question: string;
  metric: string;
  cohort: string;
  existing_device_user: boolean;
  value: number;
};

describe("pilot metrics (R39)", () => {
  const db = admin();
  let tagged: TestParent;
  let untagged: TestParent;
  let operator: TestParent;
  let rows: Metric[];

  const value = (cohort: string, metric: string) =>
    Number(rows.find((row) => row.cohort === cohort && row.metric === metric)?.value ?? 0);

  beforeAll(async () => {
    // The views aggregate over every family, so start from an empty event log and no tags.
    await db.from("pilot_events").delete().neq("id", 0);
    await db.from("family_tags").delete().neq("tag", "");

    [tagged, untagged, operator] = await Promise.all([
      createParent(),
      createParent(),
      createParent({ operator: true }),
    ]);
    await db.from("family_tags").insert([
      { parent_id: tagged.id, tag: "cohort_english" },
      { parent_id: tagged.id, tag: "existing_device_user" },
    ]);
    const [taggedChild, untaggedChild] = await Promise.all([createChild(tagged), createChild(untagged)]);

    // Play events carry no story id here, so replays group per child, baseline flag and shape.
    const e = (
      parent: TestParent,
      child: string,
      type: string,
      properties: { [key: string]: Json } = {},
    ) => ({
      parent_id: parent.id,
      child_profile_id: child,
      event_type: type,
      properties,
    });
    const baseline = { baseline: true, shape: "linear" };
    const generated = { baseline: false, shape: "shape3" };
    const inserted = await db
      .from("pilot_events")
      .insert([
        e(tagged, taggedChild, "child_mode_entered"),
        e(tagged, taggedChild, "play_started", baseline),
        e(tagged, taggedChild, "play_started", baseline),
        e(tagged, taggedChild, "play_completed", { ...baseline, path: "linear" }),
        e(tagged, taggedChild, "play_completed", { ...generated, path: "A1B1C1" }),
        e(tagged, taggedChild, "play_completed", { ...generated, path: "A2B1C1" }),
        e(tagged, taggedChild, "play_completed", { ...generated, path: "A1B1C1" }),
        e(tagged, taggedChild, "approved", { reviewMs: 60_000, shape: "shape3" }),
        e(tagged, taggedChild, "approved", { reviewMs: 120_000, shape: "shape1" }),
        e(tagged, taggedChild, "quick_approve_tapped"),
        e(tagged, taggedChild, "quick_approve_tapped"),
        e(tagged, taggedChild, "segment_edited", { slot: "opening" }),
        e(tagged, taggedChild, "prompt_unanswered", { prompt: "choice" }),
        e(tagged, taggedChild, "pick_made", { ms: 2000, option: 0 }),
        e(tagged, taggedChild, "choice_made", { ms: 4000, option: 1 }),
        e(untagged, untaggedChild, "play_completed", { baseline: false, shape: "linear", path: "linear" }),
      ]);
    if (inserted.error) throw inserted.error;

    const { data, error } = await operator.db.from("pilot_metrics").select("*");
    if (error) throw error;
    rows = data as Metric[];
  });

  it("answers the category question, including baseline stories", () => {
    expect(value("english", "child_mode_sessions")).toBe(1);
    expect(value("english", "baseline_plays_completed")).toBe(1);
    expect(value("english", "baseline_replays")).toBe(1);
  });

  it("answers the approval question", () => {
    expect(value("english", "approvals")).toBe(2);
    expect(value("english", "median_review_seconds")).toBe(90);
    expect(value("english", "quick_approve_taps")).toBe(2);
    expect(value("english", "parents_tapping_quick_approve")).toBe(1);
    expect(value("english", "edits")).toBe(1);
  });

  it("answers the branching question: linear versus branching, and different-path replays", () => {
    expect(value("english", "branching_plays_completed")).toBe(3);
    expect(value("english", "linear_plays_completed")).toBe(1);
    expect(value("english", "different_path_replays")).toBe(1);
    expect(value("english", "unanswered_prompts")).toBe(1);
    expect(value("english", "median_seconds_to_choose")).toBe(3);
  });

  it("splits by cohort and device-owner tag, keeping untagged families", () => {
    expect(rows.find((row) => row.cohort === "english")?.existing_device_user).toBe(true);
    expect(value("untagged", "linear_plays_completed")).toBe(1);
  });

  it("returns nothing to a parent who is not the operator", async () => {
    const { data } = await tagged.db.from("pilot_metrics").select("*");
    expect(data ?? []).toEqual([]);
  });
});
