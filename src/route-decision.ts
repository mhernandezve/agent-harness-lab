import type { Action, LLMClassification } from "./types.js";
import { higherSeverity, type PolicyResult } from "./policy-check.js";

export interface RoutedDecision {
  final_action: Action;
  overrode_llm: boolean;
}

/**
 * Route the final decision by comparing the LLM recommendation
 * against the policy requirement. Policy always wins.
 * Also escalates if classifier confidence is below 0.75.
 */
export function routeDecision(
  llm: LLMClassification,
  policy: PolicyResult
): RoutedDecision {
  let finalAction = higherSeverity(llm.recommended_action, policy.final_action);

  // Low confidence rule: if confidence < 0.75, minimum is request_more_info
  if (llm.confidence < 0.75) {
    finalAction = higherSeverity(finalAction, "request_more_info");
  }

  const overrode_llm = finalAction !== llm.recommended_action;

  return {
    final_action: finalAction,
    overrode_llm,
  };
}
