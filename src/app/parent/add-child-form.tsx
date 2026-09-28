"use client";

import { useActionState } from "react";
import { strings } from "@/ui/strings/en";
import { addChild, type AddChildState } from "./actions";

export function AddChildForm() {
  const [state, action, pending] = useActionState<AddChildState, FormData>(addChild, { errors: [] });
  return (
    <form action={action} className="flex flex-col gap-3 rounded border p-4">
      <h2 className="text-lg font-medium">{strings.parent.addChild}</h2>
      <label className="flex flex-col gap-1">
        <span>{strings.parent.nickname}</span>
        <input name="nickname" required maxLength={40} className="rounded border px-3 py-2" />
      </label>
      <label className="flex flex-col gap-1">
        <span>{strings.parent.age}</span>
        <select name="ageYears" required defaultValue="4" className="rounded border px-3 py-2">
          {[3, 4, 5, 6].map((age) => (
            <option key={age} value={age}>
              {age}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span>{strings.parent.preferences}</span>
        <textarea name="preferences" maxLength={500} rows={2} className="rounded border px-3 py-2" />
        <span className="text-sm text-gray-600">{strings.parent.preferencesHint}</span>
      </label>
      <button
        disabled={pending}
        className="rounded bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        {strings.parent.create}
      </button>
      {state.errors.length > 0 && (
        <ul role="alert" className="text-sm text-red-700">
          {state.errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
    </form>
  );
}
