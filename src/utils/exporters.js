/**
 * Export generators with ACTUAL FILE DOWNLOADS.
 * Every export triggers a real browser file download, not clipboard copy.
 */

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { SEVERITY_CONFIG, COMPONENT_ICONS } from "../data/constants";
import THREAT_RESOURCES from "../data/resources";
import { THREAT_COMPLIANCE, COMPLIANCE_FRAMEWORKS } from "../data/compliance";
import { calculateRiskScore } from "./threatEngine";

// ─── Helper: Trigger browser file download ──────────────────────
function downloadFile(content, filename, mimeType = "text/plain") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Helper: Copy to clipboard ──────────────────────────────────
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    return true;
  }
}

// ─── Risk score helper (uses shared topology-aware calculation) ─
function calcRS(threats) {
  return calculateRiskScore(threats);
}

// ═══════════════════════════════════════════════════════════════
// JSON EXPORT — downloads .json file
// ═══════════════════════════════════════════════════════════════
export function generateJSON(architecture, threats) {
  return JSON.stringify({
    "$schema": "https://gurkha-shield.dev/schema/v2.json",
    version: "2.3.0",
    generated: new Date().toISOString(),
    generator: "Gurkha Shield",
    frameworks: ["OWASP LLM Top 10 (2025)", "OWASP Agentic Top 10 (2026)", "MCP Security (CoSAI)", "MITRE ATLAS", "NIST AI RMF"],
    architecture,
    threats: threats.map((t) => ({
      id: t.id, pillar: t.pillar, name: t.name, severity: t.severity,
      effectiveSeverity: t.effectiveSeverity || t.severity,
      topologyScore: t.topologyScore,
      atlas: t.atlas || [],
      description: t.desc, mitigations: t.mitigations, affected_types: t.applies,
      compliance: THREAT_COMPLIANCE[t.id] || {},
    })),
    summary: {
      risk_score: calcRS(threats),
      total_threats: threats.length,
      critical: threats.filter((t) => (t.effectiveSeverity || t.severity) === "critical").length,
      high: threats.filter((t) => (t.effectiveSeverity || t.severity) === "high").length,
      medium: threats.filter((t) => (t.effectiveSeverity || t.severity) === "medium").length,
    },
    ci_cd: { gate_policy: "block_on_critical", threshold: { critical: 0, high: 5, medium: 20 } },
  }, null, 2);
}

export function downloadJSON(architecture, threats) {
  const json = generateJSON(architecture, threats);
  const name = (architecture.system_name || "threat-model").toLowerCase().replace(/\s+/g, "-");
  downloadFile(json, `${name}-threat-model.json`, "application/json");
}

