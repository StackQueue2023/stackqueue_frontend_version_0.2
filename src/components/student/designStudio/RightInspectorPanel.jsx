import React from 'react';
import {
  Copy, Trash2, AlignLeft, AlignCenter, AlignRight, Play, Download,
  History, CheckCircle2, Code2, Sparkles, ArrowRight
} from 'lucide-react';

const DEFAULT_FONT_FAMILIES = [
  'Inter, system-ui, sans-serif',
  'Plus Jakarta Sans, sans-serif',
  'Roboto, sans-serif',
  'Playfair Display, serif',
  'JetBrains Mono, monospace'
];

export default function RightInspectorPanel({
  editorMode,
  setEditorMode,
  devMode,
  primarySelected,
  selectedIds,
  activePage,
  studioDoc,
  versions,
  submissionFeedback,
  onUpdateSelectedProp,
  onDuplicateSelected,
  onDeleteSelected,
  onUpdatePageBackground,
  onExport,
  onRestoreVersion,
  onSaveSnapshot,
  onOpenPreview
}) {
  const pages = studioDoc.pages || [];

  const generateCssSnippet = (el) => {
    if (!el) return '';
    return [
      `width: ${el.w}px;`,
      `height: ${el.h}px;`,
      `background: ${el.bg || 'transparent'};`,
      el.borderWidth ? `border: ${el.borderWidth}px solid ${el.borderColor || '#E2E8F0'};` : null,
      el.borderRadius ? `border-radius: ${el.borderRadius}px;` : null,
      el.opacity !== undefined && el.opacity !== 1 ? `opacity: ${el.opacity};` : null,
      el.fontSize ? `font-size: ${el.fontSize}px;` : null,
      el.fontWeight ? `font-weight: ${el.fontWeight};` : null,
      el.padding ? `padding: ${el.padding}px;` : null
    ].filter(Boolean).join('\n');
  };

  return (
    <aside className="w-72 shrink-0 bg-white border-l border-[#E2E8F0] flex flex-col min-h-0">
      {/* Design / Prototype Mode Switcher */}
      <div className="px-3 py-2 border-b border-[#E2E8F0] flex items-center justify-between">
        <div className="flex items-center gap-1 bg-[#F8FAFC] p-0.5 rounded-lg border border-[#E2E8F0]">
          {['design', 'prototype'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setEditorMode(m)}
              className={`px-3 py-1 rounded-md text-xs font-semibold capitalize transition ${
                editorMode === m
                  ? 'bg-white text-[#1E293B] shadow-sm border border-[#E2E8F0]'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onOpenPreview}
          className="p-1.5 rounded-lg bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] text-[#1E293B] hover:text-violet-700"
          title="Interactive Preview"
        >
          <Play className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* DEV / CODE INSPECTION PANEL */}
        {devMode && primarySelected && (
          <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-violet-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-violet-700 flex items-center gap-1">
                <Code2 className="w-3.5 h-3.5" /> CSS Inspector
              </span>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(generateCssSnippet(primarySelected))}
                className="text-[10px] font-semibold text-blue-600 hover:underline"
              >
                Copy CSS
              </button>
            </div>
            <pre className="text-[11px] font-mono text-[#1E293B] bg-white border border-[#E2E8F0] rounded-lg p-2 overflow-x-auto">
              {generateCssSnippet(primarySelected)}
            </pre>
          </div>
        )}

        {/* PROTOTYPE MODE */}
        {editorMode === 'prototype' ? (
          <div className="space-y-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">
              Prototype Interactions
            </div>
            {primarySelected ? (
              <div className="space-y-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3">
                <div className="text-xs font-semibold text-[#1E293B]">
                  Selected: <span className="text-violet-700">{primarySelected.name}</span>
                </div>
                <label className="block space-y-1 text-xs">
                  <span className="text-[#64748B] font-medium">Trigger</span>
                  <select
                    value={primarySelected.prototype?.trigger || 'onClick'}
                    onChange={(e) =>
                      onUpdateSelectedProp({
                        prototype: { ...(primarySelected.prototype || {}), trigger: e.target.value }
                      })
                    }
                    className="w-full bg-white border border-[#E2E8F0] rounded-lg px-2 py-1.5 text-xs text-[#1E293B]"
                  >
                    <option value="onClick">On Click / Tap</option>
                    <option value="onHover">While Hovering</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#64748B] font-medium">Navigate To Screen / Page</span>
                  <select
                    value={primarySelected.prototype?.targetPageId || ''}
                    onChange={(e) =>
                      onUpdateSelectedProp({
                        prototype: { ...(primarySelected.prototype || {}), targetPageId: e.target.value }
                      })
                    }
                    className="w-full bg-white border border-[#E2E8F0] rounded-lg px-2 py-1.5 text-xs text-[#1E293B]"
                  >
                    <option value="">None (No navigation)</option>
                    {pages.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#64748B] font-medium">Transition Animation</span>
                  <select
                    value={primarySelected.prototype?.transition || 'dissolve'}
                    onChange={(e) =>
                      onUpdateSelectedProp({
                        prototype: { ...(primarySelected.prototype || {}), transition: e.target.value }
                      })
                    }
                    className="w-full bg-white border border-[#E2E8F0] rounded-lg px-2 py-1.5 text-xs text-[#1E293B]"
                  >
                    <option value="instant">Instant</option>
                    <option value="dissolve">Dissolve</option>
                    <option value="slide-left">Slide Left</option>
                    <option value="slide-up">Slide Up</option>
                  </select>
                </label>

                <button
                  type="button"
                  onClick={onOpenPreview}
                  className="w-full py-2 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" /> Test Prototype Flow
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#64748B] space-y-2">
                <p>Select any Button, Card, Navbar, or Frame on the canvas to wire clickable screen transitions.</p>
                <div className="pt-2 border-t border-[#E2E8F0] space-y-1">
                  <div className="text-[11px] font-bold text-[#1E293B]">Active Flows on This Page</div>
                  {(activePage?.elements || []).filter((e) => e.prototype?.targetPageId).length === 0 ? (
                    <p className="text-[11px] text-[#64748B]">No prototype links wired yet.</p>
                  ) : (
                    (activePage?.elements || [])
                      .filter((e) => e.prototype?.targetPageId)
                      .map((e) => {
                        const dest = pages.find((p) => p.id === e.prototype.targetPageId);
                        return (
                          <div key={e.id} className="flex items-center gap-1 text-[11px] text-violet-700 font-medium">
                            <span className="truncate">{e.name}</span>
                            <ArrowRight className="w-3 h-3 shrink-0" />
                            <span className="truncate">{dest?.name || 'Page'}</span>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>
            )}
          </div>
        ) : primarySelected ? (
          /* DESIGN MODE: SELECTED ELEMENT INSPECTOR */
          <>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-violet-600">{primarySelected.type}</div>
                <div className="text-xs font-bold text-[#1E293B] truncate max-w-[155px]">{primarySelected.name}</div>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={onDuplicateSelected} title="Duplicate (Ctrl+D)" className="p-1.5 rounded-lg bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] text-[#1E293B]">
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={onDeleteSelected} title="Delete (Del)" className="p-1.5 rounded-lg bg-[#F8FAFC] hover:bg-rose-50 border border-[#E2E8F0] text-rose-600">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Position & Transform */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">Position & Layout</div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { key: 'x', label: 'X' },
                  { key: 'y', label: 'Y' },
                  { key: 'w', label: 'W' },
                  { key: 'h', label: 'H' },
                  { key: 'rotation', label: '∠°' }
                ].map((f) => (
                  <label key={f.key} className="flex items-center justify-between bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1 text-xs">
                    <span className="text-[#64748B] font-medium">{f.label}</span>
                    <input
                      type="number"
                      value={primarySelected[f.key] ?? 0}
                      onChange={(e) => onUpdateSelectedProp({ [f.key]: Number(e.target.value) })}
                      className="w-16 bg-transparent text-right text-[#1E293B] font-mono outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Fill, Stroke & Effects */}
            <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">Fill, Stroke & Effects</div>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <label className="flex items-center justify-between bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1">
                  <span className="text-[#64748B]">Fill</span>
                  <input
                    type="color"
                    value={primarySelected.bg === 'transparent' ? '#ffffff' : primarySelected.bg}
                    onChange={(e) => onUpdateSelectedProp({ bg: e.target.value })}
                    className="w-6 h-5 bg-transparent cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1">
                  <span className="text-[#64748B]">Stroke</span>
                  <input
                    type="color"
                    value={primarySelected.borderColor || '#cbd5e1'}
                    onChange={(e) => onUpdateSelectedProp({ borderColor: e.target.value })}
                    className="w-6 h-5 bg-transparent cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1">
                  <span className="text-[#64748B]">Border</span>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    value={primarySelected.borderWidth ?? 0}
                    onChange={(e) => onUpdateSelectedProp({ borderWidth: Number(e.target.value) })}
                    className="w-12 bg-transparent text-right text-[#1E293B] outline-none"
                  />
                </label>
                <label className="flex items-center justify-between bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1">
                  <span className="text-[#64748B]">Radius</span>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={primarySelected.borderRadius ?? 0}
                    onChange={(e) => onUpdateSelectedProp({ borderRadius: Number(e.target.value) })}
                    className="w-12 bg-transparent text-right text-[#1E293B] outline-none"
                  />
                </label>
              </div>
              <label className="flex items-center justify-between text-xs text-[#1E293B]">
                <span className="text-[#64748B]">Opacity ({Math.round((primarySelected.opacity ?? 1) * 100)}%)</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={primarySelected.opacity ?? 1}
                  onChange={(e) => onUpdateSelectedProp({ opacity: Number(e.target.value) })}
                  className="w-28 accent-violet-600"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-[#1E293B]">
                <span className="text-[#64748B]">Shadow</span>
                <select
                  value={primarySelected.shadow || 'none'}
                  onChange={(e) => onUpdateSelectedProp({ shadow: e.target.value })}
                  className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1 text-xs text-[#1E293B]"
                >
                  <option value="none">None</option>
                  <option value="sm">Subtle</option>
                  <option value="md">Medium</option>
                  <option value="lg">Elevated</option>
                </select>
              </label>
            </div>

            {/* Typography */}
            <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">Typography</div>
              <textarea
                rows={2}
                value={primarySelected.text || ''}
                onChange={(e) => onUpdateSelectedProp({ text: e.target.value })}
                placeholder="Element text..."
                className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1.5 text-xs text-[#1E293B] outline-none focus:border-blue-500 resize-none"
              />
              <select
                value={primarySelected.fontFamily || DEFAULT_FONT_FAMILIES[0]}
                onChange={(e) => onUpdateSelectedProp({ fontFamily: e.target.value })}
                className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1 text-xs text-[#1E293B]"
              >
                {DEFAULT_FONT_FAMILIES.map((ff) => (
                  <option key={ff} value={ff}>{ff.split(',')[0]}</option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-1.5 text-xs">
                <input
                  type="number"
                  min={10}
                  max={96}
                  value={primarySelected.fontSize || 14}
                  onChange={(e) => onUpdateSelectedProp({ fontSize: Number(e.target.value) })}
                  className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1 text-[#1E293B]"
                  title="Font Size"
                />
                <select
                  value={primarySelected.fontWeight || '500'}
                  onChange={(e) => onUpdateSelectedProp({ fontWeight: e.target.value })}
                  className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-1 py-1 text-[#1E293B]"
                >
                  <option value="400">Regular</option>
                  <option value="500">Medium</option>
                  <option value="600">SemiBold</option>
                  <option value="700">Bold</option>
                </select>
                <input
                  type="color"
                  value={primarySelected.textColor || '#1E293B'}
                  onChange={(e) => onUpdateSelectedProp({ textColor: e.target.value })}
                  className="w-full h-7 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg cursor-pointer"
                  title="Text Color"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <label className="flex items-center justify-between bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1">
                  <span className="text-[#64748B]">Line H</span>
                  <input
                    type="number"
                    step={0.1}
                    min={0.8}
                    max={3}
                    value={primarySelected.lineHeight ?? 1.4}
                    onChange={(e) => onUpdateSelectedProp({ lineHeight: Number(e.target.value) })}
                    className="w-12 bg-transparent text-right text-[#1E293B] outline-none"
                  />
                </label>
                <label className="flex items-center justify-between bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1">
                  <span className="text-[#64748B]">Letter</span>
                  <input
                    type="number"
                    step={0.5}
                    min={-2}
                    max={10}
                    value={primarySelected.letterSpacing ?? 0}
                    onChange={(e) => onUpdateSelectedProp({ letterSpacing: Number(e.target.value) })}
                    className="w-12 bg-transparent text-right text-[#1E293B] outline-none"
                  />
                </label>
              </div>
              <div className="flex items-center gap-1">
                {[
                  { val: 'left', icon: AlignLeft },
                  { val: 'center', icon: AlignCenter },
                  { val: 'right', icon: AlignRight }
                ].map((al) => {
                  const Icon = al.icon;
                  return (
                    <button
                      key={al.val}
                      type="button"
                      onClick={() => onUpdateSelectedProp({ textAlign: al.val })}
                      className={`flex-1 py-1 rounded-lg flex items-center justify-center border ${
                        primarySelected.textAlign === al.val
                          ? 'bg-blue-50 border-blue-500 text-blue-700'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Spacing & Auto Layout */}
            <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">Spacing & Auto Layout</div>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <label className="flex items-center justify-between bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1">
                  <span className="text-[#64748B]">Pad</span>
                  <input
                    type="number"
                    min={0}
                    value={primarySelected.padding ?? 12}
                    onChange={(e) => onUpdateSelectedProp({ padding: Number(e.target.value) })}
                    className="w-12 bg-transparent text-right text-[#1E293B] outline-none"
                  />
                </label>
                <label className="flex items-center justify-between bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1">
                  <span className="text-[#64748B]">Gap</span>
                  <input
                    type="number"
                    min={0}
                    value={primarySelected.gap ?? 8}
                    onChange={(e) => onUpdateSelectedProp({ gap: Number(e.target.value) })}
                    className="w-12 bg-transparent text-right text-[#1E293B] outline-none"
                  />
                </label>
              </div>
            </div>
          </>
        ) : (
          /* DESIGN MODE: PAGE-LEVEL SETTINGS & VERSION HISTORY */
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">Page</div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                <span className="font-mono text-[#1E293B]">{activePage?.background || '#F8FAFC'}</span>
                <input
                  type="color"
                  value={activePage?.background || '#F8FAFC'}
                  onChange={(e) => onUpdatePageBackground(e.target.value)}
                  className="w-6 h-5 cursor-pointer rounded"
                />
              </div>
              {selectedIds.length > 1 && (
                <p className="text-[11px] text-blue-700 bg-blue-50 border border-blue-200 rounded-lg p-2">
                  {selectedIds.length} elements selected. Press Ctrl+G to group or drag to move together.
                </p>
              )}
            </div>

            {/* Quick Export */}
            <div className="border-t border-[#E2E8F0] pt-3 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">Export</div>
              <div className="grid grid-cols-2 gap-1.5">
                {['png', 'jpg', 'svg', 'pdf'].map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => onExport(fmt)}
                    className="py-1.5 px-2 rounded-lg bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] text-xs font-semibold text-[#1E293B] uppercase flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3 text-violet-600" /> {fmt}
                  </button>
                ))}
              </div>
            </div>

            {/* Version History */}
            <div className="border-t border-[#E2E8F0] pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B] flex items-center gap-1">
                  <History className="w-3.5 h-3.5 text-[#64748B]" /> Version History
                </span>
                <button
                  type="button"
                  onClick={onSaveSnapshot}
                  className="text-[10px] font-semibold text-violet-700 hover:underline"
                >
                  + Snapshot
                </button>
              </div>
              {(versions || []).length === 0 ? (
                <p className="text-[11px] text-[#64748B]">Snapshots appear automatically on save.</p>
              ) : (
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {versions.map((v) => (
                    <div key={v.id} className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px]">
                      <div className="truncate">
                        <div className="font-semibold text-[#1E293B] truncate">{v.label}</div>
                        <div className="text-[10px] text-[#64748B]">{new Date(v.createdAt).toLocaleTimeString()}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRestoreVersion(v)}
                        className="text-[10px] font-semibold text-blue-600 hover:underline shrink-0 ml-2"
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {submissionFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Score: {submissionFeedback.score ?? submissionFeedback.percentage ?? 0}%</span>
                </div>
                {submissionFeedback.feedback && (
                  <p className="text-[11px] text-[#1E293B] leading-relaxed">{submissionFeedback.feedback}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
