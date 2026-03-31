# 🛡️ AI Threat Modeler v2

**Open-source threat modeling tool for AI/LLM/Agentic systems.**

Describe your AI architecture in plain English → get a visual threat model with mitigations across 5 security frameworks.

## 🎯 What It Does

1. **Describe** your AI system in natural language
2. **Claude API** parses it into a structured architecture (components, connections, trust boundaries)
3. **Visual architecture diagram** generated with threat overlays
4. **31+ threats** identified across 5 frameworks with severity scores and MITRE ATLAS mappings
5. **Export** as JSON, Markdown, or GitHub Actions CI/CD YAML

## 🏗️ Frameworks Covered

| Framework | Count | IDs |
|-----------|-------|-----|
| OWASP Agentic Top 10 (2026) | 10 risks | ASI01–ASI10 |
| OWASP LLM Top 10 (2025) | 10 risks | LLM01–LLM10 |
| MCP Security (CoSAI) | 7 risks | MCP01–MCP07 |
| NIST AI RMF | 4 governance gaps | GOV01–GOV04 |
| MITRE ATLAS | Technique mappings | AML.T0xxx |

## 🚀 Quick Start

```bash
# 1. Clone
git clone https://github.com/your-username/ai-threat-modeler.git
cd ai-threat-modeler

# 2. Install
npm install

# 3. Run
npm run dev
```

Open http://localhost:3000 — enter your Anthropic API key (stored in localStorage only).

## 📁 Project Structure

```
src/
├── components/
│   ├── diagram/ArchitectureDiagram.jsx   # SVG architecture viz
│   ├── modals/index.jsx                  # All modal dialogs
│   └── shared/index.jsx                  # SeverityBar, PillarBadges, ThreatCard
├── data/
│   ├── constants.js                      # Colors, icons, types
│   └── threats.js                        # 31-threat DB with ATLAS
├── utils/
│   ├── api.js                            # Claude API (native fetch only)
│   ├── exporters.js                      # JSON, Markdown, CI/CD YAML
│   ├── storage.js                        # localStorage persistence
│   └── threatEngine.js                   # Threat ID engine & risk scoring
├── App.jsx                               # Main app — 4-step flow
├── index.css                             # Tailwind + print styles
└── main.jsx                              # React entry
```

## 🔧 Key Features

- **NL → Architecture** — Claude parses your description into structured components
- **Visual Diagram** — Layered SVG with trust boundaries and threat badges
- **Editable Architecture** — Add/remove components and connections post-generation
- **Custom Threats** — Define your own with ATLAS mappings
- **Export** — JSON schema, Markdown report, GitHub Actions YAML with SARIF
- **CI/CD Gates** — Block on critical threats, warn on high, SARIF for GitHub Security tab
- **Save/Load** — Persist models in localStorage
- **Zero backend** — 100% client-side, API key stays in your browser

## 🔐 Privacy

- API key stored in localStorage only, sent only to api.anthropic.com
- No backend, no telemetry, no tracking
- Pure browser fetch API — no axios

## 🤝 Contributing

Areas that need help: more threats, drag-and-drop diagram editing, PDF export, STIX/TAXII format, EU AI Act mapping, unit tests.

## 📄 License

MIT

## Tech Stack

- Vite + React 18
- Tailwind CSS
- Lucide React icons
- Anthropic Claude API (native fetch)
