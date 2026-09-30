import { describe, expect, it } from "vitest";
import { missingApiKeys, modelChoicesFromEnv, parseModelChoice } from "@/infrastructure/llm/config";

describe("model settings", () => {
  it("parses provider, model and optional effort", () => {
    expect(parseModelChoice("anthropic:claude-opus-5-5:medium")).toEqual({
      provider: "anthropic",
      model: "claude-opus-5-5",
      effort: "medium",
    });
    expect(parseModelChoice("openai:gpt-6.1-sol")).toEqual({ provider: "openai", model: "gpt-6.1-sol" });
  });

  it("rejects an unknown provider, a missing model or an unknown effort", () => {
    expect(() => parseModelChoice("gemini:flash")).toThrow(/Invalid model setting/);
    expect(() => parseModelChoice("anthropic")).toThrow(/Invalid model setting/);
    expect(() => parseModelChoice("anthropic:claude-opus-5-5:max")).toThrow(/Invalid effort/);
  });

  it("defaults to Opus 5.5 writing and Sonnet 5.5 reviewing (T-17)", () => {
    expect(modelChoicesFromEnv({})).toEqual({
      writer: { provider: "anthropic", model: "claude-opus-5-5", effort: "medium" },
      reviewer: { provider: "anthropic", model: "claude-sonnet-5-5", effort: "low" },
    });
  });

  it("names the API keys the chosen providers still need", () => {
    const choices = [parseModelChoice("anthropic:claude-opus-5-5"), parseModelChoice("openai:gpt-6.1-sol")];
    expect(missingApiKeys(choices, { ANTHROPIC_API_KEY: "x" })).toEqual(["OPENAI_API_KEY"]);
    expect(missingApiKeys(choices, { ANTHROPIC_API_KEY: "x", OPENAI_API_KEY: "y" })).toEqual([]);
  });
});
