import { LLMClassification } from "./schemas.js";
import type { RequestInput } from "./types.js";

interface ChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

/**
 * Classify a request using a real LLM via a standard chat completions API.
 *
 * Environment variables:
 *   LLM_API_URL  - API endpoint (default: https://api.openai.com/v1/chat/completions)
 *   LLM_API_KEY  - API key (required when provider is 'llm')
 *   LLM_MODEL    - Model name (default: gpt-4o-mini)
 */
export async function classifyWithLLM(
  request: RequestInput
): Promise<LLMClassification> {
  const apiUrl =
    process.env.LLM_API_URL || "https://api.openai.com/v1/chat/completions";
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL || "gpt-4o-mini";

  if (!apiKey) {
    throw new Error(
      "LLM_API_KEY is required when CLASSIFIER_PROVIDER is set to 'llm'"
    );
  }

  const systemPrompt = `You are a security classifier for infrastructure and operational requests.
Analyze the request and return a single JSON object with these exact fields:
- "risk": one of "low", "medium", "high"
- "confidence": a number between 0.0 and 1.0
- "recommended_action": one of "auto_approve", "request_more_info", "human_review", "reject"
- "reason": a concise string explaining the classification

Severity order (low to high): auto_approve < request_more_info < human_review < reject.

Guidelines:
- Escalate to "reject" for authentication disablement or obviously dangerous changes.
- Escalate to "human_review" for production environments, sensitive data, secrets/credentials, admin APIs, public exposure, or broad permissions.
- Use "auto_approve" only for clearly low-risk, test, or demo requests.
- Be calibrated: set confidence high (>0.85) when the request is unambiguous, and lower (0.5-0.75) when context is unclear.

Return ONLY valid JSON. No markdown, no explanation, no code fences.`;

  const userPrompt = `Request ID: ${request.request_id}
Title: ${request.title}
Description: ${request.description}
Environment: ${request.environment}
Requested by: ${request.requested_by}

Classify this request and return JSON.`;

  const res = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`LLM API error ${res.status}: ${body}`);
  }

  const data = (await res.json()) as ChatCompletionResponse;
  const content = data.choices?.[0]?.message?.content;

  if (typeof content !== "string") {
    throw new Error("Unexpected LLM response structure: missing message content");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error(`LLM returned invalid JSON: ${content}`);
  }

  return LLMClassification.parse(parsed);
}
