"use client";

import { useActionState } from "react";
import { SHAPE_IDS } from "@/schemas/story/v1/story";
import { strings } from "@/ui/strings/en";

type Action = (prev: { errors: string[] }, form: FormData) => Promise<{ errors: string[] }>;

export function NewStoryForm({
  childProfileId,
  defaultPreferences,
  action,
  title,
}: {
  // Omitted for baseline stories, which belong to no child.
  childProfileId?: string;
  defaultPreferences: string;
  action: Action;
  title?: string;
}) {
  const [state, submit, pending] = useActionState(action, { errors: [] });
  const t = strings.child;
  return (
    <form action={submit} className="flex flex-col gap-4 rounded border p-4">
      <h2 className="text-lg font-medium">{title ?? t.newStory}</h2>
      {childProfileId && <input type="hidden" name="childProfileId" value={childProfileId} />}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1">{t.shape}</legend>
        {SHAPE_IDS.map((shape, index) => (
          <label key={shape} className="flex items-start gap-2 rounded border p-2">
            <input type="radio" name="shape" value={shape} defaultChecked={index === 1} className="mt-1" />
            <span>
              <span className="font-medium">{strings.shapes[shape].name}</span>
              <span className="block text-sm text-gray-600">{strings.shapes[shape].description}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1">
        <span>{t.language}</span>
        <select name="language" defaultValue="en" className="rounded border px-3 py-2">
          <option value="en">{strings.languages.en}</option>
          <option value="he">{strings.languages.he}</option>
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span>{t.world}</span>
        <textarea name="world" required maxLength={1000} rows={2} className="rounded border px-3 py-2" />
        <span className="text-sm text-gray-600">{t.worldHint}</span>
      </label>
      <label className="flex flex-col gap-1">
        <span>{t.characters}</span>
        <textarea name="characters" required maxLength={1000} rows={2} className="rounded border px-3 py-2" />
        <span className="text-sm text-gray-600">{t.charactersHint}</span>
      </label>
      <label className="flex flex-col gap-1">
        <span>{t.preferences}</span>
        <textarea
          name="preferences"
          maxLength={500}
          rows={2}
          defaultValue={defaultPreferences}
          className="rounded border px-3 py-2"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span>{t.contentRules}</span>
        <textarea name="contentRules" maxLength={1000} rows={2} className="rounded border px-3 py-2" />
        <span className="text-sm text-gray-600">{t.contentRulesHint}</span>
      </label>
      <button
        disabled={pending}
        className="rounded bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        {t.create}
      </button>
      {state.errors.length > 0 && (
        <ul className="text-sm text-red-700">
          {state.errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
    </form>
  );
}
