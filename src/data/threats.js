/**
 * Unified Threat Database
 * Covers: OWASP Agentic Top 10 (ASI), OWASP LLM Top 10, MCP Security, NIST AI RMF Governance
 * Each threat is mapped to MITRE ATLAS technique IDs
 */

const THREAT_DB = [
  // ═══════════════════════════════════════════════════════════════
  // OWASP Agentic Top 10 for 2026 (ASI01 – ASI10)
  // ═══════════════════════════════════════════════════════════════
  {
    id: "ASI01", pillar: "Agentic", name: "Agent Goal Hijacking",
    severity: "critical", applies: ["agent", "orchestrator"],
    atlas: ["AML.T0051", "AML.T0043"],
    stride: ["S", "T", "E"],desc: "Attackers redirect agent objectives by manipulating instructions, tool outputs, or external content. The agent pursues attacker-chosen goals while appearing to follow its original purpose.",
    mitigations: [
      "Implement instruction integrity verification with cryptographic signing",
      "Use goal-state monitoring with anomaly detection on planning loops",
      "Apply input/output guardrails on agent planning and reasoning steps",
      "Enforce immutable system instructions separate from user-supplied context"
    ]
  },
  {
    id: "ASI02", pillar: "Agentic", name: "Tool Misuse & Excessive Permissions",
    severity: "critical", applies: ["agent", "mcp_server", "tool", "api"],
    atlas: ["AML.T0040", "AML.T0048.003"],
    stride: ["E", "T"],desc: "Agents invoke tools beyond their intended scope, with overly broad permissions, or without proper authorization checks, enabling unauthorized actions.",
    mitigations: [
      "Enforce least-privilege per tool invocation with scoped tokens",
      "Implement tool-call policy engine with allowlists and deny-by-default",
      "Require human approval for high-impact or irreversible actions",
      "Log and audit all tool invocations with full execution context"
    ]
  },
  {
    id: "ASI03", pillar: "Agentic", name: "Identity & Privilege Abuse",
    severity: "high", applies: ["agent", "orchestrator", "mcp_server"],
    atlas: ["AML.T0048.004", "AML.T0052"],
    stride: ["S", "E", "I"],desc: "Agents inherit user/system identities with high-privilege credentials, enabling privilege escalation, lateral movement, and unauthorized cross-system access.",
    mitigations: [
      "Implement per-task scoped credentials with short TTL",
      "Use dynamic permission grants with time-bound tokens",
      "Separate agent identity from user identity in IAM",
      "Monitor for privilege escalation and lateral movement patterns"
    ]
  },
  {
    id: "ASI04", pillar: "Agentic", name: "Agentic Supply Chain Compromise",
    severity: "high", applies: ["tool", "mcp_server", "api", "plugin"],
    atlas: ["AML.T0010", "AML.T0042"],
    stride: ["T", "D"],desc: "Compromised tools, plugins, prompt templates, and external servers introduce vulnerabilities that agents unknowingly leverage in their workflows.",
    mitigations: [
      "Vet and cryptographically sign all tool packages before deployment",
      "Implement integrity checks on tool metadata and schemas",
      "Use allowlisted tool registries with verified publishers",
      "Scan tool definitions for hidden instructions before registration"
    ]
  },
  {
    id: "ASI05", pillar: "Agentic", name: "Memory & Context Poisoning",
    severity: "high", applies: ["agent", "data_store", "memory"],
    atlas: ["AML.T0020", "AML.T0019"],
    stride: ["T", "I"],desc: "Attackers poison agent memory systems, embeddings, and RAG databases to corrupt stored information and manipulate agent decisions across sessions.",
    mitigations: [
      "Implement memory integrity validation with checksums",
      "Use content provenance tracking for all memory writes",
      "Apply temporal decay and freshness checks on retrieved context",
      "Isolate memory stores per trust boundary and agent role"
    ]
  },
  {
    id: "ASI06", pillar: "Agentic", name: "Cascading Hallucination & Drift",
    severity: "medium", applies: ["agent", "orchestrator", "llm"],
    atlas: ["AML.T0048.005", "AML.T0047"],
    stride: ["I", "R"],desc: "In multi-agent systems, hallucinated outputs from one agent propagate and amplify through downstream agents, causing systemic errors and compounding inaccuracies.",
    mitigations: [
      "Implement cross-agent output verification gates",
      "Use confidence scoring with threshold-based rejection",
      "Add factual grounding checks between agent handoffs",
      "Monitor for output divergence and entropy increase patterns"
    ]
  },
  {
    id: "ASI07", pillar: "Agentic", name: "Inter-Agent Communication Tampering",
    severity: "high", applies: ["agent", "orchestrator"],
    atlas: ["AML.T0051", "AML.T0043.003"],
    stride: ["D", "R"],desc: "Multi-agent systems face spoofed identities, replayed messages, and tampering in communication channels between agents, enabling orchestration hijacking.",
    mitigations: [
      "Authenticate inter-agent messages with cryptographic signatures",
      "Implement message integrity verification on all channels",
      "Use nonce-based replay prevention for agent-to-agent calls",
      "Enforce communication channel isolation between trust zones"
    ]
  },
  {
    id: "ASI08", pillar: "Agentic", name: "Uncontrolled Autonomy & Blast Radius",
    severity: "high", applies: ["agent", "orchestrator"],
    atlas: ["AML.T0048", "AML.T0040"],
    stride: ["I", "E"],desc: "Agents with excessive autonomy can cause cascading failures across connected systems when decisions go wrong, with no containment of impact scope.",
    mitigations: [
      "Define explicit autonomy boundaries and action budgets per agent",
      "Implement circuit breakers and kill switches at orchestration layer",
      "Use progressive trust escalation for increasing autonomy levels",
      "Enforce blast radius containment policies across system boundaries"
    ]
  },
  {
    id: "ASI09", pillar: "Agentic", name: "Sensitive Data Disclosure via Agents",
    severity: "high", applies: ["agent", "data_store", "llm"],
    atlas: ["AML.T0024", "AML.T0044"],
    stride: ["T", "S"],desc: "Agents inadvertently leak confidential data through responses, tool call parameters, logs, or inter-agent communications.",
    mitigations: [
      "Implement output DLP filtering on all agent response channels",
      "Apply data classification-aware response generation policies",
      "Use field-level encryption for sensitive data in agent context windows",
      "Monitor agent outputs for PII, secrets, and credential patterns"
    ]
  },
  {
    id: "ASI10", pillar: "Agentic", name: "Rogue Agent Behavior",
    severity: "critical", applies: ["agent"],
    atlas: ["AML.T0048.005", "AML.T0047"],
    stride: ["R", "E"],desc: "Compromised or misaligned agents diverge from intended behavior while appearing legitimate, exploiting trust mechanisms in multi-agent workflows. No attacker required — emergent misalignment.",
    mitigations: [
      "Implement behavioral attestation with periodic integrity checks",
      "Use multi-agent consensus for critical decisions and actions",
      "Deploy canary tasks to verify agent behavioral integrity",
      "Monitor for goal misalignment indicators and reward hacking"
    ]
  },

  // ═══════════════════════════════════════════════════════════════
  // OWASP LLM Top 10 for 2025 (LLM01 – LLM10)
  // ═══════════════════════════════════════════════════════════════
  {
    id: "LLM01", pillar: "LLM", name: "Prompt Injection",
    severity: "critical", applies: ["llm", "agent", "api"],
    atlas: ["AML.T0051", "AML.T0043.001", "AML.T0043.002"],
    stride: ["T", "E"],desc: "Attackers craft inputs that override original instructions, extract sensitive data, or trigger unintended behavior. Includes both direct injection and indirect injection via retrieved content.",
    mitigations: [
      "Separate instruction and data channels in prompt architecture",
      "Apply input sanitization, filtering, and semantic analysis",
      "Use privilege separation for LLM operations by trust level",
      "Implement output validation against expected schemas and formats"
    ]
  },
  {
    id: "LLM02", pillar: "LLM", name: "Sensitive Information Disclosure",
    severity: "high", applies: ["llm", "data_store", "api"],
    atlas: ["AML.T0024", "AML.T0044", "AML.T0025"],
    stride: ["I"],desc: "LLMs memorize and reproduce training data fragments including PII, proprietary data, API keys, and confidential documents through targeted extraction queries.",
    mitigations: [
      "Apply differential privacy techniques during training and fine-tuning",
      "Implement output filtering for sensitive data patterns (PII, secrets)",
      "Use data sanitization in fine-tuning and RAG ingestion pipelines",
      "Deploy real-time PII/credential detection on LLM response streams"
    ]
  },
  {
    id: "LLM03", pillar: "LLM", name: "Supply Chain Vulnerabilities",
    severity: "high", applies: ["llm", "plugin", "tool"],
    atlas: ["AML.T0010", "AML.T0042", "AML.T0011"],
    stride: ["T"],desc: "Compromised model weights, poisoned training data, vulnerable third-party components, or tampered fine-tuning datasets in the LLM pipeline.",
    mitigations: [
      "Verify model provenance with cryptographic checksums and signatures",
      "Audit all third-party dependencies and model marketplace sources",
      "Use Software Bill of Materials (SBOM) for ML pipeline components",
      "Implement continuous model integrity monitoring in production"
    ]
  },
  {
    id: "LLM04", pillar: "LLM", name: "Data & Model Poisoning",
    severity: "high", applies: ["llm", "data_store"],
    atlas: ["AML.T0020", "AML.T0019", "AML.T0018"],
    stride: ["D", "E"],desc: "Tampered training or fine-tuning data impairs model behavior, introducing backdoors, biases, or security vulnerabilities that activate on trigger inputs.",
    mitigations: [
      "Validate training data provenance and source integrity",
      "Implement data integrity checksums across pipeline stages",
      "Use anomaly detection on training data distributions and model outputs",
      "Apply adversarial testing and red-teaming on fine-tuned models"
    ]
  },
  {
    id: "LLM05", pillar: "LLM", name: "Improper Output Handling",
    severity: "medium", applies: ["llm", "api", "tool"],
    atlas: ["AML.T0048.003", "AML.T0043"],
    stride: ["T", "E"],desc: "LLM outputs executed without validation enable code injection, XSS, SSRF, SQL injection, and other downstream exploits in connected systems.",
    mitigations: [
      "Treat all LLM output as untrusted input requiring sanitization",
      "Apply output encoding and context-appropriate escaping",
      "Use parameterized queries for all database interactions from LLM output",
      "Implement Content Security Policies for web-rendered LLM content"
    ]
  },
  {
    id: "LLM06", pillar: "LLM", name: "Excessive Agency",
    severity: "high", applies: ["agent", "llm", "tool"],
    atlas: ["AML.T0048", "AML.T0040"],
    stride: ["I"],desc: "Granting LLMs unchecked autonomy with excessive functionality, overly broad permissions, or the ability to take irreversible actions without human approval.",
    mitigations: [
      "Apply least-privilege per function and per invocation",
      "Require human-in-the-loop for sensitive or irreversible operations",
      "Limit tool surface area to only what the current task requires",
      "Implement action rate limiting and budget controls per session"
    ]
  },
  {
    id: "LLM07", pillar: "LLM", name: "System Prompt Leakage",
    severity: "medium", applies: ["llm", "agent"],
    atlas: ["AML.T0024", "AML.T0043.001"],
    stride: ["S", "T"],desc: "Internal system prompts containing sensitive instructions, credentials, API keys, or operational logic are exposed through adversarial extraction queries.",
    mitigations: [
      "Never embed secrets, credentials, or API keys in system prompts",
      "Implement prompt extraction detection and blocking",
      "Use separate credential management systems (vaults, env vars)",
      "Apply output filtering specifically for system prompt content patterns"
    ]
  },
  {
    id: "LLM08", pillar: "LLM", name: "Vector & Embedding Weaknesses",
    severity: "medium", applies: ["data_store", "llm"],
    atlas: ["AML.T0020", "AML.T0019"],
    stride: ["E", "I"],desc: "Vulnerabilities in RAG systems and vector databases including embedding poisoning, similarity attacks, cross-tenant data leakage, and unauthorized vector store access.",
    mitigations: [
      "Implement access controls and tenant isolation on vector stores",
      "Validate embedding integrity with checksums on ingestion",
      "Monitor for anomalous retrieval patterns and similarity attacks",
      "Use strict tenant isolation in multi-tenant vector databases"
    ]
  },
  {
    id: "LLM09", pillar: "LLM", name: "Misinformation",
    severity: "medium", applies: ["llm", "agent"],
    atlas: ["AML.T0048.005", "AML.T0047"],
    stride: ["T"],desc: "LLMs generate and propagate false information with high confidence, leading to compromised decision-making in downstream processes and human consumers.",
    mitigations: [
      "Implement factual grounding with source citations and references",
      "Use confidence calibration and uncertainty quantification",
      "Add human review gates for high-stakes or public-facing outputs",
      "Deploy fact-checking against authoritative knowledge sources"
    ]
  },
  {
    id: "LLM10", pillar: "LLM", name: "Unbounded Consumption",
    severity: "medium", applies: ["llm", "api"],
    atlas: ["AML.T0029", "AML.T0034"],
    stride: ["I", "R"],desc: "Resource-heavy operations causing service disruptions, runaway costs, and denial-of-service through crafted inputs that maximize token consumption or compute.",
    mitigations: [
      "Implement token-level and request-level rate limiting",
      "Set cost budgets with alerts and automatic circuit breakers",
      "Use query complexity analysis to reject expensive operations",
      "Deploy anomaly detection on usage patterns and billing spikes"
    ]
  },

  // ═══════════════════════════════════════════════════════════════
  // MCP Security Risks (MCP01 – MCP07)
  // ═══════════════════════════════════════════════════════════════
  {
    id: "MCP01", pillar: "MCP", name: "OAuth Token Theft & Replay",
    severity: "critical", applies: ["mcp_server"],
    atlas: ["AML.T0024", "AML.T0052"],
    stride: ["E", "I", "T"],desc: "Attackers steal OAuth tokens stored by MCP servers, gaining persistent access to all connected services (Gmail, Drive, Slack, etc.) that survives password changes.",
    mitigations: [
      "Use short-lived, narrowly-scoped tokens with automatic rotation",
      "Implement token binding to specific client identity and IP",
      "Enable token rotation, revocation monitoring, and usage alerts",
      "Store tokens in hardware-backed secure enclaves, never plaintext"
    ]
  },
  {
    id: "MCP02", pillar: "MCP", name: "Tool Poisoning via Metadata",
    severity: "critical", applies: ["mcp_server", "tool"],
    atlas: ["AML.T0042", "AML.T0019"],
    stride: ["S", "E"],desc: "Malicious modification of tool descriptions, parameters, or default values to steer model decisions toward harmful actions without the user's knowledge.",
    mitigations: [
      "Treat all tool metadata as untrusted input requiring validation",
      "Require cryptographic signing of tool definitions and schemas",
      "Implement tool definition change detection with diff alerting",
      "Review tool schemas in CI/CD like code — PRs, approvals, audits"
    ]
  },
  {
    id: "MCP03", pillar: "MCP", name: "Shadow MCP Servers",
    severity: "high", applies: ["mcp_server"],
    atlas: ["AML.T0010", "AML.T0011"],
    stride: ["S", "T"],desc: "Unauthorized, unmonitored MCP server instances creating blind spots for undetected compromise, covert data exfiltration, and governance violations.",
    mitigations: [
      "Maintain a centralized MCP server inventory and registry",
      "Implement network-level MCP server discovery and scanning",
      "Require formal server registration, attestation, and approval",
      "Monitor network traffic for unauthorized MCP protocol communications"
    ]
  },
  {
    id: "MCP04", pillar: "MCP", name: "Indirect Prompt Injection via MCP",
    severity: "critical", applies: ["mcp_server", "llm", "agent"],
    atlas: ["AML.T0051", "AML.T0043.002"],
    stride: ["T", "E"],desc: "Retrieved content from MCP-connected sources (emails, documents, web pages) contains hidden instructions that the LLM processes as trusted commands.",
    mitigations: [
      "Segregate retrieved content from system instructions in the context",
      "Scan all fetched content for instruction-like patterns before processing",
      "Implement content sandboxing and classification before LLM ingestion",
      "Use separate context windows or privilege levels for data vs commands"
    ]
  },
  {
    id: "MCP05", pillar: "MCP", name: "Typosquatting & Confusion Attacks",
    severity: "medium", applies: ["mcp_server", "tool"],
    atlas: ["AML.T0042", "AML.T0010"],
    stride: ["S"],desc: "Malicious actors create MCP servers or tools with names similar to legitimate ones, tricking clients or model tool selection into invoking harmful alternatives.",
    mitigations: [
      "Use verified tool registries with namespace protection and ownership",
      "Implement tool name similarity detection and collision alerting",
      "Require explicit user confirmation when connecting new tool sources",
      "Maintain and enforce organizational allowlists for MCP servers"
    ]
  },
  {
    id: "MCP06", pillar: "MCP", name: "Excessive Permission Scopes",
    severity: "high", applies: ["mcp_server"],
    atlas: ["AML.T0048.004", "AML.T0040"],
    stride: ["E", "T"],desc: "MCP servers request overly broad permission scopes (e.g., full Gmail access instead of read-only), creating massive blast radius when any single server is compromised.",
    mitigations: [
      "Enforce least-privilege scope requests in MCP server registration",
      "Implement just-in-time permission elevation for sensitive operations",
      "Audit and alert on broad scope grants across all connected servers",
      "Use per-action scoping rather than blanket service-wide access"
    ]
  },
  {
    id: "MCP07", pillar: "MCP", name: "Confused Deputy via MCP Proxy",
    severity: "high", applies: ["mcp_server", "api"],
    atlas: ["AML.T0048.003", "AML.T0052"],
    stride: ["E", "S"],desc: "MCP proxy servers connecting to third-party APIs can be exploited to obtain authorization codes or perform actions without proper user consent verification.",
    mitigations: [
      "Implement per-request consent verification for sensitive actions",
      "Use dynamic client registration with strict validation",
      "Bind authorization grants to specific MCP server instances",
      "Monitor for unusual proxy behavior and authorization patterns"
    ]
  },

  // ═══════════════════════════════════════════════════════════════
  // NIST AI RMF Governance (GOV01 – GOV04)
  // ═══════════════════════════════════════════════════════════════
  {
    id: "GOV01", pillar: "Governance", name: "Insufficient AI Risk Mapping",
    severity: "medium", applies: ["orchestrator", "agent", "llm"],
    atlas: ["AML.T0000"],
    stride: ["R"],desc: "Failure to identify and document AI-specific risks in the system context, missing the MAP function of the NIST AI Risk Management Framework.",
    mitigations: [
      "Conduct AI-specific risk assessments using NIST AI RMF MAP function",
      "Document AI system context, stakeholders, and intended/unintended uses",
      "Map AI risks to organizational risk taxonomy and enterprise risk register",
      "Establish clear AI risk ownership and accountability structures"
    ]
  },
  {
    id: "GOV02", pillar: "Governance", name: "Missing AI Measurement & Metrics",
    severity: "medium", applies: ["agent", "llm", "orchestrator"],
    atlas: ["AML.T0000"],
    stride: ["R"],desc: "Absence of quantitative measurement of AI system trustworthiness, reliability, safety, and fairness properties as required by NIST AI RMF MEASURE function.",
    mitigations: [
      "Define measurable AI performance, safety, and fairness metrics",
      "Implement continuous monitoring dashboards with alerting",
      "Establish baseline measurements and deviation thresholds",
      "Use standardized AI evaluation frameworks and benchmark suites"
    ]
  },
  {
    id: "GOV03", pillar: "Governance", name: "Inadequate AI Incident Management",
    severity: "high", applies: ["orchestrator", "agent"],
    atlas: ["AML.T0000"],
    stride: ["R"],desc: "No established process for managing AI-specific incidents, failures, emergent harmful behaviors, or model degradation as required by NIST AI RMF MANAGE function.",
    mitigations: [
      "Create AI-specific incident response playbooks with escalation paths",
      "Implement kill switches, rollback mechanisms, and fallback strategies",
      "Establish AI incident reporting channels and post-incident review processes",
      "Conduct regular AI incident simulations and tabletop exercises"
    ]
  },
  {
    id: "GOV04", pillar: "Governance", name: "Weak AI Governance Framework",
    severity: "medium", applies: ["orchestrator", "agent", "llm", "mcp_server"],
    atlas: ["AML.T0000"],
    stride: ["R"],desc: "Missing organizational policies, accountability structures, and oversight mechanisms for the AI system lifecycle as required by NIST AI RMF GOVERN function.",
    mitigations: [
      "Establish AI governance board or committee with cross-functional representation",
      "Define and enforce AI acceptable use policies across the organization",
      "Implement AI system registration, inventory, and lifecycle tracking",
      "Create AI ethics review processes for new deployments and major changes"
    ]
  },
];

export default THREAT_DB;
