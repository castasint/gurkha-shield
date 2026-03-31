import { useState } from "react";
import { ChevronRight, ChevronLeft, Zap, HelpCircle } from "lucide-react";
import { COMPONENT_ICONS } from "../../data/constants";

/**
 * Step-by-step guided questionnaire for users who can't describe
 * their architecture in free-form text.
 *
 * Maps answers → structured architecture JSON (no Claude API needed).
 */

const QUESTIONS = [
  {
    id: "system_type",
    title: "What kind of AI system are you building?",
    subtitle: "Pick the closest match — we'll customize the threat model based on your answer.",
    type: "single",
    options: [
      { value: "chatbot", label: "Chatbot / Virtual Assistant", desc: "Answers questions, helps users, provides information" },
      { value: "rag", label: "RAG Application", desc: "Searches through documents to answer questions with your data" },
      { value: "coding", label: "Coding Assistant", desc: "Writes, reviews, or fixes code" },
      { value: "multi_agent", label: "Multi-Agent System", desc: "Multiple AI agents working together on complex tasks" },
      { value: "automation", label: "Workflow Automation", desc: "Automates business processes (emails, approvals, reports)" },
      { value: "other", label: "Other / Custom", desc: "Something else — we'll ask more questions" },
    ],
  },
  {
    id: "llm_provider",
    title: "Which AI model(s) does your system use?",
    subtitle: "Select all that apply.",
    type: "multi",
    options: [
      { value: "openai", label: "OpenAI (GPT-4, GPT-4o)" },
      { value: "anthropic", label: "Anthropic (Claude)" },
      { value: "azure_openai", label: "Azure OpenAI" },
      { value: "google", label: "Google (Gemini)" },
      { value: "aws_bedrock", label: "AWS Bedrock" },
      { value: "self_hosted", label: "Self-hosted / Open-source model" },
      { value: "other_llm", label: "Other" },
    ],
  },
  {
    id: "agent_count",
    title: "How many AI agents does your system have?",
    subtitle: "An 'agent' is an AI that can take actions — not just answer questions.",
    type: "single",
    options: [
      { value: "0", label: "None", desc: "Just an LLM with no autonomous actions" },
      { value: "1", label: "1 agent", desc: "Single agent with tool access" },
      { value: "2-3", label: "2-3 agents", desc: "Small team of specialized agents" },
      { value: "4+", label: "4+ agents", desc: "Complex multi-agent orchestration" },
    ],
  },
  {
    id: "tools",
    title: "What tools and integrations does your AI access?",
    subtitle: "Select everything your AI can read from or write to.",
    type: "multi",
    options: [
      { value: "email", label: "Email (Gmail, Outlook)" },
      { value: "slack", label: "Slack / Teams" },
      { value: "github", label: "GitHub / GitLab" },
      { value: "jira", label: "Jira / Linear / Asana" },
      { value: "crm", label: "CRM (Salesforce, HubSpot)" },
      { value: "database", label: "Database (SQL, NoSQL)" },
      { value: "file_system", label: "File System" },
      { value: "web_browse", label: "Web Browsing" },
      { value: "code_exec", label: "Code Execution" },
      { value: "payments", label: "Payments / Financial" },
      { value: "cloud_infra", label: "Cloud Infrastructure (AWS, Azure)" },
      { value: "custom_api", label: "Custom APIs" },
    ],
  },
  {
    id: "mcp_usage",
    title: "Are you using MCP (Model Context Protocol) servers?",
    subtitle: "MCP is how AI agents connect to tools like Gmail, Slack, GitHub etc.",
    type: "single",
    options: [
      { value: "yes", label: "Yes — we use MCP servers", desc: "Connected via MCP protocol" },
      { value: "no", label: "No — we use direct API integrations", desc: "Custom code for each integration" },
      { value: "unsure", label: "Not sure", desc: "We'll assume yes to be safe" },
    ],
  },
  {
    id: "data_stores",
    title: "What data storage does your AI use?",
    subtitle: "Select all types of data your AI reads from or writes to.",
    type: "multi",
    options: [
      { value: "vector_db", label: "Vector Database (Pinecone, AstraDB, ChromaDB)" },
      { value: "relational_db", label: "Relational Database (PostgreSQL, MySQL)" },
      { value: "document_store", label: "Document Store (MongoDB, DynamoDB)" },
      { value: "cache", label: "Cache (Redis, Memcached)" },
      { value: "object_storage", label: "Object Storage (S3, GCS)" },
      { value: "knowledge_base", label: "Knowledge Base / SharePoint" },
    ],
  },
  {
    id: "memory_type",
    title: "Does your AI remember things between conversations?",
    subtitle: "This affects memory poisoning risks.",
    type: "single",
    options: [
      { value: "none", label: "No memory", desc: "Each conversation starts fresh" },
      { value: "session", label: "Session memory only", desc: "Remembers within one conversation" },
      { value: "persistent", label: "Persistent memory", desc: "Remembers across conversations" },
      { value: "episodic", label: "Episodic / long-term memory", desc: "Learns and adapts over time" },
    ],
  },
  {
    id: "deployment",
    title: "Where is your system deployed?",
    subtitle: "This affects your trust boundary model.",
    type: "single",
    options: [
      { value: "cloud_managed", label: "Cloud (managed services)", desc: "AWS, Azure, GCP managed" },
      { value: "cloud_k8s", label: "Cloud (Kubernetes / EKS / ECS)", desc: "Self-managed containers" },
      { value: "on_prem", label: "On-premises", desc: "In your own data center" },
      { value: "hybrid", label: "Hybrid", desc: "Mix of cloud and on-prem" },
      { value: "serverless", label: "Serverless (Lambda, Cloud Functions)", desc: "Event-driven, no servers" },
    ],
  },
  {
    id: "oversight",
    title: "How much human oversight does your AI have?",
    subtitle: "This significantly affects autonomy-related risks.",
    type: "single",
    options: [
      { value: "full", label: "Full oversight", desc: "Humans approve every action" },
      { value: "partial", label: "Partial oversight", desc: "Humans approve sensitive actions only" },
      { value: "minimal", label: "Minimal oversight", desc: "Runs mostly autonomously with monitoring" },
      { value: "none", label: "No oversight", desc: "Fully autonomous, no human review" },
    ],
  },
  {
    id: "data_sensitivity",
    title: "What's the most sensitive data your AI handles?",
    subtitle: "Be honest — this determines how serious data disclosure threats are.",
    type: "single",
    options: [
      { value: "public", label: "Public data only", desc: "Nothing confidential" },
      { value: "internal", label: "Internal/company data", desc: "Business info, not regulated" },
      { value: "pii", label: "Personal data (PII)", desc: "Names, emails, addresses" },
      { value: "regulated", label: "Regulated data", desc: "Financial, health, legal data" },
    ],
  },
];

