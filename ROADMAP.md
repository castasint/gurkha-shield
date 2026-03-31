# 🗺️ AI Threat Modeler — Roadmap

## ✅ v2.0 (Current)
- [x] NL → Claude API → structured architecture parsing
- [x] 31-threat database (OWASP Agentic + LLM + MCP + Governance)
- [x] MITRE ATLAS technique mappings on all threats
- [x] SVG architecture diagram with trust boundaries
- [x] Add/remove components and connections
- [x] Custom threat definitions
- [x] Export: JSON, Markdown, GitHub Actions CI/CD YAML
- [x] Save/load models in localStorage
- [x] Severity + pillar filtering

---

## 🚧 v2.1 — Drag-and-Drop Diagram (React Flow)
**Status: In Progress**

### What changes
- Replace custom SVG diagram with [React Flow](https://reactflow.dev/)
- Custom node components per component type (agent, LLM, MCP server, etc.)
- Drag-and-drop from a component palette sidebar
- Visual edge drawing between nodes
- Trust boundaries as resizable group nodes
- Auto-layout on initial generation, then free positioning

### Files
- `src/components/diagram/FlowDiagram.jsx` — main React Flow canvas
- `src/components/diagram/CustomNodes.jsx` — typed node components
- `src/components/diagram/Palette.jsx` — draggable component palette
- `src/utils/flowAdapter.js` — converts architecture ↔ React Flow format

---

## 🚧 v2.2 — Connection-Aware Threat Scoring
**Status: In Progress**

### What changes
Current scoring: `component.type ∈ threat.applies` → flat match.

New scoring factors:
1. **Component type match** (base) — same as today
2. **Connection topology** — components with more connections = larger attack surface
3. **Data sensitivity on edges** — high-sensitivity connections amplify threat severity
4. **Trust boundary crossings** — connections that cross trust boundaries are riskier
5. **External exposure** — components marked external get severity boost
6. **Human-in-the-loop** — presence of a monitor/gateway lowers autonomy risks
7. **Chain depth** — agents connected through 3+ hops amplify cascading risks

### Risk score formula
```
threat_score = base_severity_weight
  × (1 + 0.2 × connection_count_factor)
  × (1 + 0.3 × high_sensitivity_connection_ratio)
  × (1 + 0.25 × trust_boundary_crossing_count)
  × (1 + 0.15 × external_exposure_flag)
  × (1 - 0.1 × human_in_loop_flag)
```

### Files
- `src/utils/threatEngine.js` — updated with topology-aware scoring

---

## 📋 v2.3 — PDF Export
**Status: Planned**

### Implementation
- Use `jsPDF` + `jspdf-autotable` for structured PDF generation
- Sections: Cover page → Architecture summary → Diagram (SVG→canvas→PDF) → Threat table → Component risk matrix → NIST alignment → ATLAS coverage → CI/CD config
- Option to include/exclude sections
- Custom branding (logo, company name)

### Files
- `src/utils/pdfExporter.js` — full PDF generation pipeline

---

## 📋 v2.4 — MITRE ATLAS Technique Browser
**Status: Planned**

### What it does
- Each ATLAS technique ID links to its atlas.mitre.org page
- Drill-down panel shows: technique name, tactic, description, related threats
- Visual tactic→technique matrix showing which techniques your system is exposed to
- Color-coded by how many of your threats map to each technique

### Files
- `src/data/atlas.js` — ATLAS technique metadata (ID, name, tactic, description, URL)
- `src/components/AtlasBrowser.jsx` — technique browser panel

---

## 📋 v2.5 — Guided Questionnaire Mode
**Status: Planned**

### What it does
Alternative to free-text NL for users who don't know how to describe their architecture:
1. "What type of AI system?" → single-agent / multi-agent / RAG chatbot / coding assistant
2. "Which LLM provider?" → OpenAI / Anthropic / Azure OpenAI / self-hosted
3. "How many agents?" → 1 / 2-3 / 4-10 / 10+
4. "What tools/integrations?" → checkboxes (Gmail, Slack, GitHub, databases, etc.)
5. "How is memory handled?" → none / session / persistent / episodic
6. "Any MCP servers?" → list them
7. "Where is it deployed?" → cloud / on-prem / hybrid
8. "Is there human oversight?" → always / sometimes / never

Answers get composed into a structured architecture directly (no Claude API needed).

### Files
- `src/components/steps/QuestionnaireMode.jsx` — wizard-style questionnaire
- `src/utils/questionnaireBuilder.js` — maps answers → architecture JSON

---

## 📋 v2.6 — Comparison View (Before/After)
**Status: Planned**

### What it does
- Save architecture snapshots as named versions
- Side-by-side diff: old architecture vs new architecture
- Threat diff: which threats were added/removed/changed severity
- Risk score delta: +12 points after adding new MCP server
- Useful for: "what happens to my threat model if I add X?"

### Files
- `src/utils/diffEngine.js` — architecture and threat diffing
- `src/components/ComparisonView.jsx` — side-by-side visualization

---

## 📋 v2.7 — Dark Mode + Responsive Mobile
**Status: Planned**

### Implementation
- Tailwind `dark:` variants throughout
- Theme toggle in header (persisted in localStorage)
- Responsive breakpoints: mobile-first layout
- Diagram scrolls horizontally on mobile, filters collapse into dropdown
- Touch-friendly threat card expansion

---

## 📋 v3.0 — Advanced (Future)
- Import from LangGraph / CrewAI / AutoGen YAML configs
- Threat remediation tracking (mitigated / accepted / deferred / in-progress)
- Multi-user collaboration via shareable encoded URLs
- Integration with GitHub Issues (create issue per threat)
- STIX/TAXII export format
- EU AI Act risk classification overlay
- Terraform/Helm architecture import
- Agent behavior simulation (what-if scenarios)
