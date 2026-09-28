"use client";

import { useActionState } from "react";
import { strings } from "@/ui/strings/en";
import { requestSignInLink, type SignInState } from "./actions";

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(requestSignInLink, {
    status: "idle",
  });
  if (state.status === "sent") return <p role="status">{strings.signIn.sent}</p>;
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span>{strings.signIn.email}</span>
        <input name="email" type="email" required autoComplete="email" className="rounded border px-3 py-2" />
      </label>
      <button
        disabled={pending}
        className="rounded bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        {strings.signIn.submit}
      </button>
      {state.status === "error" && <p role="alert">{strings.signIn.notInvited}</p>}
    </form>
  );
}
