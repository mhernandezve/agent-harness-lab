# AGENTS.md

Guidance for coding agents working in this repository.

## Project Purpose

This repository is an architectural experiment demonstrating a minimal AI decision harness.

The core principle:

> The LLM may recommend an action, but the system must validate, constrain, route, and audit the final decision.

This project is intentionally small. Do not turn it into a framework, platform, chatbot, or generic agent system.

## Tech Stack & Constraints

- Node.js + TypeScript (strict mode)
- Zod for all runtime validation
- No frameworks (Express, Fastify, etc.)
- No external workflow engine yet
- CLI execution only
- Minimal dependencies (zod, typescript, tsx, @types/node)

## Architectural Invariants

Preserve these invariants:

1. The LLM is not the final decision-maker.
2. Request input must be validated before processing.
3. LLM output must be validated before policy evaluation.
4. Policy rules must remain deterministic and inspectable.
5. Final decisions must be produced by routing logic, not by the LLM.
6. LLM overrides must be explicit.
7. Every run must produce an audit record.
8. Prefer safe escalation over unsafe automation.

## Separation of Responsibilities

Keep these responsibilities separate:

```text
LLM classifies.
Schema validates.
Policy constrains.
Router decides.
Audit records.
```

No code change should collapse these into a single prompt, model call, or function.

## File Responsibilities

| File | Responsibility |
|------|---------------|
| `src/schemas.ts` | Single source of truth for Zod schemas and derived types |
| `src/types.ts` | Re-exports from schemas.ts for convenience |
| `src/mock-classifier.ts` | Mock LLM classifier. Deterministic heuristics only. Must never access real LLM APIs. |
| `src/llm-classifier.ts` | Real LLM integration via standard fetch. Optional; activated by `CLASSIFIER_PROVIDER=llm`. |
| `src/classify-request.ts` | Classifier selector. Delegates to mock or LLM based on environment. |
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

## Adding or Changing Policy

1. Define the rule in `src/policy-check.ts` with a `name`, `check` function, and `minimumAction`.
2. Ensure `minimumAction` respects the severity order.
3. Add or update an example JSON file in `examples/` that triggers the rule.
4. Verify with `npm run typecheck` and `npm run review examples/<your-example>.json`.
5. Update README.md if the change affects user-facing behavior.

## Testing Changes

```bash
npm run typecheck   # Strict TypeScript check
npm run build       # Compile to dist/
npm run review examples/<example>.json
```

## Future Evolution (Do Not Implement Yet)

- Human approval step (Slack, email, dashboard)
- Durable workflow engine (Temporal, Inngest, Restate, LittleHorse)
- Dynamic policy engine (OPA, Cedar)
- Database-backed audit storage

Keep the codebase minimal. Resist framework-izing this experiment.
