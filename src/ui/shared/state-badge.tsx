import type { VersionState } from "@/application/story-view";
import { strings } from "@/ui/strings/en";

const TONE: Record<VersionState, string> = {
  generating: "bg-amber-100 text-amber-900",
  failed: "bg-red-100 text-red-900",
  in_review: "bg-indigo-100 text-indigo-900",
  discarded: "bg-gray-100 text-gray-700",
  approved: "bg-amber-100 text-amber-900",
  narrating: "bg-amber-100 text-amber-900",
  narration_failed: "bg-red-100 text-red-900",
  published: "bg-green-100 text-green-900",
  removed: "bg-gray-100 text-gray-700",
};

export function StateBadge({ state }: { state: VersionState }) {
  return <span className={`rounded-full px-2 py-0.5 text-sm ${TONE[state]}`}>{strings.states[state]}</span>;
}
