import { useState, useCallback, useMemo, useEffect } from "react";
import {
  Shield, Layout, Eye, FileText, Zap, Loader2, AlertTriangle,
  Plus, Link2, RotateCcw, ArrowRight, ChevronLeft, ChevronDown, ChevronUp, Trash2,
  Edit3, Save, Download, GitBranch, X, CheckCircle
} from "lucide-react";

// Data
import THREAT_DB from "./data/threats";
import {
  PILLAR_COLORS, SEVERITY_CONFIG, COMPONENT_ICONS,
  COMPONENT_COLORS, EXAMPLE_PROMPTS, COMPONENT_TYPES, STRIDE_CONFIG
} from "./data/constants";

// Utils
import { analyzeArchitecture } from "./utils/api";
import { identifyThreats, calculateRiskScore } from "./utils/threatEngine";
import { findAttackPaths } from "./utils/attackPaths";
import { getComplianceSummary } from "./data/compliance";

// Components
import FlowDiagram from "./components/diagram/FlowDiagram";
import ArchitectureDiagram from "./components/diagram/ArchitectureDiagram";
import { SeverityBar, PillarBadges, ThreatCard } from "./components/shared";
import ThreatBrowser from "./components/shared/ThreatBrowser";
import { getTopologySummary } from "./utils/threatEngine";
import Questionnaire from "./components/steps/Questionnaire";
import {
  AddComponentModal, AddConnectionModal, CustomThreatModal,
  SaveLoadModal, ExportModal, CICDModal
} from "./components/modals";

