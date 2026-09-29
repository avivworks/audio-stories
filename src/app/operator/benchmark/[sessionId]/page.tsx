import { notFound } from "next/navigation";
import { sessionOrder } from "@/application/benchmark";
import { SupabaseBenchmarkRepository } from "@/infrastructure/supabase/benchmark-repository";
import { strings } from "@/ui/strings/en";
import { requireOperator } from "../../../_server/session";
import { rateAction } from "../actions";

const SCORE = [1, 2, 3, 4, 5];

// A blind listening session: clips are numbered, never labelled with provider or voice.
export default async function BenchmarkSessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const { db } = await requireOperator();
  const repo = new SupabaseBenchmarkRepository(db);
  const session = await repo.getSession(sessionId);
  if (!session) notFound();
  const clips = sessionOrder(sessionId, await repo.listClips(session.language));
  const rated = new Set(await repo.ratedClipIds(sessionId));
  const urls = await Promise.all(
    clips.map(
      async (clip) =>
        (await db.storage.from("benchmark-audio").createSignedUrl(clip.storagePath, 3600)).data?.signedUrl,
    ),
  );
  const t = strings.operator;
  const scoreSelect = (name: string, label: string) => (
    <label className="flex flex-col gap-1 text-sm">
      <span>{label}</span>
      <select name={name} required defaultValue="" className="rounded border px-2 py-1">
        <option value="" disabled>
          –
        </option>
        {SCORE.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">
        {t.benchmark} · {strings.languages[session.language]}
      </h1>
      <ol className="flex flex-col gap-4">
        {clips.map((clip, index) => (
          <li key={clip.id} className="flex flex-col gap-3 rounded border p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">
                {t.clip} {index + 1}
              </span>
              {rated.has(clip.id) && <span className="text-sm text-green-800">{t.rate.saved}</span>}
            </div>
            {urls[index] && <audio controls preload="none" src={urls[index]} className="w-full" />}
            <form action={rateAction} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <input type="hidden" name="sessionId" value={sessionId} />
              <input type="hidden" name="clipId" value={clip.id} />
              {scoreSelect("naturalness", t.rate.naturalness)}
              {scoreSelect("pronunciation", t.rate.pronunciation)}
              <label className="flex flex-col gap-1 text-sm">
                <span>{t.rate.followed}</span>
                <select name="followed" required defaultValue="" className="rounded border px-2 py-1">
                  <option value="" disabled>
                    –
                  </option>
                  <option value="yes">yes</option>
                  <option value="partly">partly</option>
                  <option value="no">no</option>
                </select>
              </label>
              {scoreSelect("pleasant", t.rate.pleasant)}
              {scoreSelect("namesAndDialogue", t.rate.namesAndDialogue)}
              <label className="col-span-full flex flex-col gap-1 text-sm">
                <span>{t.rate.notes}</span>
                <input name="notes" maxLength={1000} className="rounded border px-2 py-1" />
              </label>
              <button className="col-span-full justify-self-start rounded bg-indigo-600 px-3 py-1 text-white">
                {t.rate.save}
              </button>
            </form>
          </li>
        ))}
      </ol>
    </main>
  );
}
