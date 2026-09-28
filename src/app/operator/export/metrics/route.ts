import { csvResponse, toCsv } from "../../../_server/csv";
import { requireOperator } from "../../../_server/session";

export async function GET() {
  const { db } = await requireOperator();
  const { data } = await db.from("pilot_metrics").select("*");
  return csvResponse("pilot-metrics.csv", toCsv(data ?? []));
}