export default function App() {
  // ─── Core state ───────────────────────────────────────────────
  const [step, setStep] = useState(0);
  const [description, setDescription] = useState("");
  const [apiKey, setApiKey] = useState(() => localStorage.getItem("anthropic_api_key") || "");
  const [architecture, setArchitecture] = useState(null);
  const [threats, setThreats] = useState([]);
  const [customThreats, setCustomThreats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ─── UI state ─────────────────────────────────────────────────
  const [expandedThreat, setExpandedThreat] = useState(null);
  const [selectedComp, setSelectedComp] = useState(null);
  const [filterPillar, setFilterPillar] = useState("all");
  const [filterSeverity, setFilterSeverity] = useState("all");
  const [filterStride, setFilterStride] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterComponentType, setFilterComponentType] = useState("all");
  const [modal, setModal] = useState(null); // null | "addComp" | "addConn" | "customThreat" | "save" | "export" | "cicd"
  const [inputMode, setInputMode] = useState("nl"); // "nl" | "questionnaire"
  const [remediationStatus, setRemediationStatus] = useState({}); // { [threatId]: "open"|"in_progress"|"mitigated"|"accepted"|"deferred" }
  const [selectedFramework, setSelectedFramework] = useState(null); // null | "Agentic" | "LLM" | "MCP" | "Governance"
  const [expandedRiskCard, setExpandedRiskCard] = useState(null); // null | "external" | "boundary" | "sensitivity" | "chain" | "human"

  // ─── Derived ──────────────────────────────────────────────────
  const allThreats = useMemo(() => [...THREAT_DB, ...customThreats], [customThreats]);
  const riskScore = useMemo(() => calculateRiskScore(threats), [threats]);
  const attackPaths = useMemo(() => findAttackPaths(threats), [threats]);
  const complianceSummary = useMemo(() => getComplianceSummary(threats), [threats]);

  // Re-identify threats when architecture or custom threats change
  useEffect(() => {
    if (architecture) {
      setThreats(identifyThreats(architecture, allThreats));
    }
  }, [architecture, allThreats]);

  // Save API key
  useEffect(() => {
    if (apiKey) localStorage.setItem("anthropic_api_key", apiKey);
  }, [apiKey]);

  // ─── Actions ──────────────────────────────────────────────────
  const handleAnalyze = useCallback(async () => {
    if (!description.trim()) return;
    if (!apiKey.trim()) {
      setError("Please enter your Anthropic API key above.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const arch = await analyzeArchitecture(description, apiKey);
      setArchitecture(arch);
      setStep(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [description, apiKey]);

  const addComponent = (comp) => {
    setArchitecture((a) => ({ ...a, components: [...a.components, comp] }));
  };

  const removeComponent = (id) => {
    setArchitecture((a) => ({
      ...a,
      components: a.components.filter((c) => c.id !== id),
      connections: a.connections.filter((c) => c.source !== id && c.target !== id),
      trust_boundaries: a.trust_boundaries.map((tb) => ({
        ...tb,
        component_ids: tb.component_ids.filter((x) => x !== id),
      })),
    }));
    if (selectedComp === id) setSelectedComp(null);
  };

  const addConnection = (conn) => {
    setArchitecture((a) => ({ ...a, connections: [...(a.connections || []), conn] }));
  };

  const removeConnection = (idx) => {
    setArchitecture((a) => ({ ...a, connections: a.connections.filter((_, i) => i !== idx) }));
  };

  const addCustomThreat = (threat) => {
    setCustomThreats((prev) => [...prev, threat]);
  };

  const handleLoadModel = (data) => {
    if (data.architecture) setArchitecture(data.architecture);
    if (data.customThreats) setCustomThreats(data.customThreats);
    setStep(1);
  };

  const handleReset = () => {
    setStep(0);
    setArchitecture(null);
    setThreats([]);
    setSelectedComp(null);
    setExpandedThreat(null);
  };

  const handleQuestionnaireComplete = (arch) => {
    setArchitecture(arch);
    setStep(1);
  };

  const handleRemediationChange = (threatId, status) => {
    setRemediationStatus((prev) => ({ ...prev, [threatId]: status }));
  };

  // ─── Filtered threats ─────────────────────────────────────────
  const filteredThreats = useMemo(() => {
    let result = threats;
    if (filterPillar !== "all") result = result.filter((t) => t.pillar === filterPillar);
    if (filterSeverity !== "all") result = result.filter((t) => (t.effectiveSeverity || t.severity) === filterSeverity);
    if (filterStride !== "all") result = result.filter((t) => t.stride?.includes(filterStride));
    if (filterStatus !== "all") {
      result = result.filter((t) => {
        const status = remediationStatus[t.id] || "open";
        return status === filterStatus;
      });
    }

    if (filterComponentType !== "all") {
      result = result.filter((t) => t.applies.includes(filterComponentType));
    } else if (selectedComp) {
      const comp = architecture?.components?.find((c) => c.id === selectedComp);
      if (comp) result = result.filter((t) => t.applies.includes(comp.type));
    }
    return result;
  }, [threats, filterPillar, filterSeverity, filterStride, filterStatus, filterComponentType, selectedComp, architecture, remediationStatus]);

  // ─── Tab config ───────────────────────────────────────────────
  const tabs = [
    { icon: <Layout size={14} />, label: "Describe" },
    { icon: <Eye size={14} />, label: "Architecture" },
    { icon: <Shield size={14} />, label: "Threats" },
    { icon: <FileText size={14} />, label: "Report" },
  ];

  // ═════════════════════════════════════════════════════════════
  // RENDER
  // ═════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, #F8FAFC 0%, #F1F5F9 40%, #EEF2FF 100%)' }}>
      {/* ── Header ── */}
      <header className="header-glass sticky top-0 z-40 no-print">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Shield size={17} className="text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-2">
                Gurkha Shield
                <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-full border border-indigo-200 uppercase tracking-wider">Alpha</span>
              </h1>
              <p className="text-[10px] text-slate-400 tracking-wider uppercase font-medium">OWASP · MITRE ATLAS · NIST AI RMF</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {architecture && (
              <>
                {/* Step progress indicator */}
                <div className="hidden md:flex items-center gap-1 bg-slate-50/80 rounded-xl p-1 border border-slate-200/50">
                  {tabs.map((t, i) => (
                    <button key={i} onClick={() => setStep(i)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                        step === i
                          ? "bg-white shadow-sm text-slate-800 ring-1 ring-indigo-100"
                          : "text-slate-400 hover:text-slate-600 hover:bg-white/60"
                      }`}>
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                        step === i ? "bg-indigo-600 text-white" : i < step ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"
                      }`}>
                        {i < step ? <CheckCircle size={10} /> : i + 1}
                      </span>
                      {t.label}
                    </button>
                  ))}
                </div>
                {/* Mobile step dots */}
                <div className="flex md:hidden items-center gap-1.5">
                  {tabs.map((_, i) => (
                    <button key={i} onClick={() => setStep(i)}
                      className={`w-2 h-2 rounded-full transition-all duration-200 ${
                        step === i ? "bg-indigo-600 w-5" : i < step ? "bg-emerald-500" : "bg-slate-300"
                      }`} />
                  ))}
                </div>
                <div className="w-px h-6 bg-slate-200" />
                <button onClick={() => setModal("save")} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors" title="Save/Load">
                  <Save size={15} />
                </button>
                <button onClick={() => setModal("export")} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors" title="Export">
                  <Download size={15} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">

        {/* ═══════════════════════════════════════════════════════
            STEP 0: DESCRIBE
        ═══════════════════════════════════════════════════════ */}
        {step === 0 && (
          <div className="animate-fade-in-up">
            {/* Hero section */}
            <div className="hero-gradient rounded-3xl p-8 sm:p-14 mb-10 text-center relative shadow-2xl shadow-indigo-900/10">
              <div className="relative z-10">
                <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-white/10 rounded-full border border-white/15 mb-6 backdrop-blur-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-semibold text-slate-200 tracking-wide">31+ threats across 5 frameworks</span>
                </div>
                <h2 className="text-3xl sm:text-5xl font-extrabold text-white mb-4 tracking-tight leading-tight">
                  Threat Model Your
                  <span className="bg-gradient-to-r from-indigo-300 via-purple-300 to-pink-300 bg-clip-text text-transparent"> AI System</span>
                </h2>
                <p className="text-slate-300/80 text-sm sm:text-base max-w-lg mx-auto leading-relaxed">
                  Describe your architecture in plain English. Get a comprehensive security analysis with actionable mitigations.
                </p>
              </div>
            </div>

            <div className="max-w-3xl mx-auto">
              {/* Mode toggle */}
              <div className="flex justify-center mb-6">
                <div className="inline-flex bg-slate-100/80 rounded-2xl p-1.5 gap-1 border border-slate-200/50 shadow-sm">
                  <button onClick={() => setInputMode("nl")}
                    className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${inputMode === "nl" ? "bg-white shadow-md text-indigo-700 ring-1 ring-indigo-100" : "text-slate-400 hover:text-slate-600"}`}>
                    ✏️ Free Text
                  </button>
                  <button onClick={() => setInputMode("questionnaire")}
                    className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${inputMode === "questionnaire" ? "bg-white shadow-md text-indigo-700 ring-1 ring-indigo-100" : "text-slate-400 hover:text-slate-600"}`}>
                    🧭 Guided Mode
                  </button>
                </div>
              </div>

            {/* Questionnaire mode */}
            {inputMode === "questionnaire" && (
              <Questionnaire onComplete={handleQuestionnaireComplete} />
            )}

            {/* NL mode */}
            {inputMode === "nl" && (<>
            <div className="glass-card rounded-2xl overflow-hidden shadow-xl shadow-slate-200/50">
              <div className="p-7">
                {/* API Key */}
                <div className="mb-6">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                    🔑 Anthropic API Key
                    <span className="text-[10px] font-medium normal-case tracking-normal text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">🔒 stored locally only</span>
                  </label>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="sk-ant-..."
                    className="input-enhanced w-full mt-2.5 px-4 py-3 rounded-xl text-sm font-mono bg-slate-50/50"
                  />
                </div>

                {/* Description */}
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 block">📝 Describe your architecture</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Example: I have a multi-agent system with a FastAPI orchestrator on EKS, 3 specialized agents (research, writing, QA), MCP servers for Gmail and Slack, AstraDB for vector storage, Redis for session memory, and Azure OpenAI as the LLM provider..."
                  className="input-enhanced w-full h-36 p-4 text-sm rounded-xl resize-none bg-slate-50/50"
                />

                {error && (
                  <div className="mt-3 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 animate-fade-in">
                    <AlertTriangle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-red-700 font-medium">{error}</p>
                  </div>
                )}

                <button onClick={handleAnalyze} disabled={!description.trim() || loading}
                  className="glow-button mt-5 w-full flex items-center justify-center gap-3 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 disabled:opacity-40 disabled:hover:from-indigo-600 disabled:hover:to-purple-600 transition-all duration-300 shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0">
                  {loading ? <><Loader2 size={16} className="animate-spin" />Analyzing architecture...</> : <><Zap size={16} />Analyze Architecture</>}
                </button>
              </div>

              <div className="border-t border-slate-100 bg-gradient-to-b from-slate-50/80 to-white px-6 py-5">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">💡 Try an example</p>
                <div className="space-y-2.5">
                  {EXAMPLE_PROMPTS.map((prompt, i) => (
                    <button key={i} onClick={() => setDescription(prompt)}
                      className="group w-full text-left p-3.5 text-xs text-slate-500 bg-white border border-slate-200 rounded-xl hover:border-indigo-300 hover:bg-indigo-50/30 hover:text-slate-700 transition-all duration-200 hover:shadow-sm">
                      <span className="flex items-start gap-2">
                        <span className="text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity mt-0.5">→</span>
                        <span>{prompt}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Framework cards — clickable */}
            <div className="mt-10">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 text-center">
                🛡️ Click a framework to browse all threats — no architecture needed
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { name: "OWASP Agentic", pillar: "Agentic", icon: "🤖", color: "#F59E0B", label: "risks" },
                  { name: "OWASP LLM", pillar: "LLM", icon: "🧠", color: "#6366F1", label: "risks" },
                  { name: "MCP Security", pillar: "MCP", icon: "🔌", color: "#EC4899", label: "risks" },
                  { name: "NIST AI RMF", pillar: "Governance", icon: "🏛️", color: "#10B981", label: "gaps" },
                ].map((fw) => {
                  const fwThreats = THREAT_DB.filter((t) => t.pillar === fw.pillar);
                  const isActive = selectedFramework === fw.pillar;
                  return (
                    <button
                      key={fw.name}
                      onClick={() => setSelectedFramework(isActive ? null : fw.pillar)}
                      className={`framework-card p-5 bg-white border-2 rounded-2xl text-left transition-all duration-300 ${
                        isActive
                          ? "border-indigo-400 ring-2 ring-indigo-100 shadow-lg shadow-indigo-100/50 scale-[1.02]"
                          : "border-slate-200 hover:border-slate-300 hover:shadow-md"
                      }`}
                      style={{ '--fw-color': fw.color }}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-lg">{fw.icon}</span>
                        <p className="text-xs font-bold text-slate-800">{fw.name}</p>
                      </div>
                      <p className="text-xl font-bold" style={{ color: fw.color }}>{fwThreats.length}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5 font-medium">
                        {fw.label} · {fwThreats[0]?.id}–{fwThreats[fwThreats.length - 1]?.id}
                      </p>
                      <p className="text-[10px] text-indigo-500 mt-2 font-semibold">
                        {isActive ? "▾ Click to close" : "▸ Click to explore"}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* ThreatBrowser panel */}
              {selectedFramework && (
                <ThreatBrowser
                  threats={THREAT_DB.filter((t) => t.pillar === selectedFramework)}
                  pillarName={
                    selectedFramework === "Agentic" ? "OWASP Agentic Top 10" :
                    selectedFramework === "LLM" ? "OWASP LLM Top 10" :
                    selectedFramework === "MCP" ? "MCP Security" :
                    "NIST AI RMF Governance"
                  }
                  onClose={() => setSelectedFramework(null)}
                />
              )}
            </div>
            </>)}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════
            STEP 1: ARCHITECTURE
        ═══════════════════════════════════════════════════════ */}
        {step === 1 && architecture && (
          <div>
            <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
              <div>
                <h2 className="text-xl font-semibold text-slate-800">{architecture.system_name || "System Architecture"}</h2>
                <p className="text-xs text-slate-500">
                  {architecture.description} · <span className="capitalize font-medium">{architecture.pattern}</span> · {architecture.components.length} components
                </p>
              </div>
              <div className="flex gap-2 flex-wrap no-print">
                <button onClick={() => setModal("addComp")} className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 font-medium transition-all"><Plus size={12} />Component</button>
                <button onClick={() => setModal("addConn")} className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 font-medium transition-all"><Link2 size={12} />Connection</button>
                <button onClick={handleReset} className="flex items-center gap-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all"><RotateCcw size={12} /></button>
                <button onClick={() => setStep(2)} className="flex items-center gap-1.5 px-4 py-1.5 text-xs bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 font-semibold shadow-sm shadow-indigo-500/20 transition-all">Threats <ArrowRight size={12} /></button>
              </div>
            </div>

            {/* Diagram — toggle between React Flow and static SVG */}
            <FlowDiagram
              architecture={architecture}
              allThreats={allThreats}
              onArchitectureChange={setArchitecture}
              selectedComponent={selectedComp}
              onSelectComponent={(id) => setSelectedComp(selectedComp === id ? null : id)}
            />

            {/* Topology analysis summary — Interactive */}
            {(() => {
              const topo = getTopologySummary(architecture);
              if (!topo) return null;

              const riskLevel = (topo.externalComponents > 1 || topo.trustBoundaryCrossings > 2 || topo.highSensitivityConnections > 0 || !topo.hasHumanInLoop)
                ? 'high' : (topo.externalComponents > 0 || topo.trustBoundaryCrossings > 0 || topo.maxChainDepth > 3) ? 'medium' : 'low';
              const riskColors = { high: { bg: 'bg-red-100', text: 'text-red-700', label: 'High Risk', color: '#DC2626' }, medium: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Medium Risk', color: '#D97706' }, low: { bg: 'bg-green-100', text: 'text-green-700', label: 'Low Risk', color: '#16A34A' } };
              const rc = riskColors[riskLevel];

              // External components list
              const externalComps = architecture.components.filter(c => c.properties?.external === true);
              // High-sensitivity connections list
              const highSensConns = (architecture.connections || []).filter(c => c.data_sensitivity === "high").map(cn => {
                const src = architecture.components.find(c => c.id === cn.source);
                const tgt = architecture.components.find(c => c.id === cn.target);
                return { ...cn, srcName: src?.name || cn.source, tgtName: tgt?.name || cn.target };
              });
              // Trust boundary crossings
              const boundaryMap = {};
              (architecture.trust_boundaries || []).forEach(tb => { tb.component_ids.forEach(id => { boundaryMap[id] = tb; }); });
              const crossingConns = (architecture.connections || []).filter(cn => {
                const srcB = boundaryMap[cn.source]; const tgtB = boundaryMap[cn.target];
                return srcB?.id !== tgtB?.id;
              }).map(cn => {
                const src = architecture.components.find(c => c.id === cn.source);
                const tgt = architecture.components.find(c => c.id === cn.target);
                return { ...cn, srcName: src?.name || cn.source, tgtName: tgt?.name || cn.target, srcBoundary: boundaryMap[cn.source]?.name || 'none', tgtBoundary: boundaryMap[cn.target]?.name || 'none' };
              });
              // Most connected components
              const mostConnected = topo.mostConnected.map(mc => {
                const comp = architecture.components.find(c => c.id === mc.id);
                return { ...mc, name: comp?.name || mc.id, type: comp?.type || 'unknown' };
              });

              const cards = [
                {
                  key: 'external', icon: '🌐', title: 'External Components', value: topo.externalComponents,
                  color: topo.externalComponents > 0 ? '#D97706' : '#16A34A',
                  iconBg: topo.externalComponents > 0 ? '#FEF3C7' : '#F0FDF4',
                  subtitle: 'Components outside your control',
                  riskImpact: topo.externalComponents > 0
                    ? `${topo.externalComponents} component${topo.externalComponents > 1 ? 's' : ''} outside your security perimeter increase attack surface by ~15% each. External components can be compromised without your knowledge.`
                    : 'All components are within your control. This reduces supply chain and third-party risk exposure.',
                  details: externalComps.length > 0
                    ? externalComps.map(c => ({ label: c.name, sub: c.type.replace('_', ' '), icon: COMPONENT_ICONS[c.type] || '📦' }))
                    : null,
                  recommendations: topo.externalComponents > 0
                    ? ['Implement input validation on all data from external sources', 'Add monitoring and anomaly detection at external boundaries', 'Use API gateways with rate limiting for external integrations', 'Ensure fallback behavior if external components become unavailable']
                    : ['Continue maintaining internal control over components', 'Monitor for any new external dependencies added'],
                  relatedThreats: threats.filter(t => ['ASI04', 'LLM03', 'MCP03'].includes(t.id)),
                },
                {
                  key: 'boundary', icon: '🔒', title: 'Trust Boundary Crossings', value: topo.trustBoundaryCrossings,
                  color: topo.trustBoundaryCrossings > 2 ? '#DC2626' : topo.trustBoundaryCrossings > 0 ? '#D97706' : '#16A34A',
                  iconBg: topo.trustBoundaryCrossings > 2 ? '#FEE2E2' : topo.trustBoundaryCrossings > 0 ? '#FEF3C7' : '#F0FDF4',
                  subtitle: 'Data flows across security zones',
                  riskImpact: topo.trustBoundaryCrossings > 0
                    ? `${topo.trustBoundaryCrossings} connection${topo.trustBoundaryCrossings > 1 ? 's' : ''} cross trust boundaries. Each crossing is a potential point for data interception, injection, or unauthorized access. Boundary crossings amplify threat scores by up to 25%.`
                    : 'No connections cross trust boundaries. Data stays within its designated security zone.',
                  details: crossingConns.length > 0
                    ? crossingConns.map(cn => ({ label: `${cn.srcName} → ${cn.tgtName}`, sub: `${cn.srcBoundary} → ${cn.tgtBoundary}`, icon: '🔀' }))
                    : null,
                  recommendations: topo.trustBoundaryCrossings > 0
                    ? ['Encrypt all data crossing trust boundaries (mTLS, TLS 1.3)', 'Implement zero-trust verification at each boundary crossing', 'Add authentication and authorization checks at boundary entry points', 'Log and monitor all cross-boundary data flows for anomalies']
                    : ['Maintain current boundary isolation', 'Review boundaries periodically as architecture evolves'],
                  relatedThreats: threats.filter(t => ['ASI07', 'ASI03', 'MCP01'].includes(t.id)),
                },
                {
                  key: 'sensitivity', icon: '🔥', title: 'High-Sensitivity Connections', value: topo.highSensitivityConnections,
                  color: topo.highSensitivityConnections > 0 ? '#DC2626' : '#16A34A',
                  iconBg: topo.highSensitivityConnections > 0 ? '#FEE2E2' : '#F0FDF4',
                  subtitle: 'Critical data in transit',
                  riskImpact: topo.highSensitivityConnections > 0
                    ? `${topo.highSensitivityConnections} connection${topo.highSensitivityConnections > 1 ? 's carry' : ' carries'} highly sensitive data (PII, credentials, secrets). These amplify threat severity by up to 30% and are primary targets for data exfiltration attacks.`
                    : 'No high-sensitivity data flows detected. Consider reviewing data classifications to ensure accuracy.',
                  details: highSensConns.length > 0
                    ? highSensConns.map(cn => ({ label: `${cn.srcName} → ${cn.tgtName}`, sub: cn.label || 'data flow', icon: '⚡' }))
                    : null,
                  recommendations: topo.highSensitivityConnections > 0
                    ? ['Apply end-to-end encryption on all high-sensitivity connections', 'Implement DLP (Data Loss Prevention) filters on output channels', 'Use field-level encryption for PII and credentials in transit', 'Add data masking and tokenization where possible', 'Monitor for data exfiltration patterns on these connections']
                    : ['Validate that data sensitivity classifications are accurate', 'Consider adding sensitivity labels to undeclared connections'],
                  relatedThreats: threats.filter(t => ['ASI09', 'LLM02', 'MCP01'].includes(t.id)),
                },
                {
                  key: 'chain', icon: '🔗', title: 'Max Chain Depth', value: topo.maxChainDepth,
                  color: topo.maxChainDepth > 3 ? '#D97706' : '#16A34A',
                  iconBg: topo.maxChainDepth > 3 ? '#FEF3C7' : '#F0FDF4',
                  subtitle: 'Longest agent-to-resource path',
                  riskImpact: topo.maxChainDepth > 3
                    ? `Agent chains of depth ${topo.maxChainDepth} mean cascading failures can propagate through ${topo.maxChainDepth} hops. Each hop amplifies cascading threats (ASI06, ASI07) by ~10%. Long chains make it harder to trace the root cause of failures.`
                    : `Chain depth of ${topo.maxChainDepth} is within safe limits. Shorter chains mean faster failure detection and easier debugging.`,
                  details: mostConnected.length > 0
                    ? mostConnected.map(mc => ({ label: mc.name, sub: `${mc.count} connections · ${mc.type.replace('_', ' ')}`, icon: COMPONENT_ICONS[mc.type] || '📦' }))
                    : null,
                  detailsTitle: 'Most Connected Components',
                  recommendations: topo.maxChainDepth > 3
                    ? ['Add cross-agent output verification gates between hops', 'Implement circuit breakers to stop cascading failures', 'Use confidence scoring with threshold-based rejection at each hop', 'Consider flattening deep chains with direct connections where possible']
                    : ['Monitor chain depth as new agents/tools are added', 'Maintain current architecture simplicity'],
                  relatedThreats: threats.filter(t => ['ASI06', 'ASI07', 'ASI08'].includes(t.id)),
                },
                {
                  key: 'human', icon: '👤', title: 'Human-in-the-Loop', value: topo.hasHumanInLoop ? '✓' : '✗',
                  color: topo.hasHumanInLoop ? '#16A34A' : '#DC2626',
                  iconBg: topo.hasHumanInLoop ? '#F0FDF4' : '#FEE2E2',
                  subtitle: 'Manual oversight present',
                  riskImpact: topo.hasHumanInLoop
                    ? 'A monitor or gateway component provides human oversight. This reduces autonomy-related risk scores (ASI08, ASI10, LLM06) by ~15%. Human oversight catches rogue behavior and prevents uncontrolled cascading actions.'
                    : 'No human oversight detected. Autonomy-related threats operate at full severity. Without human-in-the-loop, rogue agents, excessive autonomy, and cascading failures have no manual safety net.',
                  details: (() => {
                    const overseers = architecture.components.filter(c => c.type === 'monitor' || c.type === 'gateway');
                    return overseers.length > 0
                      ? overseers.map(c => ({ label: c.name, sub: c.type.replace('_', ' '), icon: COMPONENT_ICONS[c.type] || '📦' }))
                      : null;
                  })(),
                  recommendations: !topo.hasHumanInLoop
                    ? ['Add a monitoring component for real-time behavioral oversight', 'Implement an API gateway with approval workflows for sensitive actions', 'Require human approval for irreversible or high-impact operations', 'Deploy canary tasks to periodically verify agent integrity']
                    : ['Ensure oversight covers all critical decision paths', 'Add alerting for anomalous agent behavior patterns', 'Test that kill switches and circuit breakers are operational'],
                  relatedThreats: threats.filter(t => ['ASI08', 'ASI10', 'LLM06'].includes(t.id)),
                },
              ];

              return (
                <div className="mt-8 bg-gradient-to-r from-slate-50 to-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-800 to-slate-700 flex items-center justify-center shadow-lg shadow-slate-800/20">
                        <Shield size={18} className="text-white" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-800">Architecture Risk Analysis</h3>
                        <p className="text-xs text-slate-500">Click any card to explore topology risk factors in detail</p>
                      </div>
                    </div>
                    <span className={`px-4 py-1.5 rounded-full text-sm font-bold ${rc.bg} ${rc.text}`}>
                      {rc.label}
                    </span>
                  </div>

                  {/* Risk score bar */}
                  <div className="mb-6 p-3 bg-white border border-slate-200 rounded-xl">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Topology Risk Score</span>
                      <span className="text-xs text-slate-400 ml-auto">{riskScore}/100</span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700 ease-out" style={{
                        width: `${riskScore}%`,
                        background: `linear-gradient(90deg, ${riskScore > 70 ? '#DC2626' : riskScore > 40 ? '#EA580C' : riskScore > 20 ? '#CA8A04' : '#16A34A'} 0%, ${riskScore > 70 ? '#EF4444' : riskScore > 40 ? '#F97316' : riskScore > 20 ? '#EAB308' : '#22C55E'} 100%)`
                      }} />
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-[10px] text-green-500 font-medium">Low</span>
                      <span className="text-[10px] text-amber-500 font-medium">Medium</span>
                      <span className="text-[10px] text-red-500 font-medium">Critical</span>
                    </div>
                  </div>

                  {/* Interactive cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                    {cards.map((card) => {
                      const isExpanded = expandedRiskCard === card.key;
                      return (
                        <button key={card.key} onClick={() => setExpandedRiskCard(isExpanded ? null : card.key)}
                          className={`relative bg-white border-2 rounded-xl p-4 text-center transition-all duration-300 cursor-pointer ${
                            isExpanded
                              ? 'border-indigo-400 ring-2 ring-indigo-100 shadow-lg scale-[1.03]'
                              : 'border-slate-200 hover:border-slate-300 hover:shadow-md hover:scale-[1.01]'
                          }`}>
                          <div className="w-11 h-11 rounded-full mx-auto mb-2 flex items-center justify-center transition-transform duration-300"
                               style={{ backgroundColor: card.iconBg, transform: isExpanded ? 'scale(1.1)' : 'scale(1)' }}>
                            <span className="text-lg">{card.icon}</span>
                          </div>
                          <p className="text-2xl font-bold transition-colors" style={{ color: card.color }}>
                            {card.value}
                          </p>
                          <p className="text-xs text-slate-600 font-semibold mt-0.5">{card.title}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">{card.subtitle}</p>
                          <div className={`mt-2 text-[10px] font-bold transition-colors ${isExpanded ? 'text-indigo-500' : 'text-slate-300'}`}>
                            {isExpanded ? '▾ Click to close' : '▸ Click for details'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Expanded detail panel */}
                  {expandedRiskCard && (() => {
                    const card = cards.find(c => c.key === expandedRiskCard);
                    if (!card) return null;
                    return (
                      <div className="mt-4 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm animate-fade-in">
                        <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">{card.icon}</span>
                              <div>
                                <h4 className="text-sm font-bold text-slate-800">{card.title}</h4>
                                <p className="text-xs text-slate-500">{card.subtitle}</p>
                              </div>
                            </div>
                            <button onClick={() => setExpandedRiskCard(null)} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                              <X size={16} />
                            </button>
                          </div>
                        </div>

                        <div className="p-6 space-y-5">
                          {/* Risk Impact */}
                          <div>
                            <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                              <AlertTriangle size={12} />Risk Impact
                            </h5>
                            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-lg p-3 border border-slate-100">
                              {card.riskImpact}
                            </p>
                          </div>

                          {/* Affected Items */}
                          {card.details && card.details.length > 0 && (
                            <div>
                              <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                {card.detailsTitle || 'Affected Items'}
                              </h5>
                              <div className="space-y-1.5">
                                {card.details.map((item, i) => (
                                  <div key={i} className="flex items-center gap-3 px-3 py-2 bg-slate-50 rounded-lg border border-slate-100 hover:bg-slate-100 transition-colors">
                                    <span className="text-base flex-shrink-0">{item.icon}</span>
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-slate-800 truncate">{item.label}</p>
                                      <p className="text-xs text-slate-500 capitalize">{item.sub}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Recommendations */}
                          <div>
                            <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                              <CheckCircle size={12} className="text-emerald-500" />Recommendations
                            </h5>
                            <div className="space-y-1.5">
                              {card.recommendations.map((rec, i) => (
                                <div key={i} className="flex items-start gap-2.5 px-3 py-2 bg-emerald-50/50 rounded-lg border border-emerald-100">
                                  <span className="text-xs font-bold text-emerald-600 mt-0.5 flex-shrink-0">{i + 1}.</span>
                                  <span className="text-sm text-slate-700">{rec}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Related Threats */}
                          {card.relatedThreats && card.relatedThreats.length > 0 && (
                            <div>
                              <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                <Shield size={12} />Related Threats ({card.relatedThreats.length})
                              </h5>
                              <div className="space-y-1">
                                {card.relatedThreats.map(t => {
                                  const sev = SEVERITY_CONFIG[t.effectiveSeverity || t.severity];
                                  return (
                                    <div key={t.id} className="flex items-center gap-3 px-3 py-2 bg-slate-50 rounded-lg border border-slate-100 hover:bg-slate-100 transition-colors cursor-pointer"
                                      onClick={() => { setStep(2); setExpandedThreat(t.id); }}>
                                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: sev?.color }} />
                                      <span className="text-xs font-mono text-slate-400">{t.id}</span>
                                      <span className="text-sm font-medium text-slate-700 flex-1 truncate">{t.name}</span>
                                      <span className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: sev?.bg, color: sev?.color }}>{sev?.label}</span>
                                      {t.topologyScore !== undefined && (
                                        <span className="text-xs text-slate-400 font-mono">Score: {t.topologyScore}</span>
                                      )}
                                      <ArrowRight size={12} className="text-slate-300 flex-shrink-0" />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Attack Chains preview */}
                          {card.key === 'chain' && attackPaths.length > 0 && (
                            <div>
                              <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                🔗 Active Attack Chains ({attackPaths.length})
                              </h5>
                              <div className="space-y-1.5">
                                {attackPaths.slice(0, 3).map(chain => (
                                  <div key={chain.id} className="px-3 py-2.5 bg-red-50/50 rounded-lg border border-red-100">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className={`text-xs px-1.5 py-0.5 rounded font-bold ${chain.severity === 'critical' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{chain.severity}</span>
                                      <span className="text-sm font-semibold text-slate-800">{chain.name}</span>
                                    </div>
                                    <p className="text-xs text-slate-600">{chain.description}</p>
                                    <div className="flex items-center gap-1.5 mt-2">
                                      {chain.steps.map((stepId, si) => (
                                        <span key={stepId} className="flex items-center gap-1">
                                          <span className="text-xs font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">{stepId}</span>
                                          {si < chain.steps.length - 1 && <ArrowRight size={10} className="text-slate-300" />}
                                        </span>
                                      ))}
                                    </div>
                                    {chain.realWorld && (
                                      <p className="text-[10px] text-slate-400 mt-1.5 italic">Real-world: {chain.realWorld}</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })()}

            {/* ── Selected Component Threats Panel ── */}
            {selectedComp && (() => {
              const comp = architecture.components.find((c) => c.id === selectedComp);
              if (!comp) return null;
              const compThreats = threats.filter((t) => t.applies.includes(comp.type));
              const critCount = compThreats.filter((t) => (t.effectiveSeverity || t.severity) === "critical").length;
              const highCount = compThreats.filter((t) => (t.effectiveSeverity || t.severity) === "high").length;

              return (
                <div className="mt-4 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-sm"
                             style={{ backgroundColor: `${COMPONENT_COLORS[comp.type]}20` }}>
                          <span className="text-2xl">{COMPONENT_ICONS[comp.type]}</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-slate-800">{comp.name}</h3>
                            <span className="text-sm text-slate-500 capitalize px-2 py-1 bg-slate-100 rounded-full">
                              {comp.type.replace("_", " ")}
                            </span>
                            {comp.properties?.external && (
                              <span className="text-sm text-orange-600 px-2 py-1 bg-orange-50 rounded-full border border-orange-200">
                                External
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-600 mt-1">
                            {compThreats.length} security threats identified
                            {critCount > 0 && <span className="text-red-600 font-semibold"> • {critCount} critical</span>}
                            {highCount > 0 && <span className="text-orange-600 font-semibold"> • {highCount} high</span>}
                          </p>
                        </div>
                      </div>
                      <button onClick={() => setSelectedComp(null)}
                        className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                        <X size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                    {compThreats.map((t) => {
                      const sev = SEVERITY_CONFIG[t.effectiveSeverity || t.severity];
                      const pillar = PILLAR_COLORS[t.pillar] || PILLAR_COLORS.Custom;
                      const isExpanded = expandedThreat === t.id;

                      return (
                        <div key={t.id}>
                          <button
                            onClick={() => setExpandedThreat(isExpanded ? null : t.id)}
                            className="w-full flex items-center gap-3 px-5 py-3.5 text-left hover:bg-slate-50 transition-colors"
                          >
                            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: sev.color }} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-mono text-slate-400">{t.id}</span>
                                <span className={`text-xs px-1.5 py-0.5 rounded border ${pillar.badge}`}>{t.pillar}</span>
                                <span className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: sev.bg, color: sev.color }}>{sev.label}</span>
                                {t.topologyScore !== undefined && (
                                  <span className="text-xs text-slate-400">Score: {t.topologyScore}</span>
                                )}
                              </div>
                              <p className="text-sm font-medium text-slate-800 mt-1">{t.name}</p>
                            </div>
                            {isExpanded ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
                          </button>

                          {isExpanded && (
                            <div className="px-5 pb-4 bg-slate-50 border-t border-slate-100">
                              <p className="text-sm text-slate-600 py-3">{t.desc}</p>
                              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Mitigations</p>
                              <div className="space-y-1.5">
                                {t.mitigations.map((m, i) => (
                                  <div key={i} className="flex items-start gap-2">
                                    <CheckCircle size={14} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                                    <span className="text-sm text-slate-700">{m}</span>
                                  </div>
                                ))}
                              </div>
                              {t.atlas?.length > 0 && (
                                <div className="flex gap-1.5 mt-3">
                                  <span className="text-xs text-slate-400">ATLAS:</span>
                                  {t.atlas.map((a) => (
                                    <a key={a} href={`https://atlas.mitre.org/techniques/${a}`} target="_blank" rel="noopener noreferrer"
                                      className="text-xs font-mono text-indigo-600 hover:text-indigo-800 underline">{a}</a>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {compThreats.length === 0 && (
                    <div className="px-5 py-8 text-center text-slate-400">
                      <Shield size={24} className="mx-auto mb-2 opacity-40" />
                      <p className="text-sm">No threats identified for this component type.</p>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Editable component/connection list */}
            <div className="mt-4 bg-white border border-slate-200 rounded-lg overflow-hidden no-print">
              <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800"><Edit3 size={12} className="inline mr-1" />Edit Architecture</h3>
                <span className="text-xs text-slate-400">{architecture.components.length} components · {architecture.connections?.length || 0} connections</span>
              </div>
              <div className="divide-y divide-gray-100 max-h-52 overflow-y-auto">
                {architecture.components.map((c) => (
                  <div key={c.id} className={`flex items-center gap-3 px-3 py-1.5 hover:bg-slate-50 ${selectedComp === c.id ? "bg-slate-100" : ""}`}>
                    <span>{COMPONENT_ICONS[c.type]}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-slate-800 truncate">{c.name}</p>
                      <p className="text-xs text-slate-400 capitalize">{c.type.replace("_", " ")}{c.properties?.external ? " · external" : ""}</p>
                    </div>
                    <span className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                      {allThreats.filter((t) => t.applies.includes(c.type)).length} threats
                    </span>
                    <button onClick={() => removeComponent(c.id)} className="text-gray-300 hover:text-red-500"><Trash2 size={12} /></button>
                  </div>
                ))}
              </div>
              {architecture.connections?.length > 0 && (
                <div className="border-t border-slate-200">
                  <div className="px-3 py-1.5 bg-slate-50">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Connections ({architecture.connections.length})</p>
                  </div>
                  <div className="divide-y divide-gray-100 max-h-32 overflow-y-auto">
                    {architecture.connections.map((cn, i) => {
                      const src = architecture.components.find((c) => c.id === cn.source);
                      const tgt = architecture.components.find((c) => c.id === cn.target);
                      return (
                        <div key={i} className="flex items-center gap-1.5 px-3 py-1 text-xs hover:bg-slate-50">
                          <span>{src?.name || cn.source}</span>
                          <ArrowRight size={10} className="text-gray-300" />
                          <span>{tgt?.name || cn.target}</span>
                          <span className="text-slate-400">({cn.label})</span>
                          <span className={`ml-auto px-1 py-0.5 rounded ${cn.data_sensitivity === "high" ? "bg-red-100 text-red-700" : cn.data_sensitivity === "medium" ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-500"}`}>
                            {cn.data_sensitivity}
                          </span>
                          <button onClick={() => removeConnection(i)} className="text-gray-300 hover:text-red-500"><Trash2 size={10} /></button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="mt-3 grid grid-cols-4 gap-3">
              {[
                ["Components", architecture.components.length, "#3B82F6"],
                ["Connections", architecture.connections?.length || 0, "#8B5CF6"],
                ["Boundaries", architecture.trust_boundaries?.length || 0, "#10B981"],
                ["Threats", threats.length, riskScore > 70 ? "#DC2626" : riskScore > 40 ? "#EA580C" : "#CA8A04"],
              ].map(([label, value, color]) => (
                <div key={label} className="bg-white border border-slate-200 rounded-lg p-5">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="text-xl font-semibold" style={{ color }}>{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════
            STEP 2: THREATS
        ═══════════════════════════════════════════════════════ */}
        {step === 2 && (
          <div>
            <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
              <div>
                <h2 className="text-xl font-semibold text-slate-800">Identified Threats ({filteredThreats.length})</h2>
              </div>
              <div className="flex gap-1.5 no-print">
                <button onClick={() => setModal("customThreat")}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs border border-gray-300 bg-slate-50 text-slate-600 rounded-lg hover:bg-slate-100 font-medium">
                  <Plus size={12} />Custom Threat
                </button>
                <button onClick={() => setStep(1)} className="flex items-center gap-1 px-3 py-1.5 text-xs border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all">
                  <ChevronLeft size={12} />Architecture
                </button>
                <button onClick={() => setStep(3)} className="flex items-center gap-1.5 px-4 py-1.5 text-xs bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 font-semibold shadow-sm shadow-indigo-500/20 transition-all">
                  Report <ArrowRight size={12} />
                </button>
              </div>
            </div>

            {/* Summary */}
            <div className="bg-white border border-slate-200 rounded-lg p-3 mb-5">
              <div className="flex flex-col sm:flex-row gap-3">
                <SeverityBar threats={filteredThreats} />
                <div className="sm:ml-auto"><PillarBadges threats={filteredThreats} /></div>
              </div>
            </div>

            {/* Advanced Filters */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                
                {/* Pillar */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Framework Pillar</label>
                  <select 
                    value={filterPillar} 
                    onChange={(e) => { setFilterPillar(e.target.value); setSelectedComp(null); }}
                    className="w-full text-sm rounded-lg border-slate-200 bg-slate-50 border px-3 py-2 text-slate-700 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all cursor-pointer"
                  >
                    <option value="all">Every Framework</option>
                    <option value="Agentic">OWASP Agentic</option>
                    <option value="LLM">OWASP LLM</option>
                    <option value="MCP">MCP Security</option>
                    <option value="Governance">NIST Governance</option>
                    {customThreats.length > 0 && <option value="Custom">Custom Threats</option>}
                  </select>
                </div>

                {/* STRIDE */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">STRIDE Category</label>
                  <select 
                    value={filterStride} 
                    onChange={(e) => setFilterStride(e.target.value)}
                    className="w-full text-sm rounded-lg border-slate-200 bg-slate-50 border px-3 py-2 text-slate-700 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all cursor-pointer"
                  >
                    <option value="all">All Categories</option>
                    <option value="S">Spoofing</option>
                    <option value="T">Tampering</option>
                    <option value="R">Repudiation</option>
                    <option value="I">Information Disclosure</option>
                    <option value="D">Denial of Service</option>
                    <option value="E">Elevation of Privilege</option>
                  </select>
                </div>

                {/* Component Type */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Component Type</label>
                  <select 
                    value={selectedComp ? "custom_instance" : filterComponentType} 
                    onChange={(e) => { setFilterComponentType(e.target.value); setSelectedComp(null); }}
                    className="w-full text-sm rounded-lg border-slate-200 bg-slate-50 border px-3 py-2 text-slate-700 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all cursor-pointer"
                  >
                    {!selectedComp ? <option value="all">All Components</option> : <option value="custom_instance" disabled>Specific Instance Selected...</option>}
                    {COMPONENT_TYPES.map((c) => (
                       <option key={c} value={c}>{c.replace("_", " ")}</option>
                    ))}
                  </select>
                  {selectedComp && (
                    <button onClick={() => setSelectedComp(null)} className="text-[10px] text-red-500 font-semibold text-left flex items-center gap-1 hover:text-red-700">
                      <X size={10} /> Clear canvas selection
                    </button>
                  )}
                </div>

                {/* Status / Severity Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Severity</label>
                    <select 
                      value={filterSeverity} 
                      onChange={(e) => setFilterSeverity(e.target.value)}
                      className="w-full text-sm rounded-lg border-slate-200 bg-slate-50 border px-3 py-2 text-slate-700 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all cursor-pointer"
                    >
                      <option value="all">All</option>
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Status</label>
                    <select 
                      value={filterStatus} 
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="w-full text-sm rounded-lg border-slate-200 bg-slate-50 border px-3 py-2 text-slate-700 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all cursor-pointer"
                    >
                      <option value="all">Any Status</option>
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="mitigated">Mitigated</option>
                      <option value="accepted">Accepted</option>
                      <option value="deferred">Deferred</option>
                    </select>
                  </div>
                </div>

              </div>
            </div>

            {/* Threat list */}
            <div className="space-y-2">
              {filteredThreats.map((t) => (
                <ThreatCard key={t.id} threat={t} expanded={expandedThreat === t.id}
                  onToggle={() => setExpandedThreat(expandedThreat === t.id ? null : t.id)}
                  remediationStatus={remediationStatus[t.id]}
                  onStatusChange={handleRemediationChange}
                  architecture={architecture} />
              ))}
              {filteredThreats.length === 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm">
                  <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-6">
                    <Shield size={40} className="text-slate-300" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-800 mb-2">No Threats Match Filters</h3>
                  <p className="text-slate-500 mb-4 max-w-md mx-auto">
                    Try adjusting your filters or clearing the component selection to see all identified threats.
                  </p>
                  <button onClick={() => { setFilterPillar("all"); setFilterSeverity("all"); setSelectedComp(null); }}
                    className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-sm shadow-indigo-500/20">
                    Clear All Filters
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════
            STEP 3: REPORT
        ═══════════════════════════════════════════════════════ */}
        {step === 3 && architecture && (
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
              <h2 className="text-xl font-semibold text-slate-800">Threat Model Report</h2>
              <div className="flex gap-1.5 no-print">
                <button onClick={() => setStep(2)} className="flex items-center gap-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all">
                  <ChevronLeft size={12} />
                </button>
                <button onClick={() => setModal("export")} className="flex items-center gap-1.5 px-4 py-1.5 text-xs bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 font-semibold shadow-sm shadow-indigo-500/20 transition-all">
                  <Download size={12} />Export
                </button>
                <button onClick={() => setModal("cicd")} className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-slate-700 text-white rounded-xl hover:bg-slate-800 font-medium transition-all">
                  <GitBranch size={12} />CI/CD
                </button>
              </div>
            </div>

            {/* Risk Score Ring */}
            <div className="bg-gradient-to-r from-white to-slate-50 border border-slate-200 rounded-xl p-8 mb-8 shadow-sm">
              <div className="flex items-center gap-8">
                <div className="relative flex-shrink-0">
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center shadow-inner">
                    <div className="relative w-24 h-24">
                      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                        <circle cx="50" cy="50" r="45" fill="none" stroke="#F1F5F9" strokeWidth="8" />
                        <circle cx="50" cy="50" r="45" fill="none"
                          stroke={riskScore > 70 ? "#DC2626" : riskScore > 40 ? "#EA580C" : riskScore > 20 ? "#CA8A04" : "#16A34A"}
                          strokeWidth="8" strokeLinecap="round"
                          strokeDasharray={`${riskScore * 2.827} 283`} />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-3xl font-bold" style={{
                          color: riskScore > 70 ? "#DC2626" : riskScore > 40 ? "#EA580C" : riskScore > 20 ? "#CA8A04" : "#16A34A"
                        }}>
                          {riskScore}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">Risk Score</span>
                      </div>
                    </div>
                  </div>
                  {/* Risk level indicator */}
                  <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm ${
                      riskScore > 70 ? 'bg-red-500' : riskScore > 40 ? 'bg-orange-500' : riskScore > 20 ? 'bg-yellow-500' : 'bg-green-500'
                    }`}>
                      {riskScore > 70 ? 'Critical' : riskScore > 40 ? 'High' : riskScore > 20 ? 'Medium' : 'Low'}
                    </span>
                  </div>
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center">
                      <Shield size={20} className="text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-800">{architecture.system_name || "AI System"}</h3>
                      <p className="text-sm text-slate-600">{architecture.description}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                    <div className="bg-white rounded-lg p-3 border border-slate-200">
                      <p className="text-2xl font-bold text-blue-600">{architecture.components.length}</p>
                      <p className="text-xs text-slate-500 font-medium">Components</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-slate-200">
                      <p className="text-2xl font-bold text-purple-600">{threats.length}</p>
                      <p className="text-xs text-slate-500 font-medium">Threats</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-slate-200">
                      <p className="text-2xl font-bold text-green-600">{[...new Set(threats.flatMap((t) => t.atlas || []))].filter(Boolean).length}</p>
                      <p className="text-xs text-slate-500 font-medium">ATLAS Techniques</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-slate-200">
                      <p className="text-2xl font-bold text-indigo-600">{customThreats.length}</p>
                      <p className="text-xs text-slate-500 font-medium">Custom Threats</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Dashboard Analytics grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              
              {/* Severity & Frameworks (Combined compact) */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
                      <AlertTriangle size={16} className="text-red-500" />
                    </div>
                    <h3 className="font-bold text-slate-800">Threat Severity</h3>
                  </div>
                  <SeverityBar threats={threats} />
                </div>
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                      <Shield size={16} className="text-blue-500" />
                    </div>
                    <h3 className="font-bold text-slate-800">Framework Coverage</h3>
                  </div>
                  <PillarBadges threats={threats} />
                </div>
              </div>

              {/* STRIDE Distribution */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center">
                    <Layout size={16} className="text-purple-600" />
                  </div>
                  <h3 className="font-bold text-slate-800">STRIDE Category Distribution</h3>
                </div>
                <div className="space-y-3">
                  {(() => {
                    const strideCounts = { S: 0, T: 0, R: 0, I: 0, D: 0, E: 0 };
                    let maxStride = 0;
                    threats.forEach(t => {
                      if (t.stride) t.stride.forEach(s => { strideCounts[s]++; if (strideCounts[s] > maxStride) maxStride = strideCounts[s]; });
                    });
                    return ["S", "T", "R", "I", "D", "E"].map(letter => {
                      const count = strideCounts[letter];
                      const config = STRIDE_CONFIG[letter];
                      const width = maxStride > 0 ? `${(count / maxStride) * 100}%` : "0%";
                      return (
                        <div key={letter} className="flex items-center gap-3">
                          <span className="w-6 text-center font-bold text-sm text-slate-400">{letter}</span>
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden flex">
                            <div className="h-full rounded-full transition-all duration-500" style={{ width, backgroundColor: config.color }} />
                          </div>
                          <span className="w-8 text-right text-sm font-semibold text-slate-700">{count}</span>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Remediation Progress */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                    <CheckCircle size={16} className="text-emerald-500" />
                  </div>
                  <h3 className="font-bold text-slate-800">Remediation Status</h3>
                </div>
                <div className="flex flex-col gap-4">
                  {(() => {
                    const counts = { open: 0, in_progress: 0, mitigated: 0, accepted: 0, deferred: 0 };
                    threats.forEach(t => { const s = remediationStatus[t.id] || "open"; counts[s]++; });
                    
                    const formatLabel = (k) => k.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
                    const statuses = [
                      { key: "open", color: "bg-red-500 text-red-700" },
                      { key: "in_progress", color: "bg-amber-400 text-amber-700" },
                      { key: "mitigated", color: "bg-emerald-500 text-emerald-700" },
                      { key: "accepted", color: "bg-indigo-500 text-indigo-700" },
                      { key: "deferred", color: "bg-slate-400 text-slate-700" }
                    ];

                    return statuses.map(({ key, color }) => {
                      if (counts[key] === 0 && key !== "open") return null;
                      return (
                        <div key={key} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                          <div className="flex items-center gap-2">
                             <span className={`w-3 h-3 rounded-full ${color.split(" ")[0]}`} />
                             <span className={`text-sm font-medium ${color.split(" ")[1]}`}>{formatLabel(key)}</span>
                          </div>
                          <span className="font-bold text-slate-800">{counts[key]}</span>
                        </div>
                      )
                    });
                  })()}
                </div>
              </div>

            </div>

            {/* Critical + High threats */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 mb-8 shadow-sm">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                  <Zap size={16} className="text-orange-500" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">Critical & High Priority Threats</h3>
                  <p className="text-sm text-slate-500">Focus on these threats first for maximum security impact</p>
                </div>
              </div>
              <div className="space-y-2">
                {threats.filter((t) => (t.effectiveSeverity || t.severity) === "critical" || (t.effectiveSeverity || t.severity) === "high").map((t) => {
                  const sev = SEVERITY_CONFIG[t.effectiveSeverity || t.severity];
                  const pil = PILLAR_COLORS[t.pillar] || PILLAR_COLORS.Custom;
                  const affectedComps = architecture.components.filter(c => t.applies.includes(c.type));
                  return (
                    <div key={t.id} className="p-4 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                      onClick={() => { setStep(2); setExpandedThreat(t.id); }}>
                      <div className="flex items-start gap-3">
                        <span className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: sev.color }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-xs text-slate-400">{t.id}</span>
                            <span className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: sev.bg, color: sev.color }}>{sev.label}</span>
                            <span className={`text-xs px-1.5 py-0.5 rounded border ${pil.badge}`}>{t.pillar}</span>
                            {t.escalated && <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 font-bold">ESCALATED</span>}
                            {t.topologyScore !== undefined && <span className="text-[10px] text-slate-400 font-mono">Score: {t.topologyScore}</span>}
                          </div>
                          <p className="text-sm font-semibold text-slate-800 mt-1">{t.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{t.desc}</p>
                          {/* Affected components */}
                          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Affects:</span>
                            {affectedComps.map(c => (
                              <span key={c.id} className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                                <span>{COMPONENT_ICONS[c.type]}</span>
                                <span>{c.name}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                        <ArrowRight size={14} className="text-slate-300 mt-1.5 flex-shrink-0" />
                      </div>
                    </div>
                  );
                })}
              </div>

              {threats.filter((t) => (t.effectiveSeverity || t.severity) === "critical" || (t.effectiveSeverity || t.severity) === "high").length === 0 && (
                <div className="text-center py-8">
                  <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle size={32} className="text-green-500" />
                  </div>
                  <h4 className="text-lg font-semibold text-slate-800 mb-2">Excellent Security Posture</h4>
                  <p className="text-slate-500">No critical or high-severity threats identified in your architecture.</p>
                </div>
              )}
            </div>

            {/* Component risk matrix — uses identified threats with topology scoring */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 mb-8 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                  <Layout size={16} className="text-blue-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">Component Risk Matrix</h3>
                  <p className="text-xs text-slate-500">Per-component threat breakdown with topology-aware severity</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-200">
                      <th className="text-left py-2.5 px-3 text-slate-500 font-bold uppercase tracking-wider">Component</th>
                      <th className="text-left py-2.5 px-3 text-slate-500 font-bold uppercase tracking-wider">Type</th>
                      <th className="text-center py-2.5 px-3 text-slate-500 font-bold uppercase tracking-wider">Sensitivity</th>
                      <th className="text-center py-2.5 px-3 text-slate-500 font-bold uppercase tracking-wider">External</th>
                      <th className="text-center py-2.5 px-3 text-slate-500 font-bold uppercase tracking-wider">Connections</th>
                      <th className="text-center py-2.5 px-3 text-red-500 font-bold uppercase tracking-wider">Critical</th>
                      <th className="text-center py-2.5 px-3 text-orange-500 font-bold uppercase tracking-wider">High</th>
                      <th className="text-center py-2.5 px-3 text-yellow-600 font-bold uppercase tracking-wider">Medium</th>
                      <th className="text-center py-2.5 px-3 text-slate-500 font-bold uppercase tracking-wider">Total</th>
                      <th className="text-left py-2.5 px-3 text-slate-500 font-bold uppercase tracking-wider">Top Threats</th>
                    </tr>
                  </thead>
                  <tbody>
                    {architecture.components.map((comp) => {
                      const ct = threats.filter((t) => t.applies.includes(comp.type));
                      const cr = ct.filter((t) => (t.effectiveSeverity || t.severity) === "critical").length;
                      const hi = ct.filter((t) => (t.effectiveSeverity || t.severity) === "high").length;
                      const me = ct.filter((t) => (t.effectiveSeverity || t.severity) === "medium").length;
                      const total = cr + hi + me;
                      const connCount = (architecture.connections || []).filter(cn => cn.source === comp.id || cn.target === comp.id).length;
                      const topThreats = ct
                        .sort((a, b) => (b.topologyScore || 0) - (a.topologyScore || 0))
                        .slice(0, 3);
                      const riskBg = cr > 0 ? 'bg-red-50/50' : hi > 0 ? 'bg-orange-50/30' : '';
                      return (
                        <tr key={comp.id} className={`border-b border-slate-100 hover:bg-slate-50 transition-colors ${riskBg}`}>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2">
                              <span className="text-base">{COMPONENT_ICONS[comp.type]}</span>
                              <span className="font-semibold text-slate-800">{comp.name}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="capitalize text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">{comp.type.replace("_", " ")}</span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              comp.properties?.sensitivity === 'high' ? 'bg-red-100 text-red-700' :
                              comp.properties?.sensitivity === 'medium' ? 'bg-amber-100 text-amber-700' :
                              'bg-green-100 text-green-700'
                            }`}>{comp.properties?.sensitivity || 'medium'}</span>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {comp.properties?.external
                              ? <span className="text-orange-600 font-bold">Yes</span>
                              : <span className="text-slate-400">No</span>}
                          </td>
                          <td className="py-2.5 px-3 text-center font-medium text-slate-600">{connCount}</td>
                          <td className="py-2.5 px-3 text-center">{cr > 0 && <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold text-white bg-red-600 shadow-sm">{cr}</span>}</td>
                          <td className="py-2.5 px-3 text-center">{hi > 0 && <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold text-white bg-orange-500 shadow-sm">{hi}</span>}</td>
                          <td className="py-2.5 px-3 text-center">{me > 0 && <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold text-white bg-yellow-500 shadow-sm">{me}</span>}</td>
                          <td className="py-2.5 px-3 text-center">
                            <span className={`font-bold ${total > 5 ? 'text-red-600' : total > 2 ? 'text-orange-600' : 'text-slate-700'}`}>{total}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap gap-1">
                              {topThreats.map(t => (
                                <span key={t.id} className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-slate-200 bg-white text-slate-600 cursor-pointer hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 transition-colors"
                                  onClick={() => { setStep(2); setExpandedThreat(t.id); }}
                                  title={t.name}>
                                  {t.id}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* NIST AI RMF */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 mb-6">
              <h3 className="font-bold text-xs text-slate-800 mb-2">NIST AI RMF Alignment</h3>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { fn: "MAP", g: "GOV01", desc: "Risk identification" },
                  { fn: "MEASURE", g: "GOV02", desc: "Trustworthiness metrics" },
                  { fn: "MANAGE", g: "GOV03", desc: "Incident management" },
                  { fn: "GOVERN", g: "GOV04", desc: "Policies & oversight" },
                ].map((item) => {
                  const needs = threats.some((t) => t.id === item.g);
                  return (
                    <div key={item.fn} className="p-4 rounded-lg border border-slate-100 text-center">
                      <p className="text-xs font-bold" style={{ color: needs ? "#EA580C" : "#10B981" }}>{item.fn}</p>
                      <p className="text-sm text-slate-500 mt-0.5">{item.desc}</p>
                      <p className="text-sm font-medium mt-1" style={{ color: needs ? "#EA580C" : "#10B981" }}>
                        {needs ? "⚠ Action needed" : "✓ Review"}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Attack Paths */}
            {attackPaths.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 mb-6">
                <h3 className="font-bold text-xs text-slate-800 mb-2">⚡ Attack Paths ({attackPaths.length} chains detected)</h3>
                <p className="text-xs text-slate-500 mb-5">These show how an attacker could chain multiple threats together for maximum impact.</p>
                <div className="space-y-2">
                  {attackPaths.map((chain) => (
                    <div key={chain.id} className={`p-3 rounded-lg border ${chain.severity === "critical" ? "bg-slate-50 border-slate-200" : "bg-slate-50 border-slate-200"}`}>
                      <div className="flex items-center gap-3 mb-1.5">
                        <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${chain.severity === "critical" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                          {chain.severity.toUpperCase()}
                        </span>
                        <span className="text-xs font-semibold text-slate-800">{chain.name}</span>
                      </div>
                      <div className="flex items-center gap-1 mb-2">
                        {chain.steps.map((step, i) => (
                          <span key={step} className="flex items-center gap-1">
                            <span className="text-xs font-mono bg-white border border-slate-200 rounded px-1.5 py-0.5">{step}</span>
                            {i < chain.steps.length - 1 && <span className="text-slate-400">→</span>}
                          </span>
                        ))}
                      </div>
                      <p className="text-sm text-slate-500">{chain.description}</p>
                      {chain.realWorld && <p className="text-xs text-slate-500 mt-1 italic">📰 {chain.realWorld}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Compliance Mapping */}
            {complianceSummary.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 mb-6">
                <h3 className="font-bold text-xs text-slate-800 mb-2">📋 Compliance Framework Mapping</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {complianceSummary.map((fw) => (
                    <div key={fw.key} className="p-3 rounded-lg border border-slate-100 text-center">
                      <div className="w-full h-1.5 rounded mb-2" style={{ backgroundColor: fw.framework.color }} />
                      <p className="text-xs font-bold text-slate-800">{fw.framework.abbr}</p>
                      <p className="text-sm text-slate-500">{fw.framework.name}</p>
                      <p className="text-xl font-semibold mt-1" style={{ color: fw.framework.color }}>{fw.uniqueRequirements}</p>
                      <p className="text-sm text-slate-400">requirements affected</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Remediation Progress */}
            {Object.keys(remediationStatus).length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 mb-6">
                <h3 className="font-bold text-xs text-slate-800 mb-2">🔧 Remediation Progress</h3>
                <div className="flex gap-3 flex-wrap">
                  {[
                    { status: "mitigated", label: "Mitigated", color: "#10B981" },
                    { status: "in_progress", label: "In Progress", color: "#F59E0B" },
                    { status: "accepted", label: "Accepted", color: "#6366F1" },
                    { status: "deferred", label: "Deferred", color: "#94A3B8" },
                    { status: "open", label: "Open", color: "#DC2626" },
                  ].map(({ status, label, color }) => {
                    const count = Object.values(remediationStatus).filter((s) => s === status).length;
                    if (count === 0 && status === "open") {
                      const openCount = threats.length - Object.keys(remediationStatus).length;
                      if (openCount <= 0) return null;
                      return (
                        <div key={status} className="flex items-center gap-1.5 text-xs">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                          <strong>{openCount}</strong> <span className="text-slate-500">{label}</span>
                        </div>
                      );
                    }
                    if (count === 0) return null;
                    return (
                      <div key={status} className="flex items-center gap-1.5 text-xs">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                        <strong>{count}</strong> <span className="text-slate-500">{label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MITRE ATLAS */}
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <h3 className="font-bold text-xs text-slate-800 mb-2">MITRE ATLAS Technique Coverage</h3>
              <div className="flex flex-wrap gap-1">
                {[...new Set(threats.flatMap((t) => t.atlas || []))].filter(Boolean).sort().map((a) => (
                  <span key={a} className="text-xs font-mono bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 text-slate-600">{a}</span>
                ))}
              </div>
              <p className="text-sm text-slate-400 mt-1.5">
                {[...new Set(threats.flatMap((t) => t.atlas || []))].filter(Boolean).length} unique ATLAS techniques mapped across {threats.length} threats
              </p>
            </div>
          </div>
        )}
      </main>

      {/* ═══════════════════════════════════════════════════════
          MODALS
      ═══════════════════════════════════════════════════════ */}
      {modal === "addComp" && <AddComponentModal onAdd={addComponent} onClose={() => setModal(null)} />}
      {modal === "addConn" && architecture && <AddConnectionModal components={architecture.components} onAdd={addConnection} onClose={() => setModal(null)} />}
      {modal === "customThreat" && <CustomThreatModal onAdd={addCustomThreat} onClose={() => setModal(null)} />}
      {modal === "save" && architecture && <SaveLoadModal architecture={architecture} threats={threats} customThreats={customThreats} onLoad={handleLoadModel} onClose={() => setModal(null)} />}
      {modal === "export" && architecture && <ExportModal architecture={architecture} threats={threats} remediationStatus={remediationStatus} onShowCICD={() => setModal("cicd")} onClose={() => setModal(null)} />}
      {modal === "cicd" && architecture && <CICDModal architecture={architecture} threats={threats} onClose={() => setModal(null)} />}
    </div>
  );
}
