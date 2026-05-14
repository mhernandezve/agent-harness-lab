import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { AuditLog, RequestInput, LLMClassification, PolicyDecision } from "./types.js";

const AUDIT_DIR = join(process.cwd(), "audits");

export async function writeAuditLog(
  request: RequestInput,
  llm: LLMClassification,
  policy: PolicyDecision
): Promise<string> {
  const audit: AuditLog = {
    request,
    llm_classification: llm,
    policy_decision: policy,
    audit: {
      timestamp: new Date().toISOString(),
      status: "recorded",
    },
  };

  const filePath = join(AUDIT_DIR, `${request.request_id}.json`);
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(audit, null, 2));
  return filePath;
}
