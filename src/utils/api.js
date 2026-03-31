/**
 * Claude API integration using native browser fetch API.
 * No axios. No dependencies. Pure fetch.
 */

const SYSTEM_PROMPT = `You are an AI architecture analyzer. Parse the user's natural language description of their AI/LLM/Agent system into a structured JSON architecture.

Return ONLY valid JSON (no markdown, no backticks, no preamble) with this exact schema:
{
  "system_name": "string - inferred name for the system",
  "pattern": "single-agent | multi-agent | swarm | orchestrated | simple-llm",
  "description": "string - one sentence summary",
  "components": [
    {
      "id": "string - unique kebab-case id",
      "type": "agent | orchestrator | llm | mcp_server | data_store | tool | api | user | memory | plugin | gateway | monitor",
      "name": "string - display name",
      "properties": {
        "memory_type": "short-term | long-term | episodic | none",
        "autonomy": "low | medium | high",
        "sensitivity": "low | medium | high",
        "external": true/false
      }
    }
  ],
  "connections": [
    {
      "source": "component-id",
      "target": "component-id",
      "label": "string - what flows (e.g. tool_call, query, embeddings, auth_token)",
      "data_sensitivity": "low | medium | high"
    }
  ],
  "trust_boundaries": [
    {
      "id": "string",
      "name": "string - e.g. Internal Network, External Services, User Space",
      "component_ids": ["array of component ids inside this boundary"]
    }
  ]
}

Rules:
- Always include a "user" component as the entry point
- Group components into logical trust boundaries (internal, external, DMZ, etc.)
- Infer connections even if not explicitly stated (agents connect to LLMs, MCP servers connect to external services, etc.)
- Mark external services and APIs as external: true
- Be thorough - extract every component mentioned or implied
- If memory is mentioned, create a separate memory component
- If an orchestrator is mentioned or implied, create it as a separate component`;

/**
 * Analyze an architecture description using Claude API
 * @param {string} description - Natural language system description
 * @param {string} apiKey - Anthropic API key
 * @returns {Promise<object>} Parsed architecture JSON
 */
export async function analyzeArchitecture(description, apiKey) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: description }],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(
      `Claude API error (${response.status}): ${errorBody || response.statusText}`
    );
  }

  const data = await response.json();

  // Extract text content from response
  const text = data.content
    ?.filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("") || "";

  if (!text) {
    throw new Error("Empty response from Claude API");
  }

  // Clean and parse JSON
  const cleaned = text.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();

  let architecture;
  try {
    architecture = JSON.parse(cleaned);
  } catch (parseErr) {
    throw new Error(`Failed to parse architecture JSON: ${parseErr.message}`);
  }

  // Validate minimal structure
  if (!architecture.components || !Array.isArray(architecture.components)) {
    throw new Error("Invalid architecture: missing components array");
  }

  if (architecture.components.length === 0) {
    throw new Error("No components were identified in the description");
  }

  return architecture;
}
