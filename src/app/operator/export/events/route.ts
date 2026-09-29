import { csvResponse, toCsv } from "../../../_server/csv";
import { requireOperator } from "../../../_server/session";

// Raw pilot events with each family's cohort; structural fields only, never story text (plan R37).
export async function GET() {
  const { db } = await requireOperator();
  const { data: events } = await db.from("pilot_events").select("*").order("occurred_at");
  const { data: cohorts } = await db.from("pilot_family_cohorts").select("*");
  const byParent = new Map((cohorts ?? []).map((c) => [c.parent_id, c]));
  const rows = (events ?? []).map((event) => ({
    ...event,
    cohort: byParent.get(event.parent_id)?.cohort ?? "operator",
    existing_device_user: byParent.get(event.parent_id)?.existing_device_user ?? false,
  }));
  return csvResponse("pilot-events.csv", toCsv(rows));
}
