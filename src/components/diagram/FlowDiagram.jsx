import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import ReactFlow, {
  Controls,
  Background,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  MarkerType,
} from "reactflow";
import "reactflow/dist/style.css";

import { nodeTypes } from "./CustomNodes";
import Palette from "./Palette";
import { architectureToFlow, generateId } from "../../utils/flowAdapter";
import { COMPONENT_COLORS, COMPONENT_ICONS } from "../../data/constants";

/**
 * Full React Flow-based architecture diagram with:
 * - Drag-and-drop from palette
 * - Visual edge drawing between nodes
 * - Auto-layout from Claude API output
 * - Bidirectional sync with architecture state
 */
export default function FlowDiagram({
  architecture,
  allThreats,
  onArchitectureChange,
  selectedComponent,
  onSelectComponent,
}) {
  const reactFlowWrapper = useRef(null);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);

  // ── Compute threat counts ──
  const threatCounts = useMemo(() => {
    const counts = {};
    if (!architecture?.components) return counts;
    architecture.components.forEach((c) => {
      const applicable = allThreats.filter((t) => t.applies.includes(c.type));
      counts[c.id] = {
        total: applicable.length,
        critical: applicable.filter((t) => t.severity === "critical").length,
        high: applicable.filter((t) => t.severity === "high").length,
      };
    });
    return counts;
  }, [architecture, allThreats]);

  // ── Convert architecture to React Flow format ──
  const initialFlow = useMemo(
    () => architectureToFlow(architecture, threatCounts),
    [architecture, threatCounts]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialFlow.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialFlow.edges);

  // Sync when architecture changes externally (e.g., from Claude API)
  useEffect(() => {
    const flow = architectureToFlow(architecture, threatCounts);
    setNodes(flow.nodes);
    setEdges(flow.edges);
  }, [architecture, threatCounts, setNodes, setEdges]);

  // ── Handle new edge connections ──
  const onConnect = useCallback(
    (params) => {
      const newEdge = {
        ...params,
        type: "smoothstep",
        style: { stroke: "#94A3B8", strokeWidth: 1.5 },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#94A3B8" },
        label: "data_flow",
        labelStyle: { fontSize: 10, fill: "#94A3B8" },
        data: { label: "data_flow", data_sensitivity: "medium" },
      };
      setEdges((eds) => addEdge(newEdge, eds));

      // Sync back to architecture
      if (onArchitectureChange) {
        onArchitectureChange((prev) => ({
          ...prev,
          connections: [
            ...(prev.connections || []),
            {
              source: params.source,
              target: params.target,
              label: "data_flow",
              data_sensitivity: "medium",
            },
          ],
        }));
      }
    },
    [setEdges, onArchitectureChange]
  );

  // ── Handle drag-and-drop from palette ──
  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();

      const type = event.dataTransfer.getData("application/reactflow-type");
      if (!type || !reactFlowInstance) return;

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const name = type.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
      const id = generateId(name);

      const newComponent = {
        id,
        type: type,
        name: `New ${name}`,
        properties: { sensitivity: "medium", external: false },
      };

      const newNode = {
        id,
        type: "componentNode",
        position,
        data: {
          component: newComponent,
          threatCount: { total: 0, critical: 0, high: 0 },
          color: COMPONENT_COLORS[type] || "#6B7280",
        },
        draggable: true,
      };

      setNodes((nds) => [...nds, newNode]);

      // Sync to architecture
      if (onArchitectureChange) {
        onArchitectureChange((prev) => ({
          ...prev,
          components: [...prev.components, newComponent],
        }));
      }
    },
    [reactFlowInstance, setNodes, onArchitectureChange]
  );

  // ── Handle node deletion ──
  const onNodesDelete = useCallback(
    (deleted) => {
      const deletedIds = new Set(deleted.map((n) => n.id));
      if (onArchitectureChange) {
        onArchitectureChange((prev) => ({
          ...prev,
          components: prev.components.filter((c) => !deletedIds.has(c.id)),
          connections: prev.connections.filter(
            (c) => !deletedIds.has(c.source) && !deletedIds.has(c.target)
          ),
          trust_boundaries: prev.trust_boundaries.map((tb) => ({
            ...tb,
            component_ids: tb.component_ids.filter((id) => !deletedIds.has(id)),
          })),
        }));
      }
    },
    [onArchitectureChange]
  );

  // ── Handle edge deletion ──
  const onEdgesDelete = useCallback(
    (deleted) => {
      const deletedSet = new Set(deleted.map((e) => `${e.source}-${e.target}`));
      if (onArchitectureChange) {
        onArchitectureChange((prev) => ({
          ...prev,
          connections: prev.connections.filter(
            (c) => !deletedSet.has(`${c.source}-${c.target}`)
          ),
        }));
      }
    },
    [onArchitectureChange]
  );

  // ── Handle node click ──
  const onNodeClick = useCallback(
    (_, node) => {
      if (node.type === "componentNode") {
        onSelectComponent?.(node.id);
      }
    },
    [onSelectComponent]
  );

  // ── MiniMap node color ──
  const miniMapNodeColor = (node) => {
    if (node.type === "group") return "rgba(148, 163, 184, 0.2)";
    return node.data?.color || "#6B7280";
  };

  return (
    <div className="flex gap-4" style={{ height: 750 }}>
      {/* Palette */}
      <div className="w-64 flex-shrink-0 h-full overflow-y-auto custom-scrollbar pb-2">
        <Palette />
      </div>

      {/* Canvas */}
      <div className="flex-1 border border-gray-200 rounded-xl overflow-hidden bg-gradient-to-br from-slate-50 to-white shadow-sm" ref={reactFlowWrapper}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onInit={setReactFlowInstance}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onNodesDelete={onNodesDelete}
          onEdgesDelete={onEdgesDelete}
          onNodeClick={onNodeClick}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          defaultEdgeOptions={{
            type: "smoothstep",
            style: { strokeWidth: 2, stroke: "#64748B" },
            markerEnd: { type: MarkerType.ArrowClosed, color: "#64748B", width: 20, height: 20 },
          }}
          deleteKeyCode={["Backspace", "Delete"]}
          connectionLineStyle={{ stroke: "#64748B", strokeWidth: 2 }}
          snapToGrid
          snapGrid={[15, 15]}
          zoomOnScroll={true}
          zoomOnPinch={true}
          zoomOnDoubleClick={true}
          panOnDrag={true}
          panOnScroll={false}
          minZoom={0.3}
          maxZoom={2.5}
        >
          <Controls showInteractive={false} showZoom={true} showFitView={true} position="bottom-left" className="bg-white border border-slate-200 rounded-lg shadow-md mb-4 ml-4" />
          <Background color="#E2E8F0" gap={24} size={1.5} />
          <MiniMap
            nodeColor={miniMapNodeColor}
            position="bottom-right"
            maskColor="rgba(255,255,255,0.9)"
            style={{ border: "1px solid #E2E8F0", borderRadius: 12, background: "white" }}
            pannable
            zoomable
          />
        </ReactFlow>
      </div>
    </div>
  );
}