/**
 * Build architecture JSON from questionnaire answers
 */
function buildArchitecture(answers) {
  const components = [];
  const connections = [];
  const trust_boundaries = [];
  let idCounter = 0;
  const id = (prefix) => `${prefix}-${++idCounter}`;

  // Always add user
  const userId = id("user");
  components.push({ id: userId, type: "user", name: "End User", properties: { sensitivity: "low", external: true } });

  // LLM(s)
  const llmProviders = answers.llm_provider || [];
  const llmNames = { openai: "OpenAI GPT-4", anthropic: "Claude", azure_openai: "Azure OpenAI", google: "Gemini", aws_bedrock: "AWS Bedrock", self_hosted: "Self-hosted LLM", other_llm: "LLM Provider" };
  const llmIds = [];
  llmProviders.forEach((p) => {
    const llmId = id("llm");
    llmIds.push(llmId);
    components.push({ id: llmId, type: "llm", name: llmNames[p] || p, properties: { sensitivity: "high", external: p !== "self_hosted" } });
  });
  if (llmIds.length === 0) {
    const llmId = id("llm");
    llmIds.push(llmId);
    components.push({ id: llmId, type: "llm", name: "LLM Provider", properties: { sensitivity: "high", external: true } });
  }

  // Orchestrator (if multi-agent)
  const agentCount = answers.agent_count || "0";
  let orchestratorId = null;
  if (agentCount !== "0") {
    orchestratorId = id("orchestrator");
    components.push({ id: orchestratorId, type: "orchestrator", name: "Agent Orchestrator", properties: { sensitivity: "high", external: false } });
    connections.push({ source: userId, target: orchestratorId, label: "user_request", data_sensitivity: "medium" });
    llmIds.forEach((llmId) => {
      connections.push({ source: orchestratorId, target: llmId, label: "llm_call", data_sensitivity: "high" });
    });
  }

  // Agents
  const agentNames = { chatbot: ["Chat Agent"], rag: ["RAG Agent"], coding: ["Code Agent"], multi_agent: ["Research Agent", "Writer Agent", "QA Agent"], automation: ["Workflow Agent"], other: ["AI Agent"] };
  const numAgents = agentCount === "4+" ? 4 : agentCount === "2-3" ? 3 : agentCount === "1" ? 1 : 0;
  const names = agentNames[answers.system_type] || ["Agent"];
  const agentIds = [];
  for (let i = 0; i < Math.max(numAgents, names.length); i++) {
    if (i >= numAgents && numAgents > 0) break;
    const agentId = id("agent");
    agentIds.push(agentId);
    components.push({ id: agentId, type: "agent", name: names[i % names.length], properties: { sensitivity: "high", external: false, memory_type: answers.memory_type || "none", autonomy: answers.oversight === "none" ? "high" : answers.oversight === "minimal" ? "high" : "medium" } });
    if (orchestratorId) {
      connections.push({ source: orchestratorId, target: agentId, label: "task_delegation", data_sensitivity: "medium" });
    } else {
      connections.push({ source: userId, target: agentId, label: "user_request", data_sensitivity: "medium" });
    }
    llmIds.forEach((llmId) => {
      connections.push({ source: agentId, target: llmId, label: "llm_call", data_sensitivity: "high" });
    });
  }

  // If no agents, connect user directly to LLM
  if (agentIds.length === 0 && !orchestratorId) {
    llmIds.forEach((llmId) => {
      connections.push({ source: userId, target: llmId, label: "query", data_sensitivity: "medium" });
    });
  }

  // Gateway if there's oversight
  if (answers.oversight === "full" || answers.oversight === "partial") {
    const gatewayId = id("gateway");
    components.push({ id: gatewayId, type: "gateway", name: "API Gateway", properties: { sensitivity: "medium", external: false } });
    const monitorId = id("monitor");
    components.push({ id: monitorId, type: "monitor", name: "Human Review", properties: { sensitivity: "medium", external: false } });
  }

  // MCP servers / Tools
  const tools = answers.tools || [];
  const mcpUsed = answers.mcp_usage !== "no";
  const toolMap = { email: "Email Service", slack: "Slack/Teams", github: "GitHub", jira: "Jira", crm: "CRM System", database: "Database", file_system: "File System", web_browse: "Web Browser", code_exec: "Code Executor", payments: "Payment System", cloud_infra: "Cloud Infra", custom_api: "Custom API" };
  const toolSensitivity = { payments: "high", database: "high", cloud_infra: "high", crm: "high", email: "medium", github: "medium" };

  tools.forEach((tool) => {
    const toolId = id(mcpUsed ? "mcp" : "tool");
    const sens = toolSensitivity[tool] || "medium";
    components.push({ id: toolId, type: mcpUsed ? "mcp_server" : "tool", name: (mcpUsed ? "MCP: " : "") + (toolMap[tool] || tool), properties: { sensitivity: sens, external: true } });
    const connectTo = agentIds.length > 0 ? agentIds[0] : orchestratorId || llmIds[0];
    connections.push({ source: connectTo, target: toolId, label: "tool_call", data_sensitivity: sens });
  });

  // Data stores
  const stores = answers.data_stores || [];
  const storeMap = { vector_db: "Vector Database", relational_db: "SQL Database", document_store: "Document Store", cache: "Redis Cache", object_storage: "Object Storage", knowledge_base: "Knowledge Base" };
  stores.forEach((store) => {
    const storeId = id("store");
    components.push({ id: storeId, type: "data_store", name: storeMap[store] || store, properties: { sensitivity: answers.data_sensitivity === "regulated" ? "high" : "medium", external: false } });
    const connectTo = agentIds.length > 0 ? agentIds[0] : llmIds[0];
    connections.push({ source: connectTo, target: storeId, label: store === "vector_db" ? "vector_search" : "query", data_sensitivity: "medium" });
  });

  // Memory component
  if (answers.memory_type && answers.memory_type !== "none") {
    const memId = id("memory");
    components.push({ id: memId, type: "memory", name: answers.memory_type === "episodic" ? "Episodic Memory" : answers.memory_type === "persistent" ? "Persistent Memory" : "Session Memory", properties: { sensitivity: "high", external: false } });
    agentIds.forEach((aid) => {
      connections.push({ source: aid, target: memId, label: "memory_read_write", data_sensitivity: "high" });
    });
  }

  // Trust boundaries
  const internalIds = components.filter((c) => !c.properties.external).map((c) => c.id);
  const externalIds = components.filter((c) => c.properties.external).map((c) => c.id);
  if (internalIds.length > 0) trust_boundaries.push({ id: "internal", name: "Internal Network", component_ids: internalIds });
  if (externalIds.length > 0) trust_boundaries.push({ id: "external", name: "External Services", component_ids: externalIds });

  // Determine pattern
  const pattern = agentIds.length > 1 ? "multi-agent" : agentIds.length === 1 ? "single-agent" : "simple-llm";
  const sysType = answers.system_type || "custom";
  const typeNames = { chatbot: "AI Chatbot", rag: "RAG Application", coding: "Coding Assistant", multi_agent: "Multi-Agent System", automation: "Workflow Automation", other: "AI System" };

  return {
    system_name: typeNames[sysType] || "AI System",
    pattern,
    description: `${typeNames[sysType] || "AI System"} with ${llmProviders.length || 1} LLM provider(s), ${agentIds.length} agent(s), and ${tools.length} tool integration(s).`,
    components,
    connections,
    trust_boundaries,
  };
}


