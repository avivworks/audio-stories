import { csvResponse, toCsv } from "../../../_server/csv";
import { requireOperator } from "../../../_server/session";

export async function GET() {
  const { db } = await requireOperator();
  const { data } = await db.from("benchmark_results").select("*").order("language");
  return csvResponse("narration-benchmark.csv", toCsv(data ?? []));
}
