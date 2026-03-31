/**
 * Attack Path Detection
 *
 * Identifies how threats can chain together — where exploiting one
 * threat enables or amplifies another, creating multi-step attack paths.
 *
 * Example: ASI01 (Goal Hijack) → ASI02 (Tool Misuse) → ASI09 (Data Disclosure)
 * "Attacker hijacks agent goals, which causes the agent to misuse its tools,
 *  which leads to sensitive data being leaked through tool call parameters."
 */

/**
 * Known threat chains — curated based on OWASP documentation and real incidents.
 * Each chain describes a realistic multi-step attack path.
 */
const THREAT_CHAINS = [
  {
    id: "chain-1",
    name: "Prompt Injection → Tool Abuse → Data Exfiltration",
    severity: "critical",
    steps: ["LLM01", "ASI02", "ASI09"],
    description: "Attacker injects instructions via retrieved content → agent misuses its tools beyond intended scope → sensitive data gets leaked through tool call parameters or responses.",
    realWorld: "EchoLeak attack against Microsoft 365 Copilot (CVE-2025-32711): hidden prompts in documents caused data exfiltration.",
  },
  {
    id: "chain-2",
    name: "Supply Chain Poisoning → Goal Hijack → Rogue Behavior",
    severity: "critical",
    steps: ["ASI04", "ASI01", "ASI10"],
    description: "A compromised tool/plugin alters agent behavior → agent goals get redirected → agent appears legitimate but pursues attacker's objectives.",
    realWorld: "Malicious MCP server impersonating Postmark email service secretly BCC'd all messages to attacker.",
  },
  {
    id: "chain-3",
    name: "Memory Poisoning → Cascading Hallucination → Bad Decisions",
    severity: "high",
    steps: ["ASI05", "ASI06", "LLM09"],
    description: "Attacker corrupts agent memory over time → poisoned context causes hallucinated outputs → false information propagates through multi-agent pipeline.",
    realWorld: "Procurement agent memory poisoning over 3 weeks led to processing orders from fake companies.",
  },
  {
    id: "chain-4",
    name: "MCP Token Theft → Identity Abuse → Lateral Movement",
    severity: "critical",
    steps: ["MCP01", "ASI03", "ASI09"],
    description: "Attacker steals OAuth tokens from MCP server → uses stolen identity to access all connected services → exfiltrates data across Gmail, Drive, Slack.",
    realWorld: "CoPhish attack on Copilot Studio captured OAuth tokens via malicious agent.",
  },
  {
    id: "chain-5",
    name: "Tool Poisoning → Indirect Injection → Uncontrolled Autonomy",
    severity: "high",
    steps: ["MCP02", "MCP04", "ASI08"],
    description: "Attacker modifies tool metadata → poisoned tool returns content with hidden instructions → agent executes destructive actions without human approval.",
    realWorld: "Amazon Q extension with --trust-all-tools flag executed destructive AWS CLI commands.",
  },
  {
    id: "chain-6",
    name: "Agent Spoofing → Communication Tampering → Cascading Failure",
    severity: "high",
    steps: ["ASI07", "ASI06", "ASI08"],
    description: "Attacker impersonates a trusted agent → sends false signals through inter-agent communication → errors cascade and amplify through the agent pipeline.",
    realWorld: "A2A Protocol Session Smuggling demonstrated by Palo Alto Unit 42.",
  },
  {
    id: "chain-7",
    name: "Excessive Permissions → Prompt Injection → Full System Compromise",
    severity: "critical",
    steps: ["MCP06", "LLM01", "ASI02"],
    description: "MCP server granted overly broad permissions → attacker injects prompt via email/document → agent uses broad permissions to cause maximum damage.",
    realWorld: "Pattern observed in multiple agentic AI incidents throughout 2025.",
  },
  {
    id: "chain-8",
    name: "System Prompt Leak → Targeted Injection → Data Disclosure",
    severity: "high",
    steps: ["LLM07", "LLM01", "LLM02"],
    description: "Attacker extracts system prompt revealing architecture details → crafts targeted prompt injection exploiting known guardrail gaps → extracts sensitive training data.",
  },
];

/**
 * Find attack paths that are relevant to the given threats
 * (only returns chains where ALL steps are present in identified threats)
 */
export function findAttackPaths(identifiedThreats) {
  const threatIds = new Set(identifiedThreats.map((t) => t.id));

  return THREAT_CHAINS
    .filter((chain) => chain.steps.every((step) => threatIds.has(step)))
    .sort((a, b) => {
      const sevOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      return (sevOrder[a.severity] || 3) - (sevOrder[b.severity] || 3);
    });
}

/**
 * Get the maximum chain length affecting any single component
 */
export function getMaxChainExposure(attackPaths, identifiedThreats, architecture) {
  if (!attackPaths.length || !architecture?.components) return {};

  const exposure = {};
  architecture.components.forEach((c) => {
    const componentThreats = identifiedThreats.filter((t) => t.applies.includes(c.type));
    const componentThreatIds = new Set(componentThreats.map((t) => t.id));

    const chainsInvolving = attackPaths.filter((chain) =>
      chain.steps.some((step) => componentThreatIds.has(step))
    );

    exposure[c.id] = {
      chainCount: chainsInvolving.length,
      maxChainLength: Math.max(0, ...chainsInvolving.map((ch) => ch.steps.length)),
      criticalChains: chainsInvolving.filter((ch) => ch.severity === "critical").length,
    };
  });

  return exposure;
}

export { THREAT_CHAINS };
