import { useState, useEffect } from "react";
import { X, Plus, Link2, Shield, Save, Share2, FolderOpen, Trash2, FileText, Download, Database, GitBranch, ArrowRight, Copy } from "lucide-react";
import { COMPONENT_TYPES, COMPONENT_ICONS, SEVERITY_CONFIG } from "../../data/constants";
import { listModels, loadModel, saveModel, deleteModel, getDisplayName } from "../../utils/storage";
import { downloadJSON, downloadMarkdown, downloadPDF, downloadCICD, generateCICD, copyToClipboard } from "../../utils/exporters";

// ─── Wrapper ────────────────────────────────────────────────────
function Modal({ children, onClose, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}
      style={{ background: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', animation: 'fadeIn 0.15s ease-out' }}>
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? "max-w-2xl" : "max-w-md"} p-6 max-h-[90vh] overflow-y-auto border border-slate-200/50`}
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'scaleIn 0.25s cubic-bezier(0.22, 1, 0.36, 1)' }}>
        {children}
      </div>
    </div>
  );
}

// ─── Add Component ──────────────────────────────────────────────
export function AddComponentModal({ onAdd, onClose }) {
  const [name, setName] = useState("");
  const [type, setType] = useState("agent");
  const [sensitivity, setSensitivity] = useState("medium");
  const [external, setExternal] = useState(false);

  const handleAdd = () => {
    if (!name.trim()) return;
    onAdd({
      id: name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now().toString(36),
      type,
      name: name.trim(),
      properties: { sensitivity, external },
    });
    onClose();
  };

  return (
    <Modal onClose={onClose}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-slate-800">Add Component</h3>
        <button onClick={onClose}><X size={16} className="text-slate-400" /></button>
      </div>
      <div className="space-y-3">
        <div>
          <label className="text-xs font-medium text-slate-500">Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)}
            className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-400"
            placeholder="e.g. Research Agent" />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-500">Type</label>
          <select value={type} onChange={(e) => setType(e.target.value)}
            className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm">
            {COMPONENT_TYPES.map((t) => (
              <option key={t} value={t}>{COMPONENT_ICONS[t]} {t.replace("_", " ")}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-xs font-medium text-slate-500">Sensitivity</label>
            <select value={sensitivity} onChange={(e) => setSensitivity(e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div className="flex-1 flex items-end pb-0.5">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={external} onChange={(e) => setExternal(e.target.checked)} className="rounded" />
              External
            </label>
          </div>
        </div>
      </div>
      <button onClick={handleAdd} disabled={!name.trim()}
        className="mt-4 w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 shadow-sm shadow-indigo-500/20 transition-all">
        <Plus size={14} className="inline mr-1" />Add Component
      </button>
    </Modal>
  );
}

// ─── Add Connection ─────────────────────────────────────────────
export function AddConnectionModal({ components, onAdd, onClose }) {
  const [source, setSource] = useState("");
  const [target, setTarget] = useState("");
  const [label, setLabel] = useState("");
  const [sensitivity, setSensitivity] = useState("medium");

  const handleAdd = () => {
    if (!source || !target || source === target) return;
    onAdd({ source, target, label: label || "data_flow", data_sensitivity: sensitivity });
    onClose();
  };

  return (
    <Modal onClose={onClose}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-slate-800">Add Connection</h3>
        <button onClick={onClose}><X size={16} className="text-slate-400" /></button>
      </div>
      <div className="space-y-3">
        <div>
          <label className="text-xs font-medium text-slate-500">Source</label>
          <select value={source} onChange={(e) => setSource(e.target.value)}
            className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm">
            <option value="">Select...</option>
            {components.map((c) => <option key={c.id} value={c.id}>{COMPONENT_ICONS[c.type]} {c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-500">Target</label>
          <select value={target} onChange={(e) => setTarget(e.target.value)}
            className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm">
            <option value="">Select...</option>
            {components.map((c) => <option key={c.id} value={c.id}>{COMPONENT_ICONS[c.type]} {c.name}</option>)}
          </select>
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-xs font-medium text-slate-500">Label</label>
            <input value={label} onChange={(e) => setLabel(e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="e.g. tool_call" />
          </div>
          <div className="flex-1">
            <label className="text-xs font-medium text-slate-500">Sensitivity</label>
            <select value={sensitivity} onChange={(e) => setSensitivity(e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>
      </div>
      <button onClick={handleAdd} disabled={!source || !target || source === target}
        className="mt-4 w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 shadow-sm shadow-indigo-500/20 transition-all">
        <Link2 size={14} className="inline mr-1" />Add Connection
      </button>
    </Modal>
  );
}

// ─── Custom Threat ──────────────────────────────────────────────
export function CustomThreatModal({ onAdd, onClose }) {
  const [form, setForm] = useState({
    id: "CUSTOM-" + (Date.now() % 10000),
    name: "", severity: "high", applies: [], desc: "", mitigations: [""], atlas: [],
  });
  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleAdd = () => {
    if (!form.name || !form.desc || !form.applies.length) return;
    onAdd({ ...form, pillar: "Custom", mitigations: form.mitigations.filter(Boolean) });
    onClose();
  };

  return (
    <Modal onClose={onClose} wide>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-slate-800">Add Custom Threat</h3>
        <button onClick={onClose}><X size={16} className="text-slate-400" /></button>
      </div>
      <div className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-xs font-medium text-slate-500">Threat ID</label>
            <input value={form.id} onChange={(e) => update("id", e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
          <div className="flex-1">
            <label className="text-xs font-medium text-slate-500">Severity</label>
            <select value={form.severity} onChange={(e) => update("severity", e.target.value)}
              className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm">
              {Object.keys(SEVERITY_CONFIG).map((s) => (
                <option key={s} value={s}>{SEVERITY_CONFIG[s].label}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-500">Name</label>
          <input value={form.name} onChange={(e) => update("name", e.target.value)}
            className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="e.g. Custom Auth Bypass" />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-500">Description</label>
          <textarea value={form.desc} onChange={(e) => update("desc", e.target.value)} rows={2}
            className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm resize-none" placeholder="Describe the threat..." />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-500">Applies to (component types)</label>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {COMPONENT_TYPES.map((t) => (
              <button key={t}
                onClick={() => update("applies", form.applies.includes(t) ? form.applies.filter((x) => x !== t) : [...form.applies, t])}
                className={`text-xs px-2 py-1 rounded border ${form.applies.includes(t) ? "bg-gray-200 border-gray-400 text-gray-800" : "bg-gray-50 border-slate-200 text-gray-600"}`}>
                {COMPONENT_ICONS[t]} {t.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-500">Mitigations</label>
          {form.mitigations.map((m, i) => (
            <div key={i} className="flex gap-2 mt-1">
              <input value={m}
                onChange={(e) => { const ms = [...form.mitigations]; ms[i] = e.target.value; update("mitigations", ms); }}
                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder={`Mitigation ${i + 1}`} />
              {form.mitigations.length > 1 && (
                <button onClick={() => update("mitigations", form.mitigations.filter((_, j) => j !== i))} className="text-slate-400 hover:text-red-500">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
          <button onClick={() => update("mitigations", [...form.mitigations, ""])} className="mt-1 text-xs text-gray-600 hover:text-gray-800">
            <Plus size={12} className="inline" /> Add mitigation
          </button>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-500">MITRE ATLAS IDs (comma-separated)</label>
          <input value={form.atlas.join(",")}
            onChange={(e) => update("atlas", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
            className="w-full mt-1 px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="e.g. AML.T0051,AML.T0043" />
        </div>
      </div>
      <button onClick={handleAdd} disabled={!form.name || !form.desc || !form.applies.length}
        className="mt-4 w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 shadow-sm shadow-indigo-500/20 transition-all">
        <Shield size={14} className="inline mr-1" />Add Custom Threat
      </button>
    </Modal>
  );
}

// ─── Save / Load ────────────────────────────────────────────────
export function SaveLoadModal({ architecture, threats, customThreats, onLoad, onClose }) {
  const [tab, setTab] = useState("save");
  const [modelName, setModelName] = useState(architecture?.system_name || "");
  const [savedKeys, setSavedKeys] = useState([]);
  const [msg, setMsg] = useState("");

  useEffect(() => { setSavedKeys(listModels()); }, []);

  const doSave = () => {
    if (!modelName.trim()) return;
    const ok = saveModel(modelName, { architecture, threats, customThreats });
    setMsg(ok ? "✓ Saved!" : "Error saving");
    setSavedKeys(listModels());
  };

  const doLoad = (key) => {
    const data = loadModel(key);
    if (data) { onLoad(data); onClose(); }
    else setMsg("Error loading");
  };

  const doDelete = (key) => {
    deleteModel(key);
    setSavedKeys(listModels());
  };

  return (
    <Modal onClose={onClose}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-slate-800">Save / Load Models</h3>
        <button onClick={onClose}><X size={16} className="text-slate-400" /></button>
      </div>
      <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5 mb-4">
        <button onClick={() => setTab("save")} className={`flex-1 py-1.5 text-xs font-medium rounded-md ${tab === "save" ? "bg-white shadow" : "text-slate-500"}`}>
          <Save size={12} className="inline mr-1" />Save
        </button>
        <button onClick={() => setTab("load")} className={`flex-1 py-1.5 text-xs font-medium rounded-md ${tab === "load" ? "bg-white shadow" : "text-slate-500"}`}>
          <FolderOpen size={12} className="inline mr-1" />Load
        </button>
      </div>

      {tab === "save" && (
        <div className="space-y-3">
          <input value={modelName} onChange={(e) => setModelName(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="Model name" />
          <button onClick={doSave} disabled={!modelName.trim()}
            className="w-full py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 shadow-sm shadow-indigo-500/20 transition-all">
            <Save size={14} className="inline mr-1" />Save Model
          </button>
          {msg && <p className="text-xs text-center text-emerald-600">{msg}</p>}
        </div>
      )}

      {tab === "load" && (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {savedKeys.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No saved models</p>}
          {savedKeys.map((key) => (
            <div key={key} className="flex items-center gap-2 p-2 border border-slate-200 rounded-lg hover:bg-slate-50">
              <FileText size={13} className="text-slate-400" />
              <span className="flex-1 text-sm truncate">{getDisplayName(key)}</span>
              <button onClick={() => doLoad(key)} className="text-xs text-gray-600 hover:text-gray-800 font-medium">Load</button>
              <button onClick={() => doDelete(key)} className="text-slate-400 hover:text-red-500"><Trash2 size={13} /></button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

// ─── Export ──────────────────────────────────────────────────────
export function ExportModal({ architecture, threats, remediationStatus, onShowCICD, onClose }) {
  const [downloaded, setDownloaded] = useState(null);

  const handleDownload = (type) => {
    try {
      if (type === "json") downloadJSON(architecture, threats);
      else if (type === "md") downloadMarkdown(architecture, threats);
      else if (type === "pdf") downloadPDF(architecture, threats, remediationStatus || {});
      setDownloaded(type);
      setTimeout(() => setDownloaded(null), 2000);
    } catch (err) {
      console.error("Export error:", err);
      alert("Export failed: " + err.message);
    }
  };

  return (
    <Modal onClose={onClose}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-slate-800"><Download size={16} className="inline mr-2" />Export Threat Model</h3>
        <button onClick={onClose}><X size={16} className="text-slate-400" /></button>
      </div>
      <div className="space-y-2.5">
        <button onClick={() => handleDownload("pdf")}
          className="w-full flex items-center gap-3 p-3 border border-slate-200 rounded-xl hover:bg-slate-50 text-left">
          <FileText size={18} className="text-red-500" />
          <div className="flex-1">
            <p className="text-sm font-medium">PDF Report</p>
            <p className="text-xs text-slate-400">Professional formatted report with cover page, tables, and compliance mapping</p>
          </div>
          <span className="text-xs text-slate-400">{downloaded === "pdf" ? "✓ Downloaded" : ".pdf"}</span>
        </button>
        <button onClick={() => handleDownload("json")}
          className="w-full flex items-center gap-3 p-3 border border-slate-200 rounded-xl hover:bg-slate-50 text-left">
          <Database size={18} className="text-slate-500" />
          <div className="flex-1">
            <p className="text-sm font-medium">JSON Schema</p>
            <p className="text-xs text-slate-400">Machine-readable — for CI/CD pipelines, APIs, and tooling</p>
          </div>
          <span className="text-xs text-slate-400">{downloaded === "json" ? "✓ Downloaded" : ".json"}</span>
        </button>
        <button onClick={() => handleDownload("md")}
          className="w-full flex items-center gap-3 p-3 border border-slate-200 rounded-xl hover:bg-slate-50 text-left">
          <FileText size={18} className="text-emerald-500" />
          <div className="flex-1">
            <p className="text-sm font-medium">Markdown Report</p>
            <p className="text-xs text-slate-400">Full report with executive summary — for docs, wiki, GitHub README</p>
          </div>
          <span className="text-xs text-slate-400">{downloaded === "md" ? "✓ Downloaded" : ".md"}</span>
        </button>
        <button onClick={() => { onClose(); onShowCICD(); }}
          className="w-full flex items-center gap-3 p-3 border border-slate-200 rounded-xl hover:bg-slate-50 text-left">
          <GitBranch size={18} className="text-violet-500" />
          <div className="flex-1">
            <p className="text-sm font-medium">GitHub Actions CI/CD</p>
            <p className="text-xs text-slate-400">Security gate workflow — download or copy to clipboard</p>
          </div>
          <ArrowRight size={14} className="text-slate-400" />
        </button>
      </div>
    </Modal>
  );
}

// ─── CI/CD Config ───────────────────────────────────────────────
export function CICDModal({ architecture, threats, onClose }) {
  const yaml = generateCICD(architecture, threats);
  const [copied, setCopied] = useState(false);

  return (
    <Modal onClose={onClose} wide>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-slate-800"><GitBranch size={16} className="inline mr-2" />CI/CD Security Gate</h3>
        <button onClick={onClose}><X size={16} className="text-slate-400" /></button>
      </div>
      <p className="text-xs text-slate-500 mb-3">
        GitHub Actions workflow — blocks PRs with critical threats, warns on high.
      </p>
      <div className="bg-gray-900 rounded-xl p-4 overflow-x-auto">
        <pre className="text-xs text-green-400 font-mono whitespace-pre leading-relaxed">{yaml}</pre>
      </div>
      <div className="flex gap-2 mt-3">
        <button onClick={() => downloadCICD(architecture, threats)}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 shadow-sm shadow-indigo-500/20 transition-all">
          <Download size={14} />Download .yml
        </button>
        <button onClick={async () => { await copyToClipboard(yaml); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
          className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 text-sm rounded-lg hover:bg-slate-50">
          <Copy size={14} />{copied ? "Copied!" : "Copy"}
        </button>
      </div>
    </Modal>
  );
}
