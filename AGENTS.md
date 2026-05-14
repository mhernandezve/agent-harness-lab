# Agent Harness Lab — AGENTS File

This file provides context for AI agents and contributors working on this codebase.

## Project Purpose

A minimal architectural experiment demonstrating how an LLM classifier recommendation is validated, constrained by deterministic policy, routed to a final decision, and audited — without granting the model final authority.

## Core Architectural Rule

> The LLM may recommend an action, but the system must validate, constrain, route, and audit the final decision.

No code change should violate this separation of concerns:
- LLM classifies
- Schema validates
- Policy constrains
- Workflow routes
- Audit records

## Tech Stack & Constraints

- Node.js + TypeScript (strict mode)
- Zod for all runtime validation
- No frameworks (Express, Fastify, etc.)
- No external workflow engine yet
- CLI execution only
- Minimal dependencies (zod, typescript, tsx, @types/node)

## File Responsibilities

| File | Responsibility |
|------|---------------|
| `src/schemas.ts` | Single source of truth for Zod schemas and derived types |
| `src/types.ts` | Re-exports from schemas.ts for convenience |
| `src/classify-request.ts` | Mock LLM classifier. Deterministic heuristics only. Must never access real LLM APIs. |
| `src/policy-check.ts` | Deterministic policy engine. Rules raise severity, never lower it. Independent from classifier. |
| `src/route-decision.ts` | Compares LLM recommendation vs policy requirement. Escalates on low confidence (< 0.75). |
| `src/audit-log.ts` | Writes structured JSON audit logs to `audits/<request_id>.json` |
| `src/index.ts` | CLI entry point. Orchestrates the pipeline: load → validate → classify → validate → policy → route → audit → print |

## Severity Order

All policy and routing logic must respect this ordering:

```
auto_approve < request_more_info < human_review < reject
```

Policy rules may raise severity. No rule or component may lower it.

## Policy Rules

Current rules (all in `src/policy-check.ts`):
- `production_environment` → `human_review`
- `public_exposure` → `human_review`
- `admin_api` → `human_review`
- `disable_authentication` → `reject`
- `secrets_or_credentials` → `human_review`
- `sensitive_data` (PII, billing, medical, etc.) → `human_review`
- `broad_aws_permissions` → `human_review`
- `low_confidence` (confidence < 0.75) → `request_more_info`

## Adding or Changing Policy

1. Define the rule in `src/policy-check.ts` with a `name`, `check` function, and `minimumAction`.
2. Ensure `minimumAction` respects the severity order.
3. Add or update an example JSON file in `examples/` that triggers the rule.
4. Verify with `npm run typecheck` and `npm run review examples/<your-example>.json`.
5. Update README.md if the change affects user-facing behavior.

## Adding Example Requests

Example files go in `examples/` and must validate against `RequestInput` schema.
Name them descriptively (`low-risk.json`, `forbidden.json`, etc.).

## Testing Changes

```bash
npm run typecheck   # Strict TypeScript check
npm run build       # Compile to dist/
npm run review examples/<example>.json
```

## Audit Log Format

Every run produces:
```json
{
  "request": {},
  "llm_classification": {},
  "policy_decision": {
    "final_action": "...",
    "triggered_rules": [],
    "overrode_llm": true|false
  },
  "audit": {
    "timestamp": "...",
    "status": "recorded"
  }
}
```

## Future Evolution (Do Not Implement Yet)

- Real LLM integration (replace mock classifier)
- Human approval step (Slack, email, dashboard)
- Durable workflow engine (Temporal, Inngest, Restate, LittleHorse)
- Dynamic policy engine (OPA, Cedar)
- Database-backed audit storage

Keep the codebase minimal. Resist framework-izing this experiment.
