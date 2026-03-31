/**
 * Compliance framework mappings for each threat.
 * Maps threat IDs to relevant compliance requirements.
 */

export const COMPLIANCE_FRAMEWORKS = {
  eu_ai_act: { name: "EU AI Act", abbr: "EU AI", color: "#2563EB" },
  soc2: { name: "SOC 2 Type II", abbr: "SOC2", color: "#7C3AED" },
  iso42001: { name: "ISO 42001", abbr: "ISO", color: "#059669" },
  nist_ai_rmf: { name: "NIST AI RMF", abbr: "NIST", color: "#DC2626" },
};

/**
 * Which compliance requirements does each threat relate to?
 * This helps organizations prioritize based on their regulatory needs.
 */
export const THREAT_COMPLIANCE = {
  ASI01: { eu_ai_act: "Art. 15 — Accuracy & robustness", soc2: "CC6.1 — Logical access controls", iso42001: "A.6.2.6 — AI system security", nist_ai_rmf: "MAP 1.1, MANAGE 2.2" },
  ASI02: { eu_ai_act: "Art. 15 — Cybersecurity measures", soc2: "CC6.3 — Role-based access", iso42001: "A.6.2.7 — Access management", nist_ai_rmf: "MANAGE 2.3" },
  ASI03: { eu_ai_act: "Art. 15 — Cybersecurity measures", soc2: "CC6.1 — Identity management", iso42001: "A.6.2.7 — Access management", nist_ai_rmf: "MANAGE 2.4" },
  ASI04: { eu_ai_act: "Art. 15 — Supply chain security", soc2: "CC9.2 — Vendor management", iso42001: "A.6.2.4 — AI supply chain", nist_ai_rmf: "MAP 3.4, MANAGE 4.1" },
  ASI05: { eu_ai_act: "Art. 10 — Data governance", soc2: "CC6.7 — Data integrity", iso42001: "A.6.2.5 — Data management", nist_ai_rmf: "MAP 2.3, MEASURE 2.6" },
  ASI06: { eu_ai_act: "Art. 15 — Accuracy requirements", soc2: "CC7.2 — Monitoring", iso42001: "A.6.2.8 — AI performance", nist_ai_rmf: "MEASURE 2.5" },
  ASI07: { eu_ai_act: "Art. 15 — Cybersecurity", soc2: "CC6.6 — System boundaries", iso42001: "A.6.2.6 — System security", nist_ai_rmf: "MANAGE 2.2" },
  ASI08: { eu_ai_act: "Art. 14 — Human oversight", soc2: "CC7.4 — Incident response", iso42001: "A.6.2.3 — Human oversight", nist_ai_rmf: "GOVERN 1.4, MANAGE 4.2" },
  ASI09: { eu_ai_act: "Art. 10 — Data governance", soc2: "CC6.5 — Data protection", iso42001: "A.6.2.5 — Data management", nist_ai_rmf: "MAP 2.3, MANAGE 2.4" },
  ASI10: { eu_ai_act: "Art. 14 — Human oversight", soc2: "CC7.2 — Anomaly detection", iso42001: "A.6.2.3 — Oversight controls", nist_ai_rmf: "GOVERN 1.4, MEASURE 2.7" },

  LLM01: { eu_ai_act: "Art. 15 — Robustness against attacks", soc2: "CC6.1 — Input validation", iso42001: "A.6.2.6 — Security controls", nist_ai_rmf: "MANAGE 2.2" },
  LLM02: { eu_ai_act: "Art. 10 — Data protection", soc2: "CC6.5 — Confidentiality", iso42001: "A.6.2.5 — Data protection", nist_ai_rmf: "MAP 2.3" },
  LLM03: { eu_ai_act: "Art. 15 — Supply chain integrity", soc2: "CC9.2 — Third-party risk", iso42001: "A.6.2.4 — Supply chain", nist_ai_rmf: "MAP 3.4" },
  LLM04: { eu_ai_act: "Art. 10 — Training data governance", soc2: "CC6.7 — Data integrity", iso42001: "A.6.2.5 — Data management", nist_ai_rmf: "MAP 2.3, MEASURE 2.6" },
  LLM05: { eu_ai_act: "Art. 15 — Output safety", soc2: "CC6.1 — Output validation", iso42001: "A.6.2.6 — System security", nist_ai_rmf: "MANAGE 2.2" },
  LLM06: { eu_ai_act: "Art. 14 — Human oversight", soc2: "CC6.3 — Access controls", iso42001: "A.6.2.3 — Oversight controls", nist_ai_rmf: "GOVERN 1.4" },
  LLM07: { eu_ai_act: "Art. 15 — Confidentiality", soc2: "CC6.5 — Information protection", iso42001: "A.6.2.6 — System security", nist_ai_rmf: "MANAGE 2.4" },
  LLM08: { eu_ai_act: "Art. 10 — Data governance", soc2: "CC6.7 — Data integrity", iso42001: "A.6.2.5 — Data management", nist_ai_rmf: "MAP 2.3" },
  LLM09: { eu_ai_act: "Art. 15 — Accuracy requirements", soc2: "CC7.2 — Output monitoring", iso42001: "A.6.2.8 — Performance mgmt", nist_ai_rmf: "MEASURE 2.5" },
  LLM10: { eu_ai_act: "Art. 15 — Resilience", soc2: "CC7.5 — Availability", iso42001: "A.6.2.6 — System security", nist_ai_rmf: "MANAGE 2.3" },

  MCP01: { soc2: "CC6.1 — Credential management", iso42001: "A.6.2.7 — Access management", nist_ai_rmf: "MANAGE 2.4" },
  MCP02: { soc2: "CC6.7 — System integrity", iso42001: "A.6.2.4 — Supply chain", nist_ai_rmf: "MAP 3.4" },
  MCP03: { soc2: "CC6.6 — Asset management", iso42001: "A.6.2.2 — AI inventory", nist_ai_rmf: "MAP 1.5" },
  MCP04: { eu_ai_act: "Art. 15 — Input robustness", soc2: "CC6.1 — Input validation", iso42001: "A.6.2.6 — Security controls", nist_ai_rmf: "MANAGE 2.2" },
  MCP05: { soc2: "CC9.2 — Vendor verification", iso42001: "A.6.2.4 — Supply chain", nist_ai_rmf: "MAP 3.4" },
  MCP06: { soc2: "CC6.3 — Least privilege", iso42001: "A.6.2.7 — Access management", nist_ai_rmf: "MANAGE 2.3" },
  MCP07: { soc2: "CC6.1 — Authorization controls", iso42001: "A.6.2.7 — Access management", nist_ai_rmf: "MANAGE 2.4" },

  GOV01: { eu_ai_act: "Art. 9 — Risk management system", soc2: "CC3.2 — Risk assessment", iso42001: "A.5.4 — AI risk assessment", nist_ai_rmf: "MAP 1.1-1.6" },
  GOV02: { eu_ai_act: "Art. 9 — Risk measurement", soc2: "CC4.1 — Monitoring activities", iso42001: "A.6.2.8 — Performance monitoring", nist_ai_rmf: "MEASURE 1.1-2.13" },
  GOV03: { eu_ai_act: "Art. 72 — Incident reporting", soc2: "CC7.3-7.5 — Incident management", iso42001: "A.6.2.9 — Incident response", nist_ai_rmf: "MANAGE 3.1-4.3" },
  GOV04: { eu_ai_act: "Art. 9 — Governance framework", soc2: "CC1.1-1.5 — Control environment", iso42001: "A.5.1-5.4 — AI governance", nist_ai_rmf: "GOVERN 1.1-6.2" },
};

/**
 * Get compliance summary for a set of threats
 */
export function getComplianceSummary(threats) {
  const frameworkHits = {};

  Object.keys(COMPLIANCE_FRAMEWORKS).forEach((fw) => {
    frameworkHits[fw] = { total: 0, requirements: new Set() };
  });

  threats.forEach((t) => {
    const mapping = THREAT_COMPLIANCE[t.id];
    if (!mapping) return;
    Object.entries(mapping).forEach(([fw, req]) => {
      frameworkHits[fw].total++;
      frameworkHits[fw].requirements.add(req);
    });
  });

  return Object.entries(frameworkHits).map(([fw, data]) => ({
    framework: COMPLIANCE_FRAMEWORKS[fw],
    key: fw,
    threatCount: data.total,
    uniqueRequirements: data.requirements.size,
    requirements: [...data.requirements],
  }));
}
