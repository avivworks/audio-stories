import { strings } from "@/ui/strings/en";
import { requireOperator } from "../../_server/session";

type Row = { question: string; metric: string; cohort: string; existing_device_user: boolean; value: number };
const QUESTIONS = ["category", "personalization", "approval", "branching"] as const;

export default async function MetricsPage() {
  const { db } = await requireOperator();
  const { data } = await db.from("pilot_metrics").select("*");
  const rows = (data ?? []) as Row[];
  const t = strings.operator;
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t.metrics}</h1>
      <p>{t.metricsIntro}</p>
      <div className="flex gap-4 text-sm">
        <a href="/operator/export/metrics" className="underline">
          {t.exportMetrics}
        </a>
        <a href="/operator/export/events" className="underline">
          {t.exportEvents}
        </a>
      </div>
      {QUESTIONS.map((question) => (
        <section key={question} className="flex flex-col gap-2">
          <h2 className="text-lg font-medium capitalize">{question}</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="py-1">Metric</th>
                <th>Cohort</th>
                <th>Device owner</th>
                <th className="text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {rows
                .filter((row) => row.question === question)
                .map((row) => (
                  <tr key={`${row.metric}-${row.cohort}-${row.existing_device_user}`} className="border-b">
                    <td className="py-1">{row.metric}</td>
                    <td>{row.cohort}</td>
                    <td>{row.existing_device_user ? "yes" : "no"}</td>
                    <td className="text-right">{row.value}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
      ))}
    </main>
  );
}
