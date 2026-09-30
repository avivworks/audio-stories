import type { ContentReviewer } from "@/interfaces/content-reviewer";
import type { StoryGenerator } from "@/interfaces/story-generator";
import { AnthropicContentReviewer, AnthropicStoryGenerator, anthropicParse } from "./anthropic/adapter";
import type { ModelChoice } from "./config";
import { OpenAIContentReviewer, OpenAIStoryGenerator, openaiParse } from "./openai/adapter";
import { logCall, type CallObserver } from "./telemetry";

// Builds the story writer and the safety reviewer from their model settings (decisions T-17, T-18).
// Each role may use a different provider; one SDK client is shared per provider.
export function createLlmAdapters(
  choices: { writer: ModelChoice; reviewer: ModelChoice },
  options: { observe?: CallObserver } = {},
): { generator: StoryGenerator; reviewer: ContentReviewer } {
  const observe = options.observe ?? logCall;
  let anthropic: ReturnType<typeof anthropicParse> | undefined;
  let openai: ReturnType<typeof openaiParse> | undefined;
  const anthropicClient = () => (anthropic ??= anthropicParse());
  const openaiClient = () => (openai ??= openaiParse());

  const generator = (choice: ModelChoice): StoryGenerator =>
    choice.provider === "anthropic"
      ? new AnthropicStoryGenerator(anthropicClient(), choice, observe)
      : new OpenAIStoryGenerator(openaiClient(), choice, observe);
  const reviewer = (choice: ModelChoice): ContentReviewer =>
    choice.provider === "anthropic"
      ? new AnthropicContentReviewer(anthropicClient(), choice, observe)
      : new OpenAIContentReviewer(openaiClient(), choice, observe);

  return { generator: generator(choices.writer), reviewer: reviewer(choices.reviewer) };
}
