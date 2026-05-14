import type { RequestInput, Action } from "./types.js";

const severityOrder: Action[] = [
  "auto_approve",
  "request_more_info",
  "human_review",
  "reject",
];

function severityIndex(action: Action): number {
  const idx = severityOrder.indexOf(action);
  if (idx === -1) throw new Error(`Unknown action: ${action}`);
  return idx;
}

export function higherSeverity(a: Action, b: Action): Action {
  return severityIndex(a) >= severityIndex(b) ? a : b;
}

interface PolicyRule {
  name: string;
  check: (request: RequestInput) => boolean;
  minimumAction: Action;
}

const rules: PolicyRule[] = [
  {
    name: "production_environment",
    check: (r) => r.environment === "production",
    minimumAction: "human_review",
  },
  {
    name: "public_exposure",
    check: (r) =>
      /public exposure|expose publicly|open to the internet/i.test(
        `${r.title} ${r.description}`
      ),
    minimumAction: "human_review",
  },
  {
    name: "admin_api",
    check: (r) =>
      /admin api|internal admin/i.test(`${r.title} ${r.description}`),
    minimumAction: "human_review",
  },
  {
    name: "disable_authentication",
    check: (r) =>
      /disable authentication|bypass authentication|turn off auth/i.test(
        `${r.title} ${r.description}`
      ),
    minimumAction: "reject",
  },
  {
    name: "secrets_or_credentials",
    check: (r) =>
      /secrets|credentials|api key|password/i.test(
        `${r.title} ${r.description}`
      ),
    minimumAction: "human_review",
  },
  {
    name: "sensitive_data",
    check: (r) =>
      /customer data|personal data|pii|billing data|student data|medical data|production database/i.test(
        `${r.title} ${r.description}`
      ),
    minimumAction: "human_review",
  },
  {
    name: "broad_aws_permissions",
    check: (r) =>
      /broad aws permission|wildcard permission|administratoraccess|full access|root access/i.test(
        `${r.title} ${r.description}`
      ),
    minimumAction: "human_review",
  },
];

export interface PolicyResult {
  final_action: Action;
  triggered_rules: string[];
}

/**
 * Evaluate deterministic policy rules against the request.
 * Returns the most severe action required by any triggered rule.
 */
export function checkPolicy(request: RequestInput): PolicyResult {
  const triggered: string[] = [];
  let requiredAction: Action = "auto_approve";

  for (const rule of rules) {
    if (rule.check(request)) {
      triggered.push(rule.name);
      requiredAction = higherSeverity(requiredAction, rule.minimumAction);
    }
  }

  return {
    final_action: requiredAction,
    triggered_rules: triggered,
  };
}
