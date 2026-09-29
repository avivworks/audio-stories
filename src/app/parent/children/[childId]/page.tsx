import Link from "next/link";
import { notFound } from "next/navigation";
import { SupabaseStoryRepository } from "@/infrastructure/supabase/story-repository";
import { NewStoryForm } from "@/ui/parent/new-story-form";
import { StateBadge } from "@/ui/shared/state-badge";
import { strings } from "@/ui/strings/en";
import { requireConsentedParent } from "../../../_server/session";
import { addBaselineAction, createStoryAction } from "./actions";

export default async function ChildPage({ params }: { params: Promise<{ childId: string }> }) {
  const { childId } = await params;
  const { db, profiles } = await requireConsentedParent();
  const repo = new SupabaseStoryRepository(db);
  // Independent reads; row-level security scopes each one to this parent.
  const [child, allStories, baselines, libraryIds] = await Promise.all([
    profiles.getChild(childId),
    repo.listForChild(childId),
    repo.listBaselines({ includeUnpublished: false }),
    repo.libraryStoryIds(childId),
  ]);
  if (!child) notFound();
  const stories = allStories.filter((s) => !s.removedAt);
  const inLibrary = new Set(libraryIds);

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-6">
      <Link href="/parent" className="text-sm underline">
        {strings.parent.back}
      </Link>
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">
          {child.nickname} · {child.ageYears}
        </h1>
        <Link
          href={`/child/${child.id}`}
          className="rounded bg-green-600 px-3 py-2 text-sm font-medium text-white"
        >
          {strings.child.enterChildMode}
        </Link>
      </header>
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">{strings.child.stories}</h2>
        {stories.length === 0 && <p>{strings.child.noStories}</p>}
        <ul className="flex flex-col gap-2">
          {stories.map((story) => (
            <li key={story.storyId}>
              <Link
                href={`/parent/stories/${story.storyId}`}
                className="flex items-center justify-between gap-2 rounded border p-3 hover:bg-gray-50"
              >
                <span dir={story.latest.language === "he" ? "rtl" : "ltr"}>
                  {story.latest.title ?? strings.child.untitled}
                </span>
                <StateBadge state={story.latest.state} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {baselines.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-medium">{strings.baselineShelf.title}</h2>
          <p className="text-sm text-gray-600">{strings.baselineShelf.intro}</p>
          <ul className="flex flex-col gap-2">
            {baselines.map((story) => (
              <li key={story.storyId} className="flex items-center justify-between gap-2 rounded border p-3">
                <span dir={story.latest.language === "he" ? "rtl" : "ltr"}>
                  {story.latest.title ?? strings.child.untitled} · {strings.languages[story.latest.language]}
                </span>
                {inLibrary.has(story.storyId) ? (
                  <span className="text-sm text-green-800">{strings.baselineShelf.added}</span>
                ) : (
                  <form action={addBaselineAction}>
                    <input type="hidden" name="childProfileId" value={child.id} />
                    <input type="hidden" name="storyId" value={story.storyId} />
                    <button className="rounded border px-3 py-1 text-sm">{strings.baselineShelf.add}</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      <NewStoryForm
        childProfileId={child.id}
        defaultPreferences={child.preferences}
        action={createStoryAction}
      />
    </main>
  );
}
