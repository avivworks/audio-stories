"use client";

import { useActionState, useState } from "react";
import { enumerateSelections, playSteps, SHAPES, type Selection } from "@/application/story-view";
import type { StoryDocument } from "@/schemas/story/v1/story";
import { ChoiceIcon } from "@/ui/shared/choice-icon";
import { strings } from "@/ui/strings/en";

type ActionState = { ok?: boolean; message?: string; errors?: string[] };
type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

export interface ReviewActions {
  editSlot: Action;
  regenerate: Action;
  discard: Action;
  approve: Action;
  quickApprove: Action;
}

const t = strings.story;

function Messages({ state }: { state: ActionState }) {
  return (
    <>
      {state.message && <p className="rounded bg-indigo-50 p-3 text-sm">{state.message}</p>}
      {state.errors && state.errors.length > 0 && (
        <ul className="rounded bg-red-50 p-3 text-sm text-red-800">
          {state.errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
    </>
  );
}

function Hidden({ ids }: { ids: Record<string, string> }) {
  return (
    <>
      {Object.entries(ids).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </>
  );
}

function EditableText({
  kind,
  slotKey,
  text,
  ids,
  action,
  editable,
  dir,
}: {
  kind: "segment" | "prompt";
  slotKey: string;
  text: string;
  ids: Record<string, string>;
  action: Action;
  editable: boolean;
  dir: "rtl" | "ltr";
}) {
  const [editing, setEditing] = useState(false);
  const [state, submit, pending] = useActionState(async (prev: ActionState, form: FormData) => {
    const next = await action(prev, form);
    if (next.ok) setEditing(false);
    return next;
  }, {});
  if (!editing) {
    return (
      <div className="flex flex-col gap-1">
        <p dir={dir} className="whitespace-pre-wrap">
          {text}
        </p>
        {editable && (
          <button type="button" onClick={() => setEditing(true)} className="self-start text-sm underline">
            {t.edit}
          </button>
        )}
      </div>
    );
  }
  return (
    <form action={submit} className="flex flex-col gap-2">
      <Hidden ids={{ ...ids, kind, key: slotKey }} />
      <textarea name="text" defaultValue={text} dir={dir} rows={6} className="rounded border px-3 py-2" />
      <div className="flex gap-2">
        <button disabled={pending} className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50">
          {t.save}
        </button>
        <button type="button" onClick={() => setEditing(false)} className="rounded border px-3 py-1">
          {t.cancel}
        </button>
      </div>
      <Messages state={state} />
    </form>
  );
}

function PromptView({ prompt, dir }: { prompt: StoryDocument["prompts"][string]; dir: "rtl" | "ltr" }) {
  return (
    <div className="flex flex-wrap gap-3">
      {prompt.options.map((option) => (
        <span key={option.label} className="flex items-center gap-2 rounded border px-2 py-1" dir={dir}>
          <ChoiceIcon icon={option.icon} size={28} label={option.label} />
          {option.label}
        </span>
      ))}
    </div>
  );
}

export function StoryReview({
  storyId,
  versionId,
  document,
  mode,
  actions,
}: {
  storyId: string;
  versionId: string;
  document: StoryDocument;
  // "review" shows approval controls; "live" only allows changes that create a new version.
  mode: "review" | "live";
  actions: ReviewActions;
}) {
  // When the parent started reading, for the pilot's review-time measure (plan R37).
  const [reviewStartedAt] = useState(() => Date.now());
  const ids = { storyId, versionId };
  const dir = document.language === "he" ? "rtl" : "ltr";
  const shape = SHAPES[document.shape];
  const segment = (key: string) => (
    <EditableText
      kind="segment"
      slotKey={key}
      text={document.segments[key]!.text}
      ids={ids}
      action={actions.editSlot}
      editable
      dir={dir}
    />
  );
  const prompt = (key: string, label: string) => (
    <div className="flex flex-col gap-2 rounded bg-amber-50 p-3">
      <span className="text-sm font-medium">
        {label} · {t.prompt}
      </span>
      <EditableText
        kind="prompt"
        slotKey={key}
        text={document.prompts[key]!.text}
        ids={ids}
        action={actions.editSlot}
        editable
        dir={dir}
      />
      <PromptView prompt={document.prompts[key]!} dir={dir} />
    </div>
  );
  // Two scenes that depend on one prompt, each labelled with the option that leads to it.
  const pair = (a: string, b: string, label: string, promptKey: string) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {[a, b].map((key, index) => {
        const option = document.prompts[promptKey]!.options[index as 0 | 1];
        return (
          <div key={key} className="flex flex-col gap-1 rounded border p-3">
            <span className="flex items-center gap-2 text-sm font-medium">
              {label}:
              <ChoiceIcon icon={option.icon} size={20} label={option.label} />
              <span dir={dir}>{option.label}</span>
            </span>
            {segment(key)}
          </div>
        );
      })}
    </div>
  );
  const shared = (key: string) => (
    <div className="flex flex-col gap-1 rounded border p-3">
      <span className="text-sm font-medium">{t.shared}</span>
      {segment(key)}
    </div>
  );

  const [regenerateState, regenerateSubmit, regenerating] = useActionState(actions.regenerate, {});
  const [approveState, approveSubmit, approving] = useActionState(actions.approve, {});
  const [quickState, quickSubmit] = useActionState(actions.quickApprove, {});
  const [discardState, discardSubmit] = useActionState(actions.discard, {});

  return (
    <div className="flex flex-col gap-6">
      <h2 dir={dir} className="text-xl font-semibold">
        {document.title}
      </h2>
      {shape.id === "linear" ? (
        ["part1", "part2", "part3"].map((key) => <div key={key}>{shared(key)}</div>)
      ) : (
        <>
          {shape.picks.map((pick) => (
            <div key={pick} className="flex flex-col gap-2">
              {prompt(pick, t.pick)}
            </div>
          ))}
          {shared("opening")}
          {shape.picks.map((pick) => (
            <div key={pick}>{pair(`${pick}1`, `${pick}2`, t.pick, pick)}</div>
          ))}
          {shape.segments.some((s) => s.key === "middle") && shared("middle")}
          {prompt("choice", t.choice)}
          {pair("ending1", "ending2", t.ending, "choice")}
        </>
      )}

      <PathPreview document={document} />

      <form action={regenerateSubmit} className="flex flex-col gap-2 rounded border p-3">
        <Hidden ids={ids} />
        <label className="flex flex-col gap-1">
          <span>{t.regenerateNote}</span>
          <textarea name="note" rows={2} maxLength={1000} className="rounded border px-3 py-2" />
        </label>
        <button disabled={regenerating} className="self-start rounded border px-3 py-2 disabled:opacity-50">
          {t.regenerate}
        </button>
        <Messages state={regenerateState} />
      </form>

      {mode === "review" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <form action={approveSubmit}>
              <Hidden ids={{ ...ids, reviewStartedAt: String(reviewStartedAt) }} />
              <button
                disabled={approving}
                className="rounded bg-green-600 px-4 py-2 font-medium text-white disabled:opacity-50"
              >
                {t.approve}
              </button>
            </form>
            <form action={quickSubmit}>
              <Hidden ids={ids} />
              <button className="rounded border px-4 py-2">{t.quickApprove}</button>
            </form>
            <form action={discardSubmit}>
              <Hidden ids={ids} />
              <button className="rounded border px-4 py-2 text-red-700">{t.discard}</button>
            </form>
          </div>
          <Messages state={approveState} />
          <Messages state={quickState} />
          <Messages state={discardState} />
        </div>
      )}
    </div>
  );
}

// Lets the parent hear-through (read) any single path the child could take (plan R12).
function PathPreview({ document }: { document: StoryDocument }) {
  const selections = enumerateSelections(document.shape);
  const [index, setIndex] = useState(0);
  const selection: Selection = selections[index] ?? selections[0]!;
  const describe = (s: Selection) =>
    [
      ...Object.entries(s.picks).map(([key, option]) => document.prompts[key]!.options[option].label),
      ...(s.choice !== undefined ? [document.prompts.choice!.options[s.choice].label] : []),
    ].join(" → ") || "—";
  const dir = document.language === "he" ? "rtl" : "ltr";
  return (
    <details className="rounded border p-3">
      <summary className="cursor-pointer font-medium">{t.preview}</summary>
      {selections.length > 1 && (
        <select
          aria-label={t.preview}
          value={index}
          onChange={(event) => setIndex(Number(event.target.value))}
          className="my-2 rounded border px-2 py-1"
        >
          {selections.map((s, i) => (
            <option key={i} value={i}>
              {describe(s)}
            </option>
          ))}
        </select>
      )}
      <ol className="flex flex-col gap-2" dir={dir}>
        {playSteps(document.shape, selection).map((step) => (
          <li
            key={`${step.kind}-${step.key}`}
            className={step.kind === "prompt" ? "italic text-amber-900" : ""}
          >
            {step.kind === "segment" ? document.segments[step.key]!.text : document.prompts[step.key]!.text}
          </li>
        ))}
      </ol>
    </details>
  );
}
