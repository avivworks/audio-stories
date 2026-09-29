import type { LlmProvider } from "./config";

// One record per model call, so live runs show which model served it, how long it took and why it
// stopped. Holds no story text or child data (plan R37).
export interface LlmCallRecord {
  role: "writer" | "reviewer";
  provider: LlmProvider;
  requestedModel: string;
  // The model that answered; differs from the requested one when a refusal fallback served it.
  servedModel: string | null;
  outcome: "ok" | "refused" | "truncated" | "error";
  refusalCategory: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  ms: number;
  error?: string;
}

export type CallObserver = (record: LlmCallRecord) => void;

export const logCall: CallObserver = (record) =>
  console.info(JSON.stringify({ event: "llm_call", ...record }));

// Starts timing one call. The returned function records it; fields it is not given stay empty, and
// the outcome defaults to "error" for a call that never got an answer.
export function startCallRecord(
  base: Pick<LlmCallRecord, "role" | "provider" | "requestedModel">,
  observe: CallObserver,
): (fields: Partial<LlmCallRecord>) => void {
  const started = Date.now();
  return (fields) =>
    observe({
      ...base,
      servedModel: null,
      outcome: "error",
      refusalCategory: null,
      inputTokens: null,
      outputTokens: null,
      ms: Date.now() - started,
      ...fields,
    });
}
