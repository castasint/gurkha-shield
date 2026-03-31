import { useState, useMemo } from "react";
import { SEVERITY_CONFIG, PILLAR_COLORS, COMPONENT_ICONS, STRIDE_CONFIG } from "../../data/constants";
import THREAT_RESOURCES from "../../data/resources";
import { THREAT_COMPLIANCE, COMPLIANCE_FRAMEWORKS } from "../../data/compliance";
import { ChevronDown, ChevronUp, CheckCircle, ExternalLink, AlertTriangle, BookOpen, Shield, Clock, Tag } from "lucide-react";

// ─── Severity Bar Chart ─────────────────────────────────────────
export function SeverityBar({ threats }) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  threats.forEach((t) => counts[t.severity]++);
  const total = threats.length || 1;
  const barWidth = 280;
  let offset = 0;

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <svg width={barWidth} height="22" className="rounded overflow-hidden">
        {Object.entries(counts)
          .filter(([, v]) => v > 0)
          .map(([sev, count]) => {
            const w = (count / total) * barWidth;
            const x = offset;
            offset += w;
            return <rect key={sev} x={x} y={0} width={w} height={22} fill={SEVERITY_CONFIG[sev].color} />;
          })}
      </svg>
      <div className="flex gap-2 flex-wrap">
        {Object.entries(counts)
          .filter(([, v]) => v > 0)
          .map(([sev, count]) => (
            <span key={sev} className="flex items-center gap-1 text-xs">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: SEVERITY_CONFIG[sev].color }} />
              <strong>{count}</strong>
              <span className="text-slate-400">{SEVERITY_CONFIG[sev].label}</span>
            </span>
          ))}
      </div>
    </div>
  );
}