// ═══════════════════════════════════════════════════════════════
// MARKDOWN EXPORT — downloads .md file
// ═══════════════════════════════════════════════════════════════
export function generateMarkdown(architecture, threats) {
  const rs = calcRS(threats);
  const sc = { critical: 0, high: 0, medium: 0, low: 0 };
  threats.forEach((t) => sc[t.effectiveSeverity || t.severity]++);
  const date = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  let md = `# Threat Model Report: ${architecture.system_name || "AI System"}

> **Generated:** ${date} | **Risk Score:** ${rs}/100 | **Threats:** ${threats.length}
> **Frameworks:** OWASP LLM Top 10, Agentic Top 10, MCP Security, MITRE ATLAS, NIST AI RMF

---

## Executive Summary

This threat model identifies **${threats.length} security threats** across your ${architecture.pattern || "AI"} system with **${architecture.components.length} components** and **${architecture.connections?.length || 0} data flows**.

**Risk Level: ${rs > 70 ? "🔴 HIGH" : rs > 40 ? "🟠 MODERATE" : "🟡 LOW"}** (${rs}/100)

| Severity | Count | Action |
|----------|-------|--------|
| 🔴 Critical | ${sc.critical} | Resolve before deployment |
| 🟠 High | ${sc.high} | Resolve within current sprint |
| 🟡 Medium | ${sc.medium} | Schedule for remediation |

${sc.critical > 0 ? `**⚠️ ${sc.critical} critical threats require immediate attention before this system should be deployed to production.**\n` : ""}
---

## Architecture Overview

**System:** ${architecture.system_name || "Unnamed"} | **Pattern:** ${architecture.pattern}

${architecture.description}

### Components

| Component | Type | Sensitivity | External |
|-----------|------|-------------|----------|
${architecture.components.map((c) => `| ${c.name} | ${c.type.replace("_", " ")} | ${c.properties?.sensitivity || "medium"} | ${c.properties?.external ? "Yes" : "No"} |`).join("\n")}

### Trust Boundaries

${(architecture.trust_boundaries || []).map((tb) => `- **${tb.name}:** ${tb.component_ids.join(", ")}`).join("\n") || "No trust boundaries defined."}

### Component Risk Matrix

| Component | Type | Threats | Critical | High | Medium | Top Threats |
|-----------|------|---------|----------|------|--------|-------------|
${architecture.components.map((c) => {
    const ct = threats.filter((t) => t.applies.includes(c.type));
    const cr = ct.filter((t) => (t.effectiveSeverity || t.severity) === "critical").length;
    const hi = ct.filter((t) => (t.effectiveSeverity || t.severity) === "high").length;
    const me = ct.filter((t) => (t.effectiveSeverity || t.severity) === "medium").length;
    const top = ct.sort((a, b) => (b.topologyScore || 0) - (a.topologyScore || 0)).slice(0, 3).map(t => t.id).join(", ");
    return `| ${COMPONENT_ICONS[c.type] || "📦"} ${c.name} | ${c.type.replace("_", " ")} | ${cr + hi + me} | ${cr} | ${hi} | ${me} | ${top} |`;
  }).join("\n")}

---

## Threat Details

`;

  const pillars = [...new Set(threats.map((t) => t.pillar))];
  pillars.forEach((p) => {
    md += `### ${p}\n\n`;
    threats.filter((t) => t.pillar === p).forEach((t) => {
      const res = THREAT_RESOURCES[t.id] || {};
      md += `#### ${t.id}: ${t.name}\n\n`;
      md += `**Severity:** ${SEVERITY_CONFIG[t.effectiveSeverity || t.severity].label}`;
      if (t.escalated) md += ` ⬆️ *Escalated by topology*`;
      if (t.topologyScore !== undefined) md += ` | **Topology Score:** ${t.topologyScore}/100`;
      if (t.atlas?.length) md += ` | **ATLAS:** ${t.atlas.join(", ")}`;
      md += `\n\n`;
      // Affected components
      if (t.affectedComponents?.length && architecture?.components) {
        const compNames = t.affectedComponents.map(id => {
          const comp = architecture.components.find(c => c.id === id);
          return comp ? `${COMPONENT_ICONS[comp.type] || "📦"} ${comp.name} (${comp.type.replace("_", " ")})` : id;
        });
        md += `**Affected components:** ${compNames.join(", ")}\n\n`;
      }
      if (res.plainEnglish) md += `> 💡 ${res.plainEnglish}\n\n`;
      md += `${t.desc}\n\n`;
      if (res.whatCouldHappen) md += `**Worst case:** ${res.whatCouldHappen}\n\n`;
      md += `**Mitigations:**\n${t.mitigations.map((m) => `- ${m}`).join("\n")}\n\n`;
      if (res.realWorldIncidents?.length) {
        md += `**Real-world incidents:**\n`;
        res.realWorldIncidents.forEach((inc) => {
          md += `- **${inc.title}** (${inc.date}): ${inc.summary}\n`;
        });
        md += "\n";
      }
      md += "---\n\n";
    });
  });

  md += `## Compliance Mapping

| Framework | Requirements Affected |
|-----------|---------------------|
`;
  const comp = {};
  threats.forEach((t) => {
    const tc = THREAT_COMPLIANCE[t.id] || {};
    Object.entries(tc).forEach(([fw, req]) => {
      if (!comp[fw]) comp[fw] = new Set();
      comp[fw].add(req);
    });
  });
  Object.entries(comp).forEach(([fw, reqs]) => {
    const name = COMPLIANCE_FRAMEWORKS[fw]?.name || fw;
    md += `| ${name} | ${reqs.size} |\n`;
  });

  md += `\n## NIST AI RMF Alignment

| Function | Status |
|----------|--------|
| MAP | ${threats.some((t) => t.id === "GOV01") ? "⚠️ Action needed" : "✅ Review"} |
| MEASURE | ${threats.some((t) => t.id === "GOV02") ? "⚠️ Action needed" : "✅ Review"} |
| MANAGE | ${threats.some((t) => t.id === "GOV03") ? "⚠️ Action needed" : "✅ Review"} |
| GOVERN | ${threats.some((t) => t.id === "GOV04") ? "⚠️ Action needed" : "✅ Review"} |

---

*Generated by [Gurkha Shield](https://github.com/your-org/gurkha-shield) v2.3*
`;
  return md;
}

export function downloadMarkdown(architecture, threats) {
  const md = generateMarkdown(architecture, threats);
  const name = (architecture.system_name || "threat-model").toLowerCase().replace(/\s+/g, "-");
  downloadFile(md, `${name}-threat-model.md`, "text/markdown");
}