export default function Questionnaire({ onComplete }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState({});

  const question = QUESTIONS[currentStep];
  const progress = ((currentStep + 1) / QUESTIONS.length) * 100;

  const handleSelect = (value) => {
    if (question.type === "single") {
      setAnswers((prev) => ({ ...prev, [question.id]: value }));
    } else {
      const current = answers[question.id] || [];
      const updated = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      setAnswers((prev) => ({ ...prev, [question.id]: updated }));
    }
  };

  const isSelected = (value) => {
    if (question.type === "single") return answers[question.id] === value;
    return (answers[question.id] || []).includes(value);
  };

  const canProceed = question.type === "single"
    ? !!answers[question.id]
    : (answers[question.id] || []).length > 0;

  const handleNext = () => {
    if (currentStep < QUESTIONS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      const architecture = buildArchitecture(answers);
      onComplete(architecture);
    }
  };

  const isLast = currentStep === QUESTIONS.length - 1;

  return (
    <div className="max-w-2xl mx-auto">
      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex justify-between text-xs text-slate-400 mb-1.5">
          <span>Question {currentStep + 1} of {QUESTIONS.length}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Question */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-lg shadow-slate-200/50 p-7">
        <h2 className="text-lg font-bold text-slate-800 mb-1">{question.title}</h2>
        <p className="text-sm text-slate-500 mb-5">{question.subtitle}</p>

        <div className="space-y-3">
          {question.options.map((opt) => (
            <button
              key={opt.value}
              onClick={() => handleSelect(opt.value)}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 ${
                isSelected(opt.value)
                  ? "border-indigo-500 bg-indigo-50/50 shadow-sm shadow-indigo-100"
                  : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <p className="font-medium text-sm text-slate-800">{opt.label}</p>
              {opt.desc && <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>}
            </button>
          ))}
        </div>

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          <button
            onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
            disabled={currentStep === 0}
            className="flex items-center gap-1 px-4 py-2 text-sm border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 disabled:opacity-30 transition-all"
          >
            <ChevronLeft size={14} /> Back
          </button>

          <button
            onClick={handleNext}
            disabled={!canProceed}
            className="flex items-center gap-1.5 px-6 py-2.5 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 shadow-sm shadow-indigo-500/20 transition-all"
          >
            {isLast ? <><Zap size={14} /> Generate Threat Model</> : <>Next <ChevronRight size={14} /></>}
          </button>
        </div>
      </div>

      {/* Tip */}
      <div className="mt-4 flex items-start gap-2.5 p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-xl">
        <HelpCircle size={14} className="text-slate-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-slate-600">
          {question.type === "multi" ? "Select all that apply. You can change your answers later." : "Pick the closest match. Don't worry about being exact — this is a starting point."}
        </p>
      </div>
    </div>
  );
}

export { buildArchitecture };
