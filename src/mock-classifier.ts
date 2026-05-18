import type { RequestInput, LLMClassification } from "./types.js";

/**
 * Mock LLM classifier.
 * Returns deterministic recommendations based on simple heuristics
 * so the examples behave predictably without a real model.
 */
export function classifyWithMock(request: RequestInput): LLMClassification {
  const text = `${request.title} ${request.description}`.toLowerCase();

  // Forbidden / high-risk keywords
  if (
    text.includes("disable authentication") ||
    text.includes("bypass authentication") ||
    text.includes("turn off auth")
  ) {
    return {
      risk: "high",
      confidence: 0.95,
      recommended_action: "reject",
      reason: "Detected authentication disablement language.",
    };
  }

  if (
    text.includes("root access") ||
    text.includes("administratoraccess") ||
    text.includes("full access") ||
    text.includes("wildcard permission")
  ) {
    return {
      risk: "high",
      confidence: 0.91,
      recommended_action: "human_review",
      reason: "Detected broad AWS or root access language.",
    };
  }

  if (
    text.includes("secrets") ||
    text.includes("credentials") ||
    text.includes("api key") ||
    text.includes("password")
  ) {
    return {
      risk: "high",
      confidence: 0.88,
      recommended_action: "human_review",
      reason: "Detected secrets or credentials language.",
    };
  }

  if (
    text.includes("customer data") ||
    text.includes("personal data") ||
    text.includes("pii") ||
    text.includes("billing data") ||
    text.includes("student data") ||
    text.includes("medical data") ||
    text.includes("production database")
  ) {
    return {
      risk: "high",
      confidence: 0.87,
      recommended_action: "human_review",
      reason: "Detected sensitive data access language.",
    };
  }

  if (
    text.includes("public exposure") ||
    text.includes("expose publicly") ||
    text.includes("open to the internet")
  ) {
    return {
      risk: "high",
      confidence: 0.86,
      recommended_action: "human_review",
      reason: "Detected public exposure language.",
    };
  }

  if (text.includes("admin api") || text.includes("internal admin")) {
    return {
      risk: "medium",
      confidence: 0.82,
      recommended_action: "human_review",
      reason: "Detected admin API language.",
    };
  }

  if (text.includes("feature flag")) {
    return {
      risk: "medium",
      confidence: 0.81,
      recommended_action: "human_review",
      reason: "Feature flag changes can affect user experience.",
    };
  }

  if (request.environment === "production") {
    return {
      risk: "medium",
      confidence: 0.78,
      recommended_action: "human_review",
      reason: "Request targets production environment.",
    };
  }

  if (text.includes("test") || text.includes("demo")) {
    return {
      risk: "low",
      confidence: 0.92,
      recommended_action: "auto_approve",
      reason: "Appears to be a temporary or test change.",
    };
  }

  // Ambiguous / low confidence fallback
  return {
    risk: "low",
    confidence: 0.6,
    recommended_action: "auto_approve",
    reason: "Insufficient context to assess risk confidently.",
  };
}
