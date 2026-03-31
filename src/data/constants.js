// ─── Pillar colors ──────────────────────────────────────────────
export const PILLAR_COLORS = {
  Agentic: { bg: "#FEF9EF", border: "#B45309", text: "#92400E", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  LLM:     { bg: "#F3F4F6", border: "#6B7280", text: "#374151", badge: "bg-gray-100 text-gray-700 border-gray-300" },
  MCP:     { bg: "#FDF2F8", border: "#9D174D", text: "#9D174D", badge: "bg-pink-50 text-pink-800 border-pink-200" },
  Governance: { bg: "#F0FDF4", border: "#065F46", text: "#065F46", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  Custom:  { bg: "#F5F3FF", border: "#5B21B6", text: "#5B21B6", badge: "bg-gray-100 text-gray-700 border-gray-300" },
};

// ─── Severity config ────────────────────────────────────────────
export const SEVERITY_CONFIG = {
  critical: { color: "#BE3A3A", bg: "#FEF2F2", label: "Critical", weight: 4 },
  high:     { color: "#C66A1D", bg: "#FFF8F0", label: "High",     weight: 3 },
  medium:   { color: "#A68B2C", bg: "#FEFCE8", label: "Medium",   weight: 2 },
  low:      { color: "#2D8A56", bg: "#F0FDF4", label: "Low",      weight: 1 },
};

// ─── Component icons & colors ───────────────────────────────────
export const COMPONENT_ICONS = {
  agent: "🤖", orchestrator: "🎯", llm: "🧠", mcp_server: "🔌",
  data_store: "🗄️", tool: "🔧", api: "🌐", user: "👤",
  memory: "💾", plugin: "🧩", gateway: "🚪", monitor: "📊",
};

export const COMPONENT_COLORS = {
  agent: "#4B6BFB", orchestrator: "#7C5CFC", llm: "#2BA3B5", mcp_server: "#C2427B",
  data_store: "#D49B2A", tool: "#2D9B6E", api: "#5B5FD6", user: "#78849B",
  memory: "#CC7832", plugin: "#2D998E", gateway: "#6D4CC0", monitor: "#3B8BD6",
};

// ─── Available component types ──────────────────────────────────
export const COMPONENT_TYPES = [
  "agent", "orchestrator", "llm", "mcp_server", "data_store",
  "tool", "api", "user", "memory", "plugin", "gateway", "monitor",
];

// ─── Layer mapping for diagram layout ───────────────────────────
export const LAYER_MAP = {
  user: 0, gateway: 1, monitor: 1, orchestrator: 2,
  agent: 3, llm: 4, mcp_server: 4, memory: 4, plugin: 4,
  data_store: 5, tool: 5, api: 5,
};

// ─── Example prompts ────────────────────────────────────────────
export const EXAMPLE_PROMPTS = [
  "Multi-agent RAG system with FastAPI orchestrator on EKS, 3 agents (research, writing, QA), MCP servers for Gmail and Slack, AstraDB for vectors, Redis for session memory, Azure OpenAI as the LLM",
  "Single customer support chatbot using Claude API with MCP servers for Salesforce CRM and Zendesk, PostgreSQL for conversation history, deployed on AWS Lambda behind API Gateway",
  "Autonomous coding assistant with planning agent and execution agent, MCP servers for GitHub, Jira, and file system access, ChromaDB for code embeddings, GPT-4o as backbone, deployed in Kubernetes",
];

// ─── STRIDE Configuration ───────────────────────────────────────
export const STRIDE_CONFIG = {
  S: { letter: "S", name: "Spoofing", color: "#3B82F6",    desc: "Pretending to be someone or something else." },
  T: { letter: "T", name: "Tampering", color: "#EAB308",   desc: "Modifying data or code without authorization." },
  R: { letter: "R", name: "Repudiation", color: "#8B5CF6", desc: "Performing actions that cannot be traced back." },
  I: { letter: "I", name: "Information Disclosure", color: "#EC4899", desc: "Exposing sensitive data to unauthorized actors." },
  D: { letter: "D", name: "Denial of Service", color: "#EF4444", desc: "Preventing legitimate users from accessing services." },
  E: { letter: "E", name: "Elevation of Privilege", color: "#10B981", desc: "Gaining unauthorized permissions or capabilities." },
};
