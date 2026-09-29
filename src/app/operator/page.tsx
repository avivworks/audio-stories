import Link from "next/link";
import { SupabaseStoryRepository } from "@/infrastructure/supabase/story-repository";
import { NewStoryForm } from "@/ui/parent/new-story-form";
import { StateBadge } from "@/ui/shared/state-badge";
import { strings } from "@/ui/strings/en";
import { requireOperator } from "../_server/session";
import { createBaselineAction } from "./actions";

export default async function OperatorHome() {
  const { db } = await requireOperator();
  const baselines = await new SupabaseStoryRepository(db).listBaselines({ includeUnpublished: true });
  const hasEnglish = baselines.some((s) => s.publishedVersionId && s.latest.language === "en");
  const t = strings.operator;
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t.baselines}</h1>
      <p>{t.baselinesIntro}</p>
      {!hasEnglish && <p className="rounded bg-amber-100 p-3 text-sm">{t.noEnglishBaseline}</p>}
      <ul className="flex flex-col gap-2">
        {baselines.map((story) => (
          <li key={story.storyId}>
            <Link
              href={`/operator/stories/${story.storyId}`}
              className="flex items-center justify-between gap-2 rounded border p-3 hover:bg-gray-50"
            >
              <span dir={story.latest.language === "he" ? "rtl" : "ltr"}>
                {story.latest.title ?? strings.child.untitled} · {strings.languages[story.latest.language]}
              </span>
              <StateBadge state={story.latest.state} />
            </Link>
          </li>
        ))}
      </ul>
      <NewStoryForm defaultPreferences="" action={createBaselineAction} title={t.newBaseline} />
    </main>
  );
}
