"use client";

import { useActionState } from "react";
import { strings } from "@/ui/strings/en";

type ActionState = { ok?: boolean; errors?: string[] };
type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

export interface SlotStatus {
  key: string;
  label: string;
  status: "pending" | "ready" | "failed";
  error: string | null;
}

const ICON: Record<SlotStatus["status"], string> = { pending: "…", ready: "✓", failed: "!" };

function UploadForm({
  ids,
  slotKey,
  action,
}: {
  ids: Record<string, string>;
  slotKey: string;
  action: Action;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="flex flex-wrap items-center gap-2">
      {Object.entries({ ...ids, key: slotKey }).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <input
        type="file"
        name="recording"
        accept="audio/mpeg,.mp3"
        aria-label={`${strings.story.upload} ${slotKey}`}
      />
      <button disabled={pending} className="rounded border px-2 py-1 text-sm disabled:opacity-50">
        {strings.story.upload}
      </button>
      {state.errors?.map((error) => (
        <span key={error} className="text-sm text-red-700">
          {error}
        </span>
      ))}
    </form>
  );
}

export function NarrationPanel({
  storyId,
  versionId,
  slots,
  failed,
  actions,
}: {
  storyId: string;
  versionId: string;
  slots: SlotStatus[];
  failed: boolean;
  actions: { upload: Action; retry: Action };
}) {
  const ids = { storyId, versionId };
  const [retryState, retrySubmit, retrying] = useActionState(actions.retry, {});
  return (
    <div className="flex flex-col gap-3">
      <p>{failed ? strings.story.narrationFailed : strings.story.narrating}</p>
      <ul className="flex flex-col gap-2">
        {slots.map((slot) => (
          <li key={slot.key} className="flex flex-col gap-1 rounded border p-2">
            <span>
              <span aria-hidden className="inline-block w-5">
                {ICON[slot.status]}
              </span>
              {slot.label}
            </span>
            {slot.status === "failed" && (
              <>
                {slot.error && <span className="text-sm text-red-700">{slot.error}</span>}
                <UploadForm ids={ids} slotKey={slot.key} action={actions.upload} />
              </>
            )}
          </li>
        ))}
      </ul>
      {failed && (
        <form action={retrySubmit}>
          {Object.entries(ids).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <button disabled={retrying} className="rounded border px-3 py-2 disabled:opacity-50">
            {strings.story.retryNarration}
          </button>
          {retryState.errors?.map((error) => (
            <p key={error} className="text-sm text-red-700">
              {error}
            </p>
          ))}
        </form>
      )}
    </div>
  );
}