// ─── Pillar Badges ──────────────────────────────────────────────
export function PillarBadges({ threats }) {
  const counts = {};
  threats.forEach((t) => { counts[t.pillar] = (counts[t.pillar] || 0) + 1; });
  return (
    <div className="flex gap-2 flex-wrap">
      {Object.entries(counts).map(([pillar, count]) => {
        const colors = PILLAR_COLORS[pillar] || PILLAR_COLORS.Custom;
        return (
          <div key={pillar} className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-medium ${colors.badge}`}>
            <strong>{count}</strong> {pillar}
          </div>
        );
      })}
    </div>
  );
}

// ─── Enriched Threat Card ───────────────────────────────────────
export function ThreatCard({ threat, expanded, onToggle, remediationStatus, onStatusChange, architecture }) {
  const sev = SEVERITY_CONFIG[threat.effectiveSeverity || threat.severity];
  const baseSev = SEVERITY_CONFIG[threat.severity];
  const pillar = PILLAR_COLORS[threat.pillar] || PILLAR_COLORS.Custom;
  const resources = THREAT_RESOURCES[threat.id] || {};
  const compliance = THREAT_COMPLIANCE[threat.id] || {};
  const [activeTab, setActiveTab] = useState("overview");

  // ── Generate "Why this matters for your system" ──
  const whyThisMatters = useMemo(() => {
    if (!architecture?.components) return null;
    const matchingComps = architecture.components.filter((c) =>
      threat.applies.includes(c.type)
    );
    if (matchingComps.length === 0) return null;

    const lines = [];
    const compNames = matchingComps.map((c) => c.name);
    const typeLabels = [...new Set(matchingComps.map((c) => c.type.replace("_", " ")))];
    const hasExternal = matchingComps.some((c) => c.properties?.external);
    const connections = architecture.connections || [];

    // Line 1: What components are affected
    if (matchingComps.length === 1) {
      lines.push(`Your ${typeLabels[0]} "${compNames[0]}" is directly exposed to this threat.`);
    } else {
      lines.push(`${matchingComps.length} components in your system are exposed: ${compNames.slice(0, 3).join(", ")}${compNames.length > 3 ? ` and ${compNames.length - 3} more` : ""}.`);
    }

    // Line 2: Context-specific risk factor
    if (hasExternal) {
      lines.push(`Some affected components are marked as external, increasing attack surface since they're outside your direct control.`);
    } else if (connections.length > 0) {
      const affectedConns = connections.filter(
        (c) => matchingComps.some((mc) => mc.id === c.source || mc.id === c.target)
      );
      const highSensConns = affectedConns.filter((c) => c.data_sensitivity === "high");
      if (highSensConns.length > 0) {
        lines.push(`${highSensConns.length} high-sensitivity data flow${highSensConns.length > 1 ? "s" : ""} connect to affected components, making data exposure particularly critical.`);
      } else if (affectedConns.length > 0) {
        lines.push(`${affectedConns.length} data flow${affectedConns.length > 1 ? "s" : ""} connect to affected components — each is a potential attack vector.`);
      }
    }

    // Line 3: Severity-based urgency
    const severity = threat.effectiveSeverity || threat.severity;
    if (severity === "critical") {
      lines.push(`As a critical-severity threat, this should be addressed immediately to prevent potential system compromise.`);
    } else if (severity === "high") {
      lines.push(`This high-severity threat warrants prioritized remediation in your next security sprint.`);
    }

    return lines.length > 0 ? lines : null;
  }, [architecture, threat]);

  const statusOptions = [
    { value: "open", label: "Open", color: "#DC2626" },
    { value: "in_progress", label: "In Progress", color: "#F59E0B" },
    { value: "mitigated", label: "Mitigated", color: "#10B981" },
    { value: "accepted", label: "Risk Accepted", color: "#6366F1" },
    { value: "deferred", label: "Deferred", color: "#94A3B8" },
  ];

  const currentStatus = remediationStatus || "open";

  return (
    <div className="border border-slate-200 rounded-2xl overflow-hidden hover:border-slate-300 hover:shadow-md transition-all duration-300">
      {/* ── Header ── */}
      <button onClick={onToggle} className="w-full flex items-center gap-3 p-4 text-left bg-white hover:bg-slate-50">
        <span className="flex-shrink-0 w-1.5 h-8 rounded-full" style={{ backgroundColor: sev.color }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-mono text-xs text-slate-400">{threat.id}</span>
            <span className={`text-xs px-1.5 py-0.5 rounded-full border ${pillar.badge}`}>{threat.pillar}</span>
            <span className="text-xs px-1.5 py-0.5 rounded-full font-medium" style={{ backgroundColor: sev.bg, color: sev.color }}>{sev.label}</span>
            
            {/* STRIDE Badges */}
            <div className="flex gap-0.5 ml-1 border border-slate-200 rounded p-0.5 bg-slate-50">
              {["S", "T", "R", "I", "D", "E"].map(letter => {
                const isActive = threat.stride?.includes(letter);
                const config = STRIDE_CONFIG[letter];
                return (
                  <div key={letter} className="relative group cursor-help">
                    <span 
                      className={`text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-sm transition-colors ${
                        isActive ? "bg-white shadow-sm" : "text-slate-300"
                      }`}
                      style={{ color: isActive ? config.color : undefined }}
                    >
                      {letter}
                    </span>
                    {isActive && (
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 hidden group-hover:block w-32 bg-slate-800 text-white text-[10px] rounded p-1.5 text-center shadow-lg z-50">
                        <strong className="block mb-0.5">{config.name}</strong>
                        <span className="opacity-90 leading-tight">{config.desc}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {threat.escalated && (
              <span className="text-xs px-1.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">⬆ Escalated from {baseSev.label}</span>
            )}
            {threat.topologyScore !== undefined && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">Score: {threat.topologyScore}</span>
            )}
            {threat.atlas?.length > 0 && (
              <span className="text-xs px-1 py-0.5 rounded bg-slate-100 text-slate-500">ATLAS</span>
            )}
          </div>
          <p className="font-semibold text-sm text-slate-800 mt-0.5 truncate">{threat.name}</p>
          {/* Plain English one-liner */}
          {resources.plainEnglish && !expanded && (
            <p className="text-xs text-slate-500 mt-0.5 truncate">{resources.plainEnglish}</p>
          )}
        </div>

        {/* Remediation status */}
        <span
          className="text-xs px-2 py-1 rounded-full font-medium flex-shrink-0"
          style={{
            backgroundColor: statusOptions.find(s => s.value === currentStatus)?.color + "15",
            color: statusOptions.find(s => s.value === currentStatus)?.color,
          }}
        >
          {statusOptions.find(s => s.value === currentStatus)?.label}
        </span>

        {expanded ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
      </button>

      {/* ── Expanded content ── */}
      {expanded && (
        <div className="border-t border-slate-100 bg-slate-50">
          {/* Tab bar */}
          <div className="flex border-b border-slate-200 px-4 pt-2">
            {[
              { id: "overview", label: "Overview", icon: <BookOpen size={12} /> },
              { id: "incidents", label: `Incidents${resources.realWorldIncidents?.length ? ` (${resources.realWorldIncidents.length})` : ""}`, icon: <AlertTriangle size={12} /> },
              { id: "mitigations", label: "Fix It", icon: <Shield size={12} /> },
              { id: "compliance", label: "Compliance", icon: <Tag size={12} /> },
              { id: "learn", label: "Learn More", icon: <ExternalLink size={12} /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
                  activeTab === tab.id
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-400 hover:text-slate-600"
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          <div className="p-4">
            {/* ── Overview Tab ── */}
            {activeTab === "overview" && (
              <div className="space-y-3">
                {/* Plain English */}
                {resources.plainEnglish && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <p className="text-xs font-semibold text-slate-700 mb-1">In plain English</p>
                    <p className="text-sm text-slate-800">{resources.plainEnglish}</p>
                  </div>
                )}

                {/* What could happen */}
                {resources.whatCouldHappen && (
                  <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg">
                    <p className="text-xs font-semibold text-amber-800 mb-1">What could happen</p>
                    <p className="text-sm text-amber-900">{resources.whatCouldHappen}</p>
                  </div>
                )}

                {/* Technical description */}
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Technical Description</p>
                  <p className="text-sm text-slate-600">{threat.desc}</p>
                </div>

                {/* Why this matters — dynamic, architecture-aware */}
                {whyThisMatters && (
                  <div className="p-3 bg-rose-50/50 border border-rose-100 rounded-lg">
                    <p className="text-xs font-semibold text-rose-800 mb-1.5 flex items-center gap-1.5">
                      <AlertTriangle size={12} /> Why this matters for your system
                    </p>
                    <ul className="space-y-1">
                      {whyThisMatters.map((line, i) => (
                        <li key={i} className="text-sm text-rose-900 flex items-start gap-2">
                          <span className="text-rose-400 mt-1 flex-shrink-0">›</span>
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Metadata */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="text-xs text-slate-400">Applies to:</span>
                  {threat.applies.map((a) => (
                    <span key={a} className="text-xs bg-white border border-slate-200 rounded px-1.5 py-0.5">
                      {COMPONENT_ICONS[a] || "📦"} {a.replace("_", " ")}
                    </span>
                  ))}
                </div>

                {threat.atlas?.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    <span className="text-xs text-slate-400">MITRE ATLAS:</span>
                    {threat.atlas.map((a) => (
                      <a key={a} href={`https://atlas.mitre.org/techniques/${a}`} target="_blank" rel="noopener noreferrer"
                        className="text-xs font-mono bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 text-slate-700 hover:text-slate-800 underline">
                        {a} ↗
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Incidents Tab ── */}
            {activeTab === "incidents" && (
              <div className="space-y-3">
                {resources.realWorldIncidents?.length > 0 ? (
                  resources.realWorldIncidents.map((incident, i) => (
                    <div key={i} className="p-4 bg-white border border-slate-200 rounded-lg">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-800">{incident.title}</p>
                        <span className="text-xs text-slate-400 flex-shrink-0">{incident.date}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{incident.summary}</p>
                      {incident.source && (
                        <a href={incident.source} target="_blank" rel="noopener noreferrer"
                          className="text-xs text-slate-700 underline mt-1.5 inline-flex items-center gap-1">
                          Read full report <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-slate-400">
                    <AlertTriangle size={24} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No documented public incidents yet.</p>
                    <p className="text-xs mt-1">This doesn't mean it's safe — it may just mean incidents haven't been disclosed.</p>
                  </div>
                )}
              </div>
            )}

            {/* ── Mitigations Tab ── */}
            {activeTab === "mitigations" && (
              <div className="space-y-3">
                {/* Remediation status selector */}
                {onStatusChange && (
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Remediation Status</p>
                    <div className="flex flex-wrap gap-1.5">
                      {statusOptions.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => onStatusChange(threat.id, opt.value)}
                          className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                            currentStatus === opt.value
                              ? "text-white"
                              : "bg-white"
                          }`}
                          style={{
                            backgroundColor: currentStatus === opt.value ? opt.color : undefined,
                            borderColor: opt.color + "60",
                            color: currentStatus === opt.value ? "white" : opt.color,
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Implementation effort */}
                {resources.implementationEffort && (
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-slate-400" />
                    <span className="text-xs text-slate-500">Implementation effort:</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                      resources.implementationEffort === "low" ? "bg-green-100 text-green-700" :
                      resources.implementationEffort === "medium" ? "bg-amber-100 text-amber-700" :
                      "bg-red-100 text-red-700"
                    }`}>
                      {resources.implementationEffort === "low" ? "🟢 Low (days)" :
                       resources.implementationEffort === "medium" ? "🟡 Medium (1-2 sprints)" :
                       "🔴 High (multiple sprints)"}
                    </span>
                  </div>
                )}

                {/* Priority */}
                {resources.priority && (
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={14} className="text-slate-400" />
                    <span className="text-xs text-slate-500">When to fix:</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                      resources.priority === "immediate" ? "bg-red-100 text-red-700" :
                      resources.priority === "next_sprint" ? "bg-amber-100 text-amber-700" :
                      "bg-slate-100 text-slate-600"
                    }`}>
                      {resources.priority === "immediate" ? "🔴 Immediate" :
                       resources.priority === "next_sprint" ? "🟡 Next Sprint" :
                       "🟢 Roadmap"}
                    </span>
                  </div>
                )}

                {/* Mitigations list */}
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">Mitigations</p>
                  {threat.mitigations.map((m, i) => (
                    <div key={i} className="flex items-start gap-2 mb-1.5">
                      <CheckCircle size={13} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-slate-700">{m}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Compliance Tab ── */}
            {activeTab === "compliance" && (
              <div className="space-y-2">
                {Object.keys(compliance).length > 0 ? (
                  Object.entries(compliance).map(([fw, requirement]) => {
                    const framework = COMPLIANCE_FRAMEWORKS[fw];
                    if (!framework) return null;
                    return (
                      <div key={fw} className="flex items-start gap-3 p-4 bg-white border border-slate-200 rounded-lg">
                        <div className="w-12 h-6 rounded flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style={{ backgroundColor: framework.color }}>
                          {framework.abbr}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-slate-800">{framework.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{requirement}</p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-slate-400 text-center py-4">No specific compliance mappings for this threat.</p>
                )}
              </div>
            )}

            {/* ── Learn More Tab ── */}
            {activeTab === "learn" && (
              <div className="space-y-2">
                {resources.learnMore?.length > 0 ? (
                  resources.learnMore.map((link, i) => (
                    <a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-3 p-4 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-gray-300 transition-colors group">
                      <ExternalLink size={16} className="text-slate-400 group-hover:text-slate-700 flex-shrink-0" />
                      <span className="text-sm text-slate-700 group-hover:text-slate-800">{link.title}</span>
                    </a>
                  ))
                ) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-slate-400">No specific resources linked yet.</p>
                    <a href={`https://www.google.com/search?q=${encodeURIComponent(threat.id + " " + threat.name + " OWASP")}`}
                      target="_blank" rel="noopener noreferrer"
                      className="text-xs text-slate-700 underline mt-2 inline-flex items-center gap-1">
                      Search the web for this threat <ExternalLink size={10} />
                    </a>
                  </div>
                )}

                {/* Always show ATLAS links */}
                {threat.atlas?.length > 0 && (
                  <div className="pt-2 border-t border-slate-200">
                    <p className="text-xs font-semibold text-slate-500 mb-2">MITRE ATLAS Techniques</p>
                    {threat.atlas.map((a) => (
                      <a key={a} href={`https://atlas.mitre.org/techniques/${a}`} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg mb-1.5 hover:bg-slate-100 transition-colors">
                        <span className="text-xs font-mono text-slate-600">{a}</span>
                        <ExternalLink size={10} className="text-slate-400" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
