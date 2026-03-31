import { memo } from "react";
import { Handle, Position } from "reactflow";
import { COMPONENT_ICONS } from "../../data/constants";

/**
 * Custom node for architecture components.
 * Shows icon, name, type, sensitivity, and threat count badge.
 */
export const ComponentNode = memo(({ data, selected }) => {
  const { component, threatCount, color } = data;
  const tc = threatCount || { total: 0, critical: 0, high: 0 };
  const icon = COMPONENT_ICONS[component.type] || "📦";

  return (
    <div
      className={`relative bg-white rounded-xl shadow-md border-2 transition-all duration-200 hover:shadow-lg ${
        selected ? "ring-2 ring-offset-2 scale-105" : "hover:scale-102"
      }`}
      style={{
        borderColor: selected ? color : "#F1F5F9",
        minWidth: 180,
        ringColor: color,
      }}
    >
      {/* Handles for connections */}
      <Handle type="target" position={Position.Top}
        className="!w-3 !h-3 !bg-slate-400 !border-2 !border-white hover:!bg-slate-600 transition-colors" />
      <Handle type="source" position={Position.Bottom}
        className="!w-3 !h-3 !bg-slate-400 !border-2 !border-white hover:!bg-slate-600 transition-colors" />
      <Handle type="target" position={Position.Left}
        className="!w-3 !h-3 !bg-slate-400 !border-2 !border-white hover:!bg-slate-600 transition-colors" />
      <Handle type="source" position={Position.Right}
        className="!w-3 !h-3 !bg-slate-400 !border-2 !border-white hover:!bg-slate-600 transition-colors" />

      {/* Left accent bar with gradient */}
      <div
        className="absolute left-0 top-0 bottom-0 w-2 rounded-l-xl opacity-90"
        style={{
          background: `linear-gradient(180deg, ${color} 0%, ${color}DD 100%)`,
          boxShadow: selected ? `0 0 0 1px ${color}40` : 'none'
        }}
      />

      {/* Content */}
      <div className="pl-5 pr-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center"
               style={{ backgroundColor: `${color}15` }}>
            <span className="text-lg">{icon}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate leading-tight">
              {component.name}
            </p>
            <p className="text-xs text-slate-500 capitalize leading-tight flex items-center gap-1">
              {component.type.replace("_", " ")}
              {component.properties?.external && (
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-orange-400" title="External component"></span>
              )}
            </p>
          </div>
        </div>

        {/* Sensitivity indicator */}
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-2">
            <div className="flex gap-0.5">
              {["low", "medium", "high"].map((level) => (
                <div
                  key={level}
                  className="w-2 h-2 rounded-full transition-all duration-200"
                  style={{
                    backgroundColor:
                      (component.properties?.sensitivity === "high" && level !== "low") ||
                      (component.properties?.sensitivity === "medium" && level !== "high") ||
                      component.properties?.sensitivity === level
                        ? color
                        : "#E2E8F0",
                    opacity:
                      component.properties?.sensitivity === "low" && level !== "low"
                        ? 0.3
                        : component.properties?.sensitivity === "medium" && level === "high"
                        ? 0.3
                        : 1,
                  }}
                />
              ))}
            </div>
            <span className="text-xs text-slate-500 capitalize">
              {component.properties?.sensitivity || "medium"}
            </span>
          </div>

          {/* Threat count badge */}
          {tc.total > 0 && (
            <div
              className="px-2 py-1 rounded-full text-white text-xs font-bold shadow-sm flex items-center gap-1"
              style={{
                backgroundColor:
                  tc.critical > 0 ? "#DC2626" : tc.high > 0 ? "#EA580C" : "#CA8A04",
              }}
            >
              <span>⚠️</span>
              <span>{tc.total}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

ComponentNode.displayName = "ComponentNode";

/**
 * Node types registry for React Flow
 */
export const nodeTypes = {
  componentNode: ComponentNode,
};