// ═══════════════════════════════════════════════════════════════
// PDF EXPORT — generates and downloads real .pdf file via jsPDF
// ═══════════════════════════════════════════════════════════════
export function downloadPDF(architecture, threats, remediationStatus = {}) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentW = pageW - margin * 2;
  let y = margin;
  const rs = calcRS(threats);
  const sc = { critical: 0, high: 0, medium: 0, low: 0 };
  threats.forEach((t) => sc[t.effectiveSeverity || t.severity]++);

  const addPage = () => { doc.addPage(); y = margin; };
  const checkPage = (needed = 30) => { if (y + needed > 270) addPage(); };

  // ── Cover Page ──
  doc.setFillColor(15, 76, 129); // Navy
  doc.rect(0, 0, pageW, 80, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(28);
  doc.setFont("helvetica", "bold");
  doc.text("Gurkha Shield — Threat Model Report", margin, 35);
  doc.setFontSize(14);
  doc.setFont("helvetica", "normal");
  doc.text(architecture.system_name || "AI System", margin, 48);
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, margin, 60);
  doc.text("Frameworks: OWASP LLM Top 10 · Agentic Top 10 · MCP Security · MITRE ATLAS · NIST AI RMF", margin, 70);

  // Risk score box
  y = 95;
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Executive Summary", margin, y);
  y += 10;

  doc.setFillColor(rs > 70 ? 254 : rs > 40 ? 255 : 254, rs > 70 ? 226 : rs > 40 ? 247 : 252, rs > 70 ? 226 : rs > 40 ? 237 : 232);
  doc.roundedRect(margin, y, contentW, 25, 3, 3, "F");
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(rs > 70 ? 220 : rs > 40 ? 234 : 202, rs > 70 ? 38 : rs > 40 ? 88 : 138, rs > 70 ? 38 : rs > 40 ? 12 : 4);
  doc.text(`Risk Score: ${rs}/100`, margin + 5, y + 10);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`${threats.length} threats identified across ${architecture.components.length} components`, margin + 5, y + 18);
  y += 35;

  // Severity table
  doc.setTextColor(0, 0, 0);
  autoTable(doc, {
    startY: y,
    margin: { left: margin },
    head: [["Severity", "Count", "Action Required"]],
    body: [
      ["Critical", String(sc.critical), "Resolve before deployment"],
      ["High", String(sc.high), "Resolve within current sprint"],
      ["Medium", String(sc.medium), "Schedule for remediation"],
    ],
    headStyles: { fillColor: [15, 76, 129], fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    columnStyles: { 0: { fontStyle: "bold" } },
  });
  y = doc.lastAutoTable.finalY + 10;

  // ── Architecture Overview ──
  checkPage(40);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Architecture Overview", margin, y);
  y += 8;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Pattern: ${architecture.pattern || "N/A"} | Components: ${architecture.components.length} | Connections: ${architecture.connections?.length || 0}`, margin, y);
  y += 5;
  const descLines = doc.splitTextToSize(architecture.description || "", contentW);
  doc.text(descLines, margin, y);
  y += descLines.length * 4 + 5;

  // Components table
  checkPage(50);
  autoTable(doc, {
    startY: y,
    margin: { left: margin },
    head: [["Component", "Type", "Sensitivity", "External"]],
    body: architecture.components.map((c) => [
      c.name, c.type.replace("_", " "), c.properties?.sensitivity || "medium", c.properties?.external ? "Yes" : "No"
    ]),
    headStyles: { fillColor: [15, 76, 129], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
  });
  y = doc.lastAutoTable.finalY + 10;

  // ── Threat Details ──
  addPage();
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Threat Analysis", margin, y);
  y += 8;

  // Threat table
  autoTable(doc, {
    startY: y,
    margin: { left: margin },
    head: [["ID", "Threat", "Pillar", "Severity", "ATLAS", "Status"]],
    body: threats.map((t) => [
      t.id,
      t.name,
      t.pillar,
      (SEVERITY_CONFIG[t.effectiveSeverity || t.severity]?.label || t.severity),
      (t.atlas || []).join(", "),
      remediationStatus[t.id] || "Open",
    ]),
    headStyles: { fillColor: [15, 76, 129], fontSize: 7 },
    bodyStyles: { fontSize: 7 },
    columnStyles: {
      0: { cellWidth: 16 },
      1: { cellWidth: 45 },
      2: { cellWidth: 20 },
      3: { cellWidth: 18 },
      4: { cellWidth: 35 },
      5: { cellWidth: 20 },
    },
  });
  y = doc.lastAutoTable.finalY + 10;

  // ── Critical Threats Detail ──
  const criticalThreats = threats.filter((t) => (t.effectiveSeverity || t.severity) === "critical" || (t.effectiveSeverity || t.severity) === "high");
  if (criticalThreats.length > 0) {
    checkPage(30);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Critical & High Threats — Detail", margin, y);
    y += 8;

    criticalThreats.forEach((t) => {
      checkPage(40);
      const res = THREAT_RESOURCES[t.id] || {};

      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      const _sev = SEVERITY_CONFIG[t.effectiveSeverity || t.severity];
      doc.setTextColor(_sev.color === "#DC2626" ? 220 : 234, _sev.color === "#DC2626" ? 38 : 88, _sev.color === "#DC2626" ? 38 : 12);
      doc.text(`${t.id}: ${t.name} [${_sev.label}]`, margin, y);
      y += 5;

      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);

      if (res.plainEnglish) {
        const lines = doc.splitTextToSize(`In plain English: ${res.plainEnglish}`, contentW);
        doc.text(lines, margin, y);
        y += lines.length * 3.5 + 2;
      }

      const descL = doc.splitTextToSize(t.desc, contentW);
      doc.text(descL, margin, y);
      y += descL.length * 3.5 + 2;

      doc.setFont("helvetica", "bold");
      doc.text("Mitigations:", margin, y);
      y += 4;
      doc.setFont("helvetica", "normal");
      t.mitigations.forEach((m) => {
        checkPage(10);
        const ml = doc.splitTextToSize(`• ${m}`, contentW - 5);
        doc.text(ml, margin + 3, y);
        y += ml.length * 3.5 + 1;
      });
      y += 5;
    });
  }

  // ── Compliance ──
  checkPage(40);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 0, 0);
  doc.text("Compliance Mapping", margin, y);
  y += 8;

  const compData = {};
  threats.forEach((t) => {
    const tc = THREAT_COMPLIANCE[t.id] || {};
    Object.entries(tc).forEach(([fw, req]) => {
      if (!compData[fw]) compData[fw] = new Set();
      compData[fw].add(req);
    });
  });

  autoTable(doc, {
    startY: y,
    margin: { left: margin },
    head: [["Framework", "Requirements Affected"]],
    body: Object.entries(compData).map(([fw, reqs]) => [
      COMPLIANCE_FRAMEWORKS[fw]?.name || fw, String(reqs.size)
    ]),
    headStyles: { fillColor: [15, 76, 129], fontSize: 9 },
    bodyStyles: { fontSize: 9 },
  });

  // ── Footer on every page ──
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text(`Gurkha Shield v2.3 — ${architecture.system_name || "AI System"} — Page ${i}/${pageCount}`, margin, 290);
    doc.text("CONFIDENTIAL", pageW - margin - 25, 290);
  }

  // Download
  const name = (architecture.system_name || "threat-model").toLowerCase().replace(/\s+/g, "-");
  doc.save(`${name}-threat-model.pdf`);
}

// ═══════════════════════════════════════════════════════════════
// CI/CD YAML — downloads .yml file
// ═══════════════════════════════════════════════════════════════
export function generateCICD(architecture, threats) {
  const cr = threats.filter((t) => (t.effectiveSeverity || t.severity) === "critical").length;
  const hi = threats.filter((t) => (t.effectiveSeverity || t.severity) === "high").length;
  return `# Gurkha Shield — Security Gate
# System: ${architecture.system_name || "unnamed"}
# Generated: ${new Date().toISOString()}
name: gurkha-shield-gate
on:
  pull_request:
    branches: [main, staging]
  schedule:
    - cron: '0 9 * * 1'
jobs:
  threat-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Gate - Critical
        if: ${cr} > 0
        run: |
          echo "::error::BLOCKED - ${cr} critical threats"
          exit 1
      - name: Gate - High
        if: ${hi} > 5
        run: echo "::warning::${hi} high threats (threshold: 5)"
      - name: Summary
        run: |
          echo "## Gurkha Shield — Threat Model" >> $GITHUB_STEP_SUMMARY
          echo "| Severity | Count |" >> $GITHUB_STEP_SUMMARY
          echo "|---|---|" >> $GITHUB_STEP_SUMMARY
          echo "| Critical | ${cr} |" >> $GITHUB_STEP_SUMMARY
          echo "| High | ${hi} |" >> $GITHUB_STEP_SUMMARY
          echo "| Total | ${threats.length} |" >> $GITHUB_STEP_SUMMARY`;
}

export function downloadCICD(architecture, threats) {
  const yaml = generateCICD(architecture, threats);
  downloadFile(yaml, "ai-threat-model-gate.yml", "text/yaml");
}
