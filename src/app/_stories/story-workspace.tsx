import Link from "next/link";
import { notFound } from "next/navigation";
import { narratedSlots } from "@/application/narration/narration";
import { SupabaseNarrationRepository } from "@/infrastructure/supabase/narration-repository";
import { SupabaseStoryRepository } from "@/infrastructure/supabase/story-repository";
import { NarrationPanel } from "@/ui/parent/narration-panel";
import { SimpleAction } from "@/ui/parent/simple-action";
import { StoryReview } from "@/ui/parent/story-review";
import { AutoRefresh } from "@/ui/shared/auto-refresh";
import { StateBadge } from "@/ui/shared/state-badge";
import { strings } from "@/ui/strings/en";
import { requireConsentedParent } from "../_server/session";
import {
  approveAction,
  discardAction,
  editSlotAction,
  quickApproveAction,
  regenerateAction,
  removeAction,
  retryGenerationAction,
  retryNarrationAction,
  uploadRecordingAction,
} from "./actions";

const t = strings.story;
const reviewActions = {
  editSlot: editSlotAction,
  regenerate: regenerateAction,
  discard: discardAction,
  approve: approveAction,
  quickApprove: quickApproveAction,
};

// The story page for both parents (their own stories) and the operator (baseline stories).
export async function StoryWorkspace({ storyId, baseline }: { storyId: string; baseline: boolean }) {
  const { db } = await requireConsentedParent();
  const stories = new SupabaseStoryRepository(db);
  const story = await stories.getStory(storyId);
  if (!story || story.isBaseline !== baseline) notFound();
  // After a discarded draft, the live version is the one to show, so the parent can still edit or
  // remove it.
  const shownId =
    story.latest.state === "discarded" && story.publishedVersionId
      ? story.publishedVersionId
      : story.latest.versionId;
  const read = await stories.getVersion(shownId);
  if (!read.ok) notFound();
  const version = read.value;
  const ids = { storyId, versionId: version.id };
  const olderVersionLive = story.publishedVersionId !== null && story.publishedVersionId !== version.id;

  let body: React.ReactNode = null;
  switch (version.state) {
    case "generating":
      body = (
        <>
          <p>{t.generating}</p>
          <AutoRefresh />
        </>
      );
      break;
    case "failed": {
      const failure = version.failure as { message?: string; reasons?: string[] } | null;
      body = (
        <div className="flex flex-col gap-3">
          <p>{t.failed}</p>
          {failure?.message && <p className="text-sm text-gray-700">{failure.message}</p>}
          {failure?.reasons && failure.reasons.length > 0 && (
            <ul className="list-disc pl-6 text-sm">
              {failure.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}
          <SimpleAction action={retryGenerationAction} ids={ids} label={t.retry} />
        </div>
      );
      break;
    }
    case "in_review":
      body = version.document && (
        <>
          <p>{t.reviewIntro}</p>
          <StoryReview
            storyId={storyId}
            versionId={version.id}
            document={version.document}
            mode="review"
            actions={reviewActions}
          />
        </>
      );
      break;
    case "approved":
    case "narrating":
    case "narration_failed": {
      const assets = new Map(
        (await new SupabaseNarrationRepository(db).list(version.id)).map((a) => [a.slotKey, a]),
      );
      const slots = version.document
        ? narratedSlots(version.document).map((slot) => ({
            key: slot.key,
            label: `${slot.kind === "prompt" ? t.prompt : ""} ${slot.key}`.trim(),
            status: assets.get(slot.key)?.status ?? "pending",
            error: assets.get(slot.key)?.error ?? null,
          }))
        : [];
      body = (
        <>
          <NarrationPanel
            storyId={storyId}
            versionId={version.id}
            slots={slots}
            failed={version.state === "narration_failed"}
            actions={{ upload: uploadRecordingAction, retry: retryNarrationAction }}
          />
          {version.state !== "narration_failed" && <AutoRefresh />}
        </>
      );
      break;
    }
    case "published":
      body = story.removedAt ? (
        <p>{t.removed}</p>
      ) : (
        <div className="flex flex-col gap-4">
          <p>{t.published}</p>
          <SimpleAction action={removeAction} ids={ids} label={t.remove} tone="danger" />
          <p className="text-sm text-gray-600">{t.changeHint}</p>
          {version.document && (
            <StoryReview
              storyId={storyId}
              versionId={version.id}
              document={version.document}
              mode="live"
              actions={reviewActions}
            />
          )}
        </div>
      );
      break;
    case "discarded":
      body = <p>{t.discarded}</p>;
      break;
    case "removed":
      body = <p>{t.removed}</p>;
      break;
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-6">
      <Link
        href={story.childProfileId ? `/parent/children/${story.childProfileId}` : "/operator"}
        className="text-sm underline"
      >
        {strings.parent.back}
      </Link>
      <div className="flex items-center gap-3">
        <StateBadge state={version.state} />
        <span className="text-sm text-gray-600">v{version.versionNumber}</span>
      </div>
      {olderVersionLive && !story.removedAt && (
        <div className="flex flex-col gap-2 rounded bg-green-50 p-3">
          <p className="text-sm">{t.liveVersion}</p>
          <SimpleAction action={removeAction} ids={ids} label={t.remove} tone="danger" />
        </div>
      )}
      {body}
    </main>
  );
}
