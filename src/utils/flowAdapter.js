/**
 * Converts between our architecture schema and React Flow nodes/edges format.
 * Handles layout, trust boundary grouping, and bidirectional sync.
 */

import { COMPONENT_COLORS, LAYER_MAP } from "../data/constants";

/**
 * Convert architecture → React Flow nodes + edges
 */
export function architectureToFlow(architecture, threatCounts = {}) {
  if (!architecture?.components) return { nodes: [], edges: [] };

  const { components, connections, trust_boundaries } = architecture;

  // ── Compute layered positions ──
  const layers = {};
  components.forEach((c) => {
    const layer = LAYER_MAP[c.type] ?? 3;
    if (!layers[layer]) layers[layer] = [];
    layers[layer].push(c);
  });

  const sortedLayers = Object.keys(layers).sort((a, b) => a - b);
  const nodeW = 180, nodeH = 80, padX = 50, padY = 100;
  const maxPerLayer = Math.max(...Object.values(layers).map((l) => l.length), 1);
  const totalW = maxPerLayer * (nodeW + padX);

  const positions = {};
  sortedLayers.forEach((layer, li) => {
    const items = layers[layer];
    const rowW = items.length * (nodeW + padX) - padX;
    const startX = (totalW - rowW) / 2;
    items.forEach((c, ci) => {
      positions[c.id] = {
        x: startX + ci * (nodeW + padX),
        y: 60 + li * (nodeH + padY),
      };
    });
  });

  // ── Trust boundary group nodes ──
  const groupNodes = (trust_boundaries || []).map((tb, i) => {
    const memberPositions = tb.component_ids
      .filter((id) => positions[id])
      .map((id) => positions[id]);

    if (!memberPositions.length) return null;

    const minX = Math.min(...memberPositions.map((p) => p.x)) - 30;
    const minY = Math.min(...memberPositions.map((p) => p.y)) - 40;
    const maxX = Math.max(...memberPositions.map((p) => p.x)) + nodeW + 30;
    const maxY = Math.max(...memberPositions.map((p) => p.y)) + nodeH + 30;

    return {
      id: `group-${tb.id}`,
      type: "group",
      position: { x: minX, y: minY },
      style: {
        width: maxX - minX,
        height: maxY - minY,
        backgroundColor: "rgba(148, 163, 184, 0.06)",
        border: "1.5px dashed rgba(148, 163, 184, 0.4)",
        borderRadius: "12px",
      },
      data: { label: tb.name },
    };
  }).filter(Boolean);

  // ── Component nodes ──
  const componentNodes = components.map((c) => {
    const pos = positions[c.id] || { x: 0, y: 0 };
    const tc = threatCounts[c.id] || { total: 0, critical: 0, high: 0 };

    // Find parent group
    let parentId = undefined;
    (trust_boundaries || []).forEach((tb) => {
      if (tb.component_ids.includes(c.id)) {
        parentId = `group-${tb.id}`;
      }
    });

    // If in a group, position relative to group
    let relativePos = { ...pos };
    if (parentId) {
      const group = groupNodes.find((g) => g.id === parentId);
      if (group) {
        relativePos = {
          x: pos.x - group.position.x,
          y: pos.y - group.position.y,
        };
      }
    }

    return {
      id: c.id,
      type: "componentNode",
      position: relativePos,
      parentNode: parentId,
      extent: parentId ? "parent" : undefined,
      data: {
        component: c,
        threatCount: tc,
        color: COMPONENT_COLORS[c.type] || "#6B7280",
      },
      draggable: true,
    };
  });

  // ── Edges ──
  const edges = (connections || []).map((conn, i) => ({
    id: `edge-${i}`,
    source: conn.source,
    target: conn.target,
    label: conn.label,
    type: "smoothstep",
    animated: conn.data_sensitivity === "high",
    style: {
      stroke:
        conn.data_sensitivity === "high" ? "#EF4444" :
        conn.data_sensitivity === "medium" ? "#F59E0B" : "#94A3B8",
      strokeWidth: conn.data_sensitivity === "high" ? 2.5 : 1.5,
    },
    labelStyle: { fontSize: 10, fill: "#94A3B8" },
    markerEnd: { type: "arrowclosed", color: "#94A3B8" },
    data: { ...conn },
  }));

  return {
    nodes: [...groupNodes, ...componentNodes],
    edges,
  };
}

/**
 * Convert React Flow nodes/edges → architecture format
 * (for syncing edits back to the architecture state)
 */
export function flowToArchitecture(nodes, edges, existingArch) {
  const componentNodes = nodes.filter((n) => n.type === "componentNode");
  const groupNodes = nodes.filter((n) => n.type === "group");

  const components = componentNodes.map((n) => n.data.component);

  const connections = edges.map((e) => ({
    source: e.source,
    target: e.target,
    label: e.data?.label || e.label || "data_flow",
    data_sensitivity: e.data?.data_sensitivity || "medium",
  }));

  const trust_boundaries = groupNodes.map((g) => ({
    id: g.id.replace("group-", ""),
    name: g.data?.label || "Boundary",
    component_ids: componentNodes
      .filter((n) => n.parentNode === g.id)
      .map((n) => n.id),
  }));

  return {
    ...existingArch,
    components,
    connections,
    trust_boundaries,
  };
}

/**
 * Generate a unique ID for new components
 */
export function generateId(name) {
  return name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now().toString(36);
}
