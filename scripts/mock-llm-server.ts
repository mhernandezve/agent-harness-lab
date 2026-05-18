import { createServer } from "node:http";

const PORT = process.env.MOCK_LLM_PORT || "3456";

interface ChatCompletionRequest {
  messages?: Array<{ role: string; content?: string }>;
}

function classifyFromPrompt(prompt: string): {
  risk: "low" | "medium" | "high";
  confidence: number;
  recommended_action:
    | "auto_approve"
    | "request_more_info"
    | "human_review"
    | "reject";
  reason: string;
} {
  const text = prompt.toLowerCase();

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

  if (text.includes("environment: production")) {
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

  return {
    risk: "low",
    confidence: 0.6,
    recommended_action: "auto_approve",
    reason: "Insufficient context to assess risk confidently.",
  };
}

const server = createServer((req, res) => {
  if (req.method !== "POST") {
    res.writeHead(405, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  let body = "";
  req.on("data", (chunk) => {
    body += chunk;
  });
  req.on("end", () => {
    let parsed: ChatCompletionRequest;
    try {
      parsed = JSON.parse(body) as ChatCompletionRequest;
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Invalid JSON" }));
      return;
    }

    const userMessage = parsed.messages?.find((m) => m.role === "user");
    const prompt = userMessage?.content || "";
    const classification = classifyFromPrompt(prompt);

    const response = {
      id: "mock-llm-" + Math.random().toString(36).slice(2),
      object: "chat.completion",
      created: Math.floor(Date.now() / 1000),
      model: "mock-llm",
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content: JSON.stringify(classification),
          },
          finish_reason: "stop",
        },
      ],
    };

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(response));
  });
});

server.listen(Number(PORT), () => {
  console.log(`Mock LLM server listening on http://localhost:${PORT}`);
});
