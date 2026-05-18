import type { RequestInput, LLMClassification } from "./types.js";
import { classifyWithMock } from "./mock-classifier.js";
import { classifyWithLLM } from "./llm-classifier.js";

/**
 * Select and run the configured classifier.
 *
 * Environment variable:
 *   CLASSIFIER_PROVIDER  - "mock" (default) or "llm"
 */
export async function classifyRequest(
  request: RequestInput
): Promise<LLMClassification> {
  const provider = process.env.CLASSIFIER_PROVIDER || "mock";

  if (provider === "llm") {
    return classifyWithLLM(request);
  }

  return classifyWithMock(request);
}
