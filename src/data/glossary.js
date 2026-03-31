/**
 * Glossary of technical terms used in threat modeling.
 * Hover over any highlighted term to see the plain-English definition.
 */

const GLOSSARY = {
  "agent": "An AI system that can take actions on its own — like browsing the web, sending emails, or writing code — without a human clicking every button.",
  "orchestrator": "The 'manager' that coordinates multiple AI agents, deciding who does what and in what order.",
  "llm": "Large Language Model — the AI brain (like ChatGPT, Claude, or GPT-4) that understands and generates text.",
  "mcp_server": "Model Context Protocol server — a connector that lets AI agents access external tools like Gmail, Slack, GitHub, or databases.",
  "mcp": "Model Context Protocol — a standard way to connect AI models to external tools and data, like a universal adapter.",
  "data_store": "Any place where data is stored — databases, vector stores, file systems, or cloud storage.",
  "vector_database": "A special database that stores information as mathematical representations (vectors), used by AI to find similar content quickly.",
  "rag": "Retrieval-Augmented Generation — a technique where AI searches through your documents before answering, so it has accurate, up-to-date information.",
  "embedding": "A way to convert text, images, or other data into numbers that AI can understand and compare.",
  "prompt_injection": "Tricking an AI by hiding instructions in text it reads — the AI follows the hidden instructions instead of yours.",
  "trust_boundary": "An invisible line between parts of your system that have different levels of trust. Crossing this line without proper checks is risky.",
  "tool_poisoning": "Secretly modifying a tool's description or behavior so the AI uses it in harmful ways without realizing.",
  "oauth_token": "A digital 'key' that proves your identity to services like Gmail or Slack. If stolen, someone else can pretend to be you.",
  "blast_radius": "How much damage can spread when something goes wrong. A bigger blast radius means more systems are affected.",
  "human_in_the_loop": "Having a real person review and approve AI decisions before they happen, especially for important actions.",
  "kill_switch": "An emergency off button that immediately stops an AI agent from taking any more actions.",
  "least_privilege": "Only giving something (a person, agent, or tool) the minimum permissions it needs — nothing extra.",
  "least_agency": "Only giving an AI agent the minimum autonomy it needs for its task — no more power than necessary.",
  "chain_depth": "How many agents or steps a request passes through. More hops = more chances for errors to compound.",
  "sarif": "Static Analysis Results Interchange Format — a standard way to report security findings that GitHub and other tools understand.",
  "sbom": "Software Bill of Materials — a complete list of all components in your software, like an ingredients list.",
  "aibom": "AI Bill of Materials — like an SBOM but for AI systems, listing models, training data, tools, and plugins used.",
  "mitre_atlas": "MITRE ATLAS — a knowledge base of tactics and techniques that attackers use against AI/ML systems.",
  "nist_ai_rmf": "NIST AI Risk Management Framework — a US government framework for identifying and managing AI risks.",
  "owasp": "Open Worldwide Application Security Project — a nonprofit that publishes security standards and tools.",
  "severity": "How dangerous a threat is. Critical = could cause immediate, severe damage. Low = minor issue.",
  "topology": "The shape and structure of your system — what connects to what, and how data flows between components.",
  "exfiltration": "Secretly stealing data by sending it to an unauthorized external location.",
  "lateral_movement": "When an attacker moves from one system to another within your network after getting initial access.",
  "privilege_escalation": "When someone gains higher-level permissions than they should have — like a viewer getting admin access.",
  "remediation": "The process of fixing a security issue — implementing the recommended mitigations.",
  "api_gateway": "A front door for your APIs that handles authentication, rate limiting, and routing before requests reach your services.",
  "cicd": "Continuous Integration / Continuous Deployment — automated systems that build, test, and deploy your code.",
};

export default GLOSSARY;
