import type { ContentReviewer } from "@/interfaces/content-reviewer";
import type { StoryGenerator } from "@/interfaces/story-generator";
import {
  AnthropicContentReviewer,
  AnthropicStoryGenerator,
  anthropicParse,
  type ParseMessages,
} from "./anthropic/adapter";
import type { LlmProvider, ModelChoice } from "./config";
import { logCall, type CallObserver } from "./telemetry";

// Builds the story writer and the safety reviewer from their model settings (decision T-17). Each
// role may use a different provider; one SDK client is shared per provider.
export function createLlmAdapters(
  choices: { writer: ModelChoice; reviewer: ModelChoice },
  options: { observe?: CallObserver } = {},
): { generator: StoryGenerator; reviewer: ContentReviewer } {
  const observe = options.observe ?? logCall;
  const clients = new Map<LlmProvider, ParseMessages>();
  const anthropic = () => {
    if (!clients.has("anthropic")) clients.set("anthropic", anthropicParse());
    return clients.get("anthropic")!;
  };
  const unsupported = (choice: ModelChoice): never => {
    throw new Error(`No adapter for provider "${choice.provider}"`);
  };
  return {
    generator:
      choices.writer.provider === "anthropic"
        ? new AnthropicStoryGenerator(anthropic(), choices.writer, observe)
        : unsupported(choices.writer),
    reviewer:
      choices.reviewer.provider === "anthropic"
        ? new AnthropicContentReviewer(anthropic(), choices.reviewer, observe)
        : unsupported(choices.reviewer),
  };
}
