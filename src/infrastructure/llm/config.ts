// Which model writes stories and which reviews them, set per role (decision T-17).

export type LlmProvider = "anthropic" | "openai";

// The effort levels every supported provider accepts.
export type Effort = "low" | "medium" | "high";

export interface ModelChoice {
  provider: LlmProvider;
  model: string;
  effort?: Effort;
}

export const DEFAULT_WRITER = "anthropic:claude-opus-5-5:medium";
export const DEFAULT_REVIEWER = "anthropic:claude-sonnet-5-5:low";

const PROVIDERS: readonly string[] = ["anthropic", "openai"] satisfies LlmProvider[];
const EFFORTS: readonly string[] = ["low", "medium", "high"] satisfies Effort[];

// Parses "provider:model[:effort]", e.g. "anthropic:claude-opus-5-5:medium" or "openai:gpt-6.1-sol".
export function parseModelChoice(value: string): ModelChoice {
  const [provider, model, effort, ...rest] = value.split(":");
  if (!provider || !PROVIDERS.includes(provider) || !model || rest.length > 0) {
    throw new Error(`Invalid model setting "${value}"; expected <anthropic|openai>:<model>[:<effort>]`);
  }
  if (effort !== undefined && !EFFORTS.includes(effort)) {
    throw new Error(`Invalid effort "${effort}" in "${value}"; expected low, medium or high`);
  }
  return {
    provider: provider as LlmProvider,
    model,
    ...(effort ? { effort: effort as Effort } : {}),
  };
}

// STORY_WRITER_MODEL and STORY_REVIEWER_MODEL, each falling back to the default.
export function modelChoicesFromEnv(env: Record<string, string | undefined>) {
  return {
    writer: parseModelChoice(env.STORY_WRITER_MODEL || DEFAULT_WRITER),
    reviewer: parseModelChoice(env.STORY_REVIEWER_MODEL || DEFAULT_REVIEWER),
  };
}

const API_KEY_VARS: Record<LlmProvider, string> = {
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
};

// The API key variables the chosen models need that are not set.
export function missingApiKeys(choices: ModelChoice[], env: Record<string, string | undefined>): string[] {
  const needed = new Set(choices.map((choice) => API_KEY_VARS[choice.provider]));
  return [...needed].filter((name) => !env[name]);
}
