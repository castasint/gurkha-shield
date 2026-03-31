import { COMPONENT_TYPES, COMPONENT_ICONS, COMPONENT_COLORS } from "../../data/constants";

/**
 * Sidebar palette — drag components onto the canvas.
 * Uses the HTML5 drag API that React Flow natively supports.
 */
export default function Palette() {
  const onDragStart = (event, nodeType) => {
    event.dataTransfer.setData("application/reactflow-type", nodeType);
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 w-52 flex-shrink-0 flex flex-col h-full max-h-[750px]">
      <div>
        <p className="text-xs font-bold text-slate-800 mb-2">Components</p>
        <p className="text-xs text-slate-400 mb-3">Drag onto the canvas</p>
      </div>

      <div className="space-y-1.5 flex-1 overflow-y-auto custom-scrollbar pr-1">
        {COMPONENT_TYPES.map((type) => (
          <div
            key={type}
            draggable
            onDragStart={(e) => onDragStart(e, type)}
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 cursor-grab hover:bg-slate-50 hover:border-gray-300 active:cursor-grabbing transition-colors"
          >
            <div
              className="w-1 h-6 rounded-full flex-shrink-0"
              style={{ backgroundColor: COMPONENT_COLORS[type] }}
            />
            <span className="text-base">{COMPONENT_ICONS[type]}</span>
            <span className="text-xs text-slate-700 capitalize">
              {type.replace("_", " ")}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-gray-100">
        <p className="text-xs text-slate-400 leading-relaxed">
          <strong>Tip:</strong> Drag a component to the canvas, then draw connections
          by dragging from one handle to another.
        </p>
      </div>
    </div>
  );
}
