import { readFile } from "node:fs/promises";
import { RequestInput, LLMClassification } from "./schemas.js";
import { classifyRequest } from "./classify-request.js";
import { checkPolicy } from "./policy-check.js";
import { routeDecision } from "./route-decision.js";
import { writeAuditLog } from "./audit-log.js";

async function main() {
  const filePath = process.argv[2];

  if (!filePath) {
    console.error("Usage: npm run review <path-to-request.json>");
    process.exit(1);
  }

  // 1. Load request JSON
  const raw = await readFile(filePath, "utf-8");
  const parsed = JSON.parse(raw);

  // 2. Validate request shape
  const request = RequestInput.parse(parsed);

  // 3. Classify using configured provider
  const llmResult = await classifyRequest(request);

  // 4. Validate classifier output
  const validatedLLM = LLMClassification.parse(llmResult);

  // 5. Apply deterministic policy rules
  const policyResult = checkPolicy(request);

  // 6. Produce final decision
  const routed = routeDecision(validatedLLM, policyResult);

  const policyDecision = {
    final_action: routed.final_action,
    triggered_rules: policyResult.triggered_rules,
    overrode_llm: routed.overrode_llm,
  };

  // 7. Write audit log
  const auditPath = await writeAuditLog(request, validatedLLM, policyDecision);

  // 8. Print final decision
  console.log(`Request: ${request.request_id}`);
  console.log(`LLM recommendation: ${validatedLLM.recommended_action}`);
  console.log(`Final decision: ${routed.final_action}`);
  console.log(`Overrode LLM: ${routed.overrode_llm}`);
  console.log(`Audit written to: ${auditPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
