import { useState, useMemo } from "react";
import { SEVERITY_CONFIG, PILLAR_COLORS, COMPONENT_ICONS } from "../../data/constants";
import THREAT_RESOURCES from "../../data/resources";
import { THREAT_COMPLIANCE, COMPLIANCE_FRAMEWORKS } from "../../data/compliance";
import {
  ChevronDown, ChevronUp, CheckCircle, ExternalLink,
  AlertTriangle, BookOpen, Shield, Search, X, Clock
} from "lucide-react";

/**
 * ThreatBrowser — browse all threats for a given framework pillar
 * without needing an architecture. Used on the landing page.
 */
export default function ThreatBrowser({ threats, pillarName, onClose }) {
  const [expandedId, setExpandedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return threats;
    const q = searchQuery.toLowerCase();
    return threats.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.desc.toLowerCase().includes(q) ||
        (THREAT_RESOURCES[t.id]?.plainEnglish || "").toLowerCase().includes(q)
    );
  }, [threats, searchQuery]);

  const severityCounts = useMemo(() => {
    const counts = { critical: 0, high: 0, medium: 0, low: 0 };
    threats.forEach((t) => counts[t.severity]++);
    return counts;
  }, [threats]);

  return (
    <div className="animate-fade-in-up mt-6">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-lg shadow-slate-200/50">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-lg font-bold text-slate-800">{pillarName} Threats</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Browse all {threats.length} threats — click any to see full details, mitigations, and real-world incidents
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
            >
              <X size={18} />
            </button>
          </div>

          {/* Severity summary pills */}
          <div className="flex items-center gap-4 mb-3">
            {Object.entries(severityCounts)
              .filter(([, v]) => v > 0)
              .map(([sev, count]) => (
                <span key={sev} className="flex items-center gap-1.5 text-xs font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: SEVERITY_CONFIG[sev].color }}
                  />
                  <strong>{count}</strong>
                  <span className="text-slate-400">{SEVERITY_CONFIG[sev].label}</span>
                </span>
              ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search threats by name, ID, or keyword..."
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 outline-none transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Threat list */}
        <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
          {filtered.map((threat) => (
            <ThreatBrowserCard
              key={threat.id}
              threat={threat}
              expanded={expandedId === threat.id}
              onToggle={() => setExpandedId(expandedId === threat.id ? null : threat.id)}
            />
          ))}
          {filtered.length === 0 && (
            <div className="px-6 py-12 text-center">
              <Search size={32} className="mx-auto mb-3 text-slate-300" />
              <p className="text-sm text-slate-500">No threats match "{searchQuery}"</p>
              <button
                onClick={() => setSearchQuery("")}
                className="mt-2 text-xs text-indigo-600 hover:underline"
              >
                Clear search
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Individual threat card for the browser view
 */
function ThreatBrowserCard({ threat, expanded, onToggle }) {
  const sev = SEVERITY_CONFIG[threat.severity];
  const pillar = PILLAR_COLORS[threat.pillar] || PILLAR_COLORS.Custom;
  const resources = THREAT_RESOURCES[threat.id] || {};
  const compliance = THREAT_COMPLIANCE[threat.id] || {};

  return (
    <div>
      {/* Header row */}
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 px-6 py-4 text-left hover:bg-slate-50/80 transition-colors"
      >
        <span
          className="flex-shrink-0 w-1.5 h-8 rounded-full"
          style={{ backgroundColor: sev.color }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-mono text-xs text-slate-400">{threat.id}</span>
            <span
              className="text-xs px-1.5 py-0.5 rounded-full font-medium"
              style={{ backgroundColor: sev.bg, color: sev.color }}
            >
              {sev.label}
            </span>
            {resources.priority === "immediate" && (
              <span className="text-xs px-1.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">
                ⚡ Fix Now
              </span>
            )}
            {threat.atlas?.length > 0 && (
              <span className="text-xs px-1 py-0.5 rounded bg-slate-100 text-slate-400">
                ATLAS
              </span>
            )}
          </div>
          <p className="font-semibold text-sm text-slate-800 mt-0.5">{threat.name}</p>
          {!expanded && resources.plainEnglish && (
            <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{resources.plainEnglish}</p>
          )}
        </div>

        {/* Incident count badge */}
        {resources.realWorldIncidents?.length > 0 && (
          <span className="flex-shrink-0 text-xs px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium">
            {resources.realWorldIncidents.length} incident{resources.realWorldIncidents.length > 1 ? "s" : ""}
          </span>
        )}

        {expanded ? (
          <ChevronUp size={16} className="text-slate-400 flex-shrink-0" />
        ) : (
          <ChevronDown size={16} className="text-slate-400 flex-shrink-0" />
        )}
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="px-6 pb-5 bg-gradient-to-b from-slate-50/80 to-white animate-fade-in">
          <div className="space-y-4 ml-4">
            {/* Plain English */}
            {resources.plainEnglish && (
              <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                <p className="text-xs font-semibold text-indigo-800 mb-1 flex items-center gap-1.5">
                  <BookOpen size={12} /> In plain English
                </p>
                <p className="text-sm text-indigo-900 leading-relaxed">{resources.plainEnglish}</p>
              </div>
            )}

            {/* What could happen */}
            {resources.whatCouldHappen && (
              <div className="p-4 bg-amber-50/50 border border-amber-100 rounded-xl">
                <p className="text-xs font-semibold text-amber-800 mb-1 flex items-center gap-1.5">
                  <AlertTriangle size={12} /> What could happen
                </p>
                <p className="text-sm text-amber-900 leading-relaxed">{resources.whatCouldHappen}</p>
              </div>
            )}

            {/* Technical description */}
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Technical Description</p>
              <p className="text-sm text-slate-600 leading-relaxed">{threat.desc}</p>
            </div>

            {/* Applies to */}
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs text-slate-400">Applies to:</span>
              {threat.applies.map((a) => (
                <span key={a} className="text-xs bg-white border border-slate-200 rounded-lg px-2 py-1 font-medium">
                  {COMPONENT_ICONS[a] || "📦"} {a.replace("_", " ")}
                </span>
              ))}
            </div>

            {/* Mitigations */}
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Shield size={12} /> Mitigations
              </p>
              <div className="space-y-1.5">
                {threat.mitigations.map((m, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <CheckCircle size={13} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-slate-700">{m}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Effort & priority */}
            {(resources.implementationEffort || resources.priority) && (
              <div className="flex gap-4 flex-wrap">
                {resources.implementationEffort && (
                  <div className="flex items-center gap-1.5">
                    <Clock size={12} className="text-slate-400" />
                    <span className="text-xs text-slate-500">Effort:</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      resources.implementationEffort === "low" ? "bg-green-100 text-green-700" :
                      resources.implementationEffort === "medium" ? "bg-amber-100 text-amber-700" :
                      "bg-red-100 text-red-700"
                    }`}>
                      {resources.implementationEffort === "low" ? "🟢 Low" :
                       resources.implementationEffort === "medium" ? "🟡 Medium" : "🔴 High"}
                    </span>
                  </div>
                )}
                {resources.priority && (
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle size={12} className="text-slate-400" />
                    <span className="text-xs text-slate-500">Priority:</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      resources.priority === "immediate" ? "bg-red-100 text-red-700" :
                      resources.priority === "next_sprint" ? "bg-amber-100 text-amber-700" :
                      "bg-slate-100 text-slate-600"
                    }`}>
                      {resources.priority === "immediate" ? "🔴 Immediate" :
                       resources.priority === "next_sprint" ? "🟡 Next Sprint" : "🟢 Roadmap"}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Real-world incidents */}
            {resources.realWorldIncidents?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                  <AlertTriangle size={12} /> Real-World Incidents
                </p>
                <div className="space-y-2">
                  {resources.realWorldIncidents.map((incident, i) => (
                    <div key={i} className="p-3 bg-white border border-slate-200 rounded-xl">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-800">{incident.title}</p>
                        <span className="text-xs text-slate-400 flex-shrink-0 bg-slate-100 px-2 py-0.5 rounded-full">{incident.date}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{incident.summary}</p>
                      {incident.source && (
                        <a href={incident.source} target="_blank" rel="noopener noreferrer"
                          className="text-xs text-indigo-600 hover:text-indigo-800 underline mt-1.5 inline-flex items-center gap-1">
                          Read full report <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Compliance */}
            {Object.keys(compliance).length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Compliance</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(compliance).map(([fw, req]) => {
                    const framework = COMPLIANCE_FRAMEWORKS[fw];
                    if (!framework) return null;
                    return (
                      <div key={fw} className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: framework.color }} />
                        <span className="font-medium text-slate-700">{framework.abbr}</span>
                        <span className="text-slate-400">{req}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ATLAS + Learn More links */}
            <div className="flex flex-wrap gap-2 pt-1">
              {threat.atlas?.map((a) => (
                <a key={a} href={`https://atlas.mitre.org/techniques/${a}`} target="_blank" rel="noopener noreferrer"
                  className="text-xs font-mono bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 text-slate-600 hover:text-indigo-700 hover:border-indigo-200 transition-colors inline-flex items-center gap-1">
                  {a} <ExternalLink size={9} />
                </a>
              ))}
              {resources.learnMore?.map((link, i) => (
                <a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
                  className="text-xs bg-indigo-50 border border-indigo-100 rounded-lg px-2.5 py-1 text-indigo-700 hover:bg-indigo-100 transition-colors inline-flex items-center gap-1">
                  {link.title} <ExternalLink size={9} />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
