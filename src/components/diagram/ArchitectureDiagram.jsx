import { useMemo } from "react";
import { COMPONENT_ICONS, COMPONENT_COLORS, LAYER_MAP } from "../../data/constants";

export default function ArchitectureDiagram({ architecture, allThreats, selectedComponent, onSelectComponent }) {
  const layout = useMemo(() => {
    if (!architecture?.components) return null;
    const { components, connections, trust_boundaries } = architecture;

    // Group components by layer
    const layers = {};
    components.forEach((c) => {
      const layer = LAYER_MAP[c.type] ?? 3;
      if (!layers[layer]) layers[layer] = [];
      layers[layer].push(c);
    });

    const sortedLayers = Object.keys(layers).sort((a, b) => a - b);
    const nodeW = 140, nodeH = 66, padX = 36, padY = 48;
    const maxPerLayer = Math.max(...Object.values(layers).map((l) => l.length), 1);
    const totalW = Math.max(maxPerLayer * (nodeW + padX) + padX, 720);
    const totalH = sortedLayers.length * (nodeH + padY) + padY * 2;

    // Position nodes
    const positions = {};
    sortedLayers.forEach((layer, li) => {
      const items = layers[layer];
      const rowW = items.length * (nodeW + padX) - padX;
      const startX = (totalW - rowW) / 2;
      items.forEach((c, ci) => {
        positions[c.id] = {
          x: startX + ci * (nodeW + padX),
          y: padY + li * (nodeH + padY),
          w: nodeW,
          h: nodeH,
        };
      });
    });

    // Trust boundary rects
    const boundaries = (trust_boundaries || [])
      .map((tb) => {
        const memberPos = tb.component_ids.filter((id) => positions[id]).map((id) => positions[id]);
        if (!memberPos.length) return null;
        return {
          ...tb,
          x: Math.min(...memberPos.map((p) => p.x)) - 14,
          y: Math.min(...memberPos.map((p) => p.y)) - 28,
          w: Math.max(...memberPos.map((p) => p.x + p.w)) - Math.min(...memberPos.map((p) => p.x)) + 28,
          h: Math.max(...memberPos.map((p) => p.y + p.h)) - Math.min(...memberPos.map((p) => p.y)) + 42,
        };
      })
      .filter(Boolean);

    // Connection edges
    const edges = (connections || [])
      .map((cn) => {
        const src = positions[cn.source];
        const tgt = positions[cn.target];
        if (!src || !tgt) return null;
        return { ...cn, x1: src.x + src.w / 2, y1: src.y + src.h, x2: tgt.x + tgt.w / 2, y2: tgt.y };
      })
      .filter(Boolean);

    // Threat counts per component
    const threatCounts = {};
    components.forEach((c) => {
      const applicable = allThreats.filter((t) => t.applies.includes(c.type));
      threatCounts[c.id] = {
        total: applicable.length,
        critical: applicable.filter((t) => t.severity === "critical").length,
        high: applicable.filter((t) => t.severity === "high").length,
      };
    });

    return { positions, boundaries, edges, totalW, totalH, threatCounts };
  }, [architecture, allThreats]);

  if (!layout) return null;

  return (
    <div className="overflow-auto border border-gray-200 rounded-xl bg-white">
      <svg
        viewBox={`0 0 ${layout.totalW} ${layout.totalH}`}
        className="w-full"
        style={{ minHeight: 370, maxHeight: 560 }}
      >
        <defs>
          <marker id="arrow" viewBox="0 0 10 7" refX="10" refY="3.5" markerWidth="7" markerHeight="5" orient="auto-start-reverse">
            <polygon points="0 0,10 3.5,0 7" fill="#94A3B8" />
          </marker>
          <filter id="dropShadow">
            <feDropShadow dx="0" dy="1.5" stdDeviation="2.5" floodOpacity="0.08" />
          </filter>
        </defs>

        {/* Trust boundaries */}
        {layout.boundaries.map((tb) => (
          <g key={tb.id}>
            <rect x={tb.x} y={tb.y} width={tb.w} height={tb.h} rx="10"
              fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="7 3" opacity="0.45" />
            <text x={tb.x + 6} y={tb.y + 14} fontSize="9.5" fill="#64748B" fontWeight="600">
              {tb.name}
            </text>
          </g>
        ))}

        {/* Connection edges */}
        {layout.edges.map((edge, i) => {
          const midY = (edge.y1 + edge.y2) / 2;
          const color = edge.data_sensitivity === "high" ? "#EF4444"
            : edge.data_sensitivity === "medium" ? "#F59E0B" : "#94A3B8";
          return (
            <g key={i}>
              <path
                d={`M${edge.x1} ${edge.y1} C${edge.x1} ${midY}, ${edge.x2} ${midY}, ${edge.x2} ${edge.y2}`}
                fill="none" stroke={color} strokeWidth="1.5" markerEnd="url(#arrow)" opacity="0.55"
              />
              {edge.label && (
                <text x={(edge.x1 + edge.x2) / 2} y={midY - 4} fontSize="8" fill="#94A3B8" textAnchor="middle">
                  {edge.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Component nodes */}
        {architecture.components.map((c) => {
          const pos = layout.positions[c.id];
          if (!pos) return null;
          const color = COMPONENT_COLORS[c.type] || "#6B7280";
          const icon = COMPONENT_ICONS[c.type] || "📦";
          const tc = layout.threatCounts[c.id] || { total: 0, critical: 0, high: 0 };
          const isSelected = selectedComponent === c.id;

          return (
            <g key={c.id} onClick={() => onSelectComponent?.(c.id)} style={{ cursor: "pointer" }}>
              <rect x={pos.x} y={pos.y} width={pos.w} height={pos.h} rx="9"
                fill="white" stroke={isSelected ? color : "#E2E8F0"}
                strokeWidth={isSelected ? 2.5 : 1.5} filter="url(#dropShadow)" />
              <rect x={pos.x} y={pos.y} width="4" height={pos.h} rx="2" fill={color} />
              <text x={pos.x + 12} y={pos.y + 22} fontSize="14">{icon}</text>
              <text x={pos.x + 30} y={pos.y + 24} fontSize="10" fontWeight="600" fill="#1E293B">
                {c.name.length > 13 ? c.name.slice(0, 12) + "…" : c.name}
              </text>
              <text x={pos.x + 12} y={pos.y + 40} fontSize="8" fill="#94A3B8">
                {c.type.replace("_", " ")}
              </text>
              {tc.total > 0 && (
                <>
                  <circle cx={pos.x + pos.w - 12} cy={pos.y + 12} r="10"
                    fill={tc.critical > 0 ? "#DC2626" : tc.high > 0 ? "#EA580C" : "#CA8A04"} />
                  <text x={pos.x + pos.w - 12} y={pos.y + 16} fontSize="9" fill="white" textAnchor="middle" fontWeight="700">
                    {tc.total}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
