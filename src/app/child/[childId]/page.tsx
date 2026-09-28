import { notFound } from "next/navigation";
import { childLibrary } from "@/application/child-library";
import { SupabaseAudioStore } from "@/infrastructure/supabase/audio-store";
import { SupabaseChildLibrary } from "@/infrastructure/supabase/child-library";
import { ChildMode } from "@/ui/child/child-mode";
import { requireConsentedParent } from "../../_server/session";
import { recordChildEvent, refreshLibrary } from "./actions";

export default async function ChildPage({ params }: { params: Promise<{ childId: string }> }) {
  const { childId } = await params;
  const { db, profiles } = await requireConsentedParent();
  const child = await profiles.getChild(childId);
  if (!child) notFound();
  const stories = await childLibrary(childId, {
    library: new SupabaseChildLibrary(db),
    audio: new SupabaseAudioStore(db),
  });
  return (
    <ChildMode
      childProfileId={childId}
      initialStories={stories}
      exitHref={`/parent/children/${childId}`}
      record={recordChildEvent}
      refresh={refreshLibrary}
    />
  );
}
