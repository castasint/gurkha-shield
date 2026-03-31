# Gurkha Shield

**Open-source threat modeling tool for AI, LLM, and Agentic systems.**

Describe your AI architecture in plain English — get a visual threat model with mitigations across 5 security frameworks.

## What It Does

1. **Describe** your AI system in natural language (or use the guided questionnaire)
2. **Claude API** parses it into a structured architecture (components, connections, trust boundaries)
3. **Visual architecture diagram** with interactive threat overlays
4. **31+ threats** identified across 5 frameworks with topology-aware risk scoring and MITRE ATLAS mappings
5. **Export** as JSON, Markdown, PDF, or GitHub Actions CI/CD YAML with SARIF

## Frameworks Covered

| Framework | Count | IDs |
|-----------|-------|-----|
| OWASP Agentic Top 10 (2026) | 10 risks | ASI01–ASI10 |
| OWASP LLM Top 10 (2025) | 10 risks | LLM01–LLM10 |
| MCP Security (CoSAI) | 7 risks | MCP01–MCP07 |
| NIST AI RMF | 4 governance gaps | GOV01–GOV04 |
| MITRE ATLAS | Technique mappings | AML.T0xxx |

## Quick Start

```bash
git clone https://github.com/castasint/gurkha-shield.git
cd gurkha-shield
npm install
npm run dev
```

Open http://localhost:5173 — enter your Anthropic API key (stored in localStorage only).

## Project Structure

```
src/
├── components/
│   ├── diagram/          # Architecture diagrams (SVG + React Flow)
│   ├── modals/           # Add component, export, CI/CD, save/load dialogs
│   ├── shared/           # SeverityBar, PillarBadges, ThreatCard, ThreatBrowser
│   └── steps/            # Guided questionnaire mode
├── data/
│   ├── threats.js        # 31-threat database with ATLAS mappings
│   ├── constants.js      # Colors, icons, component types, STRIDE config
│   ├── compliance.js     # EU AI Act, SOC 2, ISO 42001, NIST AI RMF mappings
│   ├── resources.js      # Real-world incidents, plain English explanations
│   └── glossary.js       # Terminology definitions
├── utils/
│   ├── api.js            # Claude API integration
│   ├── threatEngine.js   # Topology-aware threat scoring engine
│   ├── attackPaths.js    # Multi-step attack chain detection
│   ├── exporters.js      # JSON, Markdown, PDF, GitHub Actions YAML export
│   ├── flowAdapter.js    # Architecture to React Flow conversion
│   └── storage.js        # localStorage persistence
├── App.jsx               # Main app — 4-step workflow
├── index.css             # Tailwind + print styles
└── main.jsx              # React entry point
```

## Key Features

- **Natural Language Parsing** — Claude converts plain English to structured architecture
- **Topology-Aware Risk Scoring** — Threats scored based on connections, boundary crossings, sensitivity, chain depth
- **Interactive Risk Analysis** — Expandable cards with impact details, recommendations, and related threats
- **Component Risk Matrix** — Per-component threat breakdown with sensitivity, connections, and top threats
- **Attack Chain Detection** — Multi-step attack paths with real-world incident references
- **STRIDE Classification** — All 31 threats mapped to STRIDE categories
- **Compliance Mapping** — EU AI Act, SOC 2, ISO 42001, NIST AI RMF cross-referencing
- **Visual Diagrams** — Layered SVG with trust boundaries and React Flow interactive editor
- **Multi-Format Export** — JSON, Markdown, PDF, GitHub Actions YAML with SARIF
- **CI/CD Security Gates** — Block on critical threats, warn on high
- **Remediation Tracking** — Mark threats as open, in progress, mitigated, accepted, or deferred
- **Custom Threats** — Define your own with ATLAS technique mappings
- **Guided Questionnaire** — Step-by-step input for users unfamiliar with their architecture
- **Save/Load** — Persist threat models in localStorage
- **Zero Backend** — 100% client-side, no telemetry, no tracking

## Privacy

- API key stored in localStorage only, sent only to api.anthropic.com
- No backend, no telemetry, no tracking
- Pure browser fetch API

## Tech Stack

- React 18 + Vite 5
- Tailwind CSS
- React Flow (interactive diagrams)
- Lucide React (icons)
- jsPDF (PDF export)
- Anthropic Claude API (native fetch)

## License

MIT
