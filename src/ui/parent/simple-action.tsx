"use client";

import { useActionState } from "react";

type Action = (prev: { errors?: string[] }, form: FormData) => Promise<{ errors?: string[] }>;

// A one-button form for a server action, with its error messages.
export function SimpleAction({
  action,
  ids,
  label,
  tone = "neutral",
}: {
  action: Action;
  ids: Record<string, string>;
  label: string;
  tone?: "neutral" | "danger";
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="flex flex-col gap-1">
      {Object.entries(ids).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        disabled={pending}
        className={`self-start rounded border px-3 py-2 disabled:opacity-50 ${tone === "danger" ? "text-red-700" : ""}`}
      >
        {label}
      </button>
      {state.errors?.map((error) => (
        <p key={error} className="text-sm text-red-700">
          {error}
        </p>
      ))}
    </form>
  );
}
