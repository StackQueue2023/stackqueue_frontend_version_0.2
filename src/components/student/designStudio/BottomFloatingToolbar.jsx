import React from 'react';
import {
  MousePointer2, Hand, Frame, Square, PenTool, Type, Component,
  Shapes, LayoutGrid, Code2, Circle, Minus, Triangle
} from 'lucide-react';

export default function BottomFloatingToolbar({
  activeTool,
  setActiveTool,
  shapeSubmenuOpen,
  setShapeSubmenuOpen,
  selectedShapeType,
  setSelectedShapeType,
  onOpenResources,
  devMode,
  setDevMode,
  onCreateComponent
}) {
  const activeGrad = 'bg-gradient-to-r from-pink-500 to-violet-600 text-white shadow-sm';
  const idleCls = 'text-[#1E293B] hover:bg-[#F8FAFC] hover:text-violet-700';

  const tools = [
    { id: 'select', icon: MousePointer2, label: 'Select (V)' },
    { id: 'hand', icon: Hand, label: 'Hand / Pan (H)' },
    { id: 'frame', icon: Frame, label: 'Frame (F)' },
    { id: 'rect', icon: Square, label: 'Rectangle (R)' },
    { id: 'pen', icon: PenTool, label: 'Pen Vector (P)' },
    { id: 'text', icon: Type, label: 'Text (T)' }
  ];

  return (
    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#E2E8F0] rounded-2xl shadow-lg">
      {tools.map((t) => {
        const Icon = t.icon;
        const isActive = activeTool === t.id;
        return (
          <button
            key={t.id}
            type="button"
            title={t.label}
            onClick={() => {
              setActiveTool(t.id);
              setShapeSubmenuOpen(false);
            }}
            className={`relative p-2 rounded-xl transition flex items-center justify-center ${
              isActive ? activeGrad : idleCls
            }`}
          >
            <Icon className="w-4 h-4" />
          </button>
        );
      })}

      {/* Shape Tools Dropdown (Ellipse, Line, Polygon) */}
      <div className="relative">
        <button
          type="button"
          title="Shape Tools (O)"
          onClick={() => {
            if (['ellipse', 'line', 'polygon'].includes(activeTool)) {
              setShapeSubmenuOpen((v) => !v);
            } else {
              setActiveTool(selectedShapeType || 'ellipse');
              setShapeSubmenuOpen(true);
            }
          }}
          className={`p-2 rounded-xl transition flex items-center gap-0.5 ${
            ['ellipse', 'line', 'polygon'].includes(activeTool) ? activeGrad : idleCls
          }`}
        >
          <Shapes className="w-4 h-4" />
        </button>

        {shapeSubmenuOpen && (
          <div className="absolute bottom-12 left-1/2 -translate-x-1/2 bg-white border border-[#E2E8F0] rounded-xl shadow-xl p-1.5 w-36 space-y-0.5 z-50">
            {[
              { id: 'ellipse', label: 'Ellipse (O)', icon: Circle },
              { id: 'line', label: 'Line', icon: Minus },
              { id: 'polygon', label: 'Polygon', icon: Triangle }
            ].map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedShapeType(s.id);
                    setActiveTool(s.id);
                    setShapeSubmenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
                    activeTool === s.id ? 'bg-violet-50 text-violet-700' : 'text-[#1E293B] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="w-px h-5 bg-[#E2E8F0] mx-0.5" />

      {/* Component Tool */}
      <button
        type="button"
        title="Create Component from Selection"
        onClick={onCreateComponent}
        className={`p-2 rounded-xl transition ${idleCls}`}
      >
        <Component className="w-4 h-4" />
      </button>

      {/* Resources Tool */}
      <button
        type="button"
        title="Resources & Assets"
        onClick={onOpenResources}
        className={`p-2 rounded-xl transition ${idleCls}`}
      >
        <LayoutGrid className="w-4 h-4" />
      </button>

      {/* Developer / Code Inspection Tool */}
      <button
        type="button"
        title="Developer Code Inspection"
        onClick={() => setDevMode((v) => !v)}
        className={`p-2 rounded-xl transition ${devMode ? activeGrad : idleCls}`}
      >
        <Code2 className="w-4 h-4" />
      </button>
    </div>
  );
}
