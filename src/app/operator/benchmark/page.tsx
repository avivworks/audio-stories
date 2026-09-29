import { strings } from "@/ui/strings/en";
import { requireOperator } from "../../_server/session";
import { startSessionAction } from "./actions";

export default async function BenchmarkPage() {
  const { db } = await requireOperator();
  const { data: results } = await db.from("benchmark_results").select("*").order("language");
  const t = strings.operator;
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t.benchmark}</h1>
      <p>{t.benchmarkIntro}</p>
      {(results ?? []).length === 0 ? (
        <p className="rounded bg-amber-100 p-3 text-sm">{t.noClips}</p>
      ) : (
        <form action={startSessionAction} className="flex flex-wrap items-end gap-3 rounded border p-3">
          <label className="flex flex-col gap-1">
            <span>{strings.child.language}</span>
            <select name="language" className="rounded border px-3 py-2">
              <option value="he">{strings.languages.he}</option>
              <option value="en">{strings.languages.en}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span>{t.childAge}</span>
            <input name="childAge" inputMode="numeric" className="w-20 rounded border px-3 py-2" />
          </label>
          <button className="rounded bg-indigo-600 px-4 py-2 text-white">{t.startSession}</button>
        </form>
      )}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">{t.results}</h2>
          <a href="/operator/export/benchmark" className="text-sm underline">
            {t.exportBenchmark}
          </a>
        </div>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              {[
                "Language",
                "Provider",
                "Voice",
                "Ratings",
                "Natural",
                "Pronunciation",
                "Followed",
                "Pleasant",
                "Names/dialogue",
              ].map((heading) => (
                <th key={heading} className="py-1">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(results ?? []).map((row) => (
              <tr key={`${row.language}-${row.provider}-${row.voice}-${row.model}`} className="border-b">
                <td className="py-1">{row.language}</td>
                <td>{row.provider}</td>
                <td>{[row.voice, row.model].filter(Boolean).join(" · ")}</td>
                <td>{row.ratings}</td>
                <td>{row.naturalness}</td>
                <td>{row.pronunciation}</td>
                <td>{row.followed_share}</td>
                <td>{row.pleasant}</td>
                <td>{row.names_and_dialogue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
