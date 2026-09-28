"use client";

import { useRef, useState } from "react";

const HOLD_MS = 2000;

// Leaving child mode needs a long press, then a simple sum a young child can't answer (plan R22, AE6).
export function ParentGate({ onUnlock }: { onUnlock: () => void }) {
  const [asking, setAsking] = useState<{ a: number; b: number } | null>(null);
  const [answer, setAnswer] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startHold = () => {
    timer.current = setTimeout(() => {
      setAsking({ a: 3 + Math.floor(Math.random() * 6), b: 4 + Math.floor(Math.random() * 5) });
    }, HOLD_MS);
  };
  const cancelHold = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  if (!asking) {
    return (
      <button
        type="button"
        aria-label="Parents: hold to exit"
        onPointerDown={startHold}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onContextMenu={(event) => event.preventDefault()}
        className="fixed top-3 right-3 z-20 h-10 w-10 rounded-full bg-white/60 text-lg select-none"
      >
        🔒
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Parent check"
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-6"
    >
      <form
        className="flex w-full max-w-xs flex-col gap-3 rounded-lg bg-white p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (Number(answer) === asking.a + asking.b) onUnlock();
          else setAsking(null);
        }}
      >
        <label className="flex flex-col gap-2 text-lg">
          <span>
            Parents: what is {asking.a} + {asking.b}?
          </span>
          <input
            inputMode="numeric"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            className="rounded border px-3 py-2"
            autoFocus
          />
        </label>
        <div className="flex gap-2">
          <button className="rounded bg-indigo-600 px-4 py-2 text-white">Exit child mode</button>
          <button type="button" onClick={() => setAsking(null)} className="rounded border px-4 py-2">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
