import { z } from "zod";

export const RiskLevel = z.enum(["low", "medium", "high"]);
export type RiskLevel = z.infer<typeof RiskLevel>;

export const Action = z.enum([
  "auto_approve",
  "request_more_info",
  "human_review",
  "reject",
]);
export type Action = z.infer<typeof Action>;

export const RequestInput = z.object({
  request_id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  environment: z.enum(["development", "staging", "production"]),
  requested_by: z.string().min(1),
});
export type RequestInput = z.infer<typeof RequestInput>;

export const LLMClassification = z.object({
  risk: RiskLevel,
  confidence: z.number().min(0).max(1),
  recommended_action: Action,
  reason: z.string().min(1),
});
export type LLMClassification = z.infer<typeof LLMClassification>;

export const PolicyDecision = z.object({
  final_action: Action,
  triggered_rules: z.array(z.string()),
  overrode_llm: z.boolean(),
});
export type PolicyDecision = z.infer<typeof PolicyDecision>;

export const AuditLog = z.object({
  request: RequestInput,
  llm_classification: LLMClassification,
  policy_decision: PolicyDecision,
  audit: z.object({
    timestamp: z.string().datetime(),
    status: z.literal("recorded"),
  }),
});
export type AuditLog = z.infer<typeof AuditLog>;
