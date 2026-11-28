import React, { useState, useRef } from 'react';
import {
  FileText, Sparkles, LayoutGrid, Wrench, Sliders, Search, Plus,
  Layers, ChevronRight, ChevronDown, Eye, EyeOff, Lock, Unlock,
  Trash2, Copy, Group, Ungroup, Upload, Component, ArrowUp, ArrowDown,
  FolderPlus, RotateCcw, Download
} from 'lucide-react';
import { FRAME_PRESETS, DESIGN_ELEMENTS, ASSET_SNIPPETS } from '../../../constants/designStudioPresets';

const BUILTIN_ICONS = [
  { id: 'star', label: 'Star Icon', text: '★', bg: '#FEF3C7', textColor: '#D97706' },
  { id: 'check', label: 'Check Badge', text: '✓', bg: '#DCFCE7', textColor: '#16A34A' },
  { id: 'bell', label: 'Alert Pill', text: '🔔', bg: '#EDE9FE', textColor: '#7C3AED' },
  { id: 'user', label: 'Avatar', text: 'SQ', bg: '#DBEAFE', textColor: '#2563EB' }
];

export default function LeftRailAndPanel({
  railTab,
  setRailTab,
  studioDoc,
  activePage,
  elements,
  selectedIds,
  setSelectedIds,
  onUpdateProjectName,
  onAddPage,
  onSelectPage,
  onRenamePage,
  onDuplicatePage,
  onDeletePage,
  onReorderLayers,
  onToggleElementProp,
  onRenameElement,
  onDeleteElement,
  onDuplicateSelected,
  onGroupSelected,
  onUngroupSelected,
  onAddElement,
  onCreateMasterComponent,
  onInsertComponentInstance,
  onUpdateVariable,
  onAgentGenerate,
  onFileAction
}) {
  const [pageSearch, setPageSearch] = useState('');
  const [editingPageId, setEditingPageId] = useState(null);
  const [editingLayerId, setEditingLayerId] = useState(null);
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [dragLayerIdx, setDragLayerIdx] = useState(null);
  const [agentPrompt, setAgentPrompt] = useState('');
  const [customFrame, setCustomFrame] = useState({ w: 1280, h: 800 });
  const imgInputRef = useRef(null);
  const svgInputRef = useRef(null);

  const railItems = [
    { id: 'file', label: 'File', icon: FileText },
    { id: 'agents', label: 'Agents', icon: Sparkles },
    { id: 'assets', label: 'Assets', icon: LayoutGrid },
    { id: 'tools', label: 'Tools', icon: Wrench },
    { id: 'variables', label: 'Variables', icon: Sliders }
  ];

  const filteredPages = (studioDoc.pages || []).filter((p) =>
    p.name.toLowerCase().includes(pageSearch.toLowerCase())
  );

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onAddElement('image', { name: file.name.replace(/\.[^.]+$/, ''), src: reader.result, w: 320, h: 220 });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSvgUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const svgText = String(reader.result || '');
      const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svgText)}`;
      onAddElement('image', { name: file.name.replace(/\.[^.]+$/, ''), src: dataUrl, w: 160, h: 160, bg: 'transparent' });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const variables = studioDoc.variables || [
    { id: 'var_primary', name: 'Primary Brand', value: '#7C3AED', type: 'color' },
    { id: 'var_accent', name: 'Accent Pink', value: '#EC4899', type: 'color' },
    { id: 'var_surface', name: 'Card Surface', value: '#FFFFFF', type: 'color' },
    { id: 'var_text', name: 'Heading Text', value: '#1E293B', type: 'color' }
  ];

  const masterComponents = studioDoc.components || [];

  return (
    <div className="flex shrink-0 h-full bg-white border-r border-[#E2E8F0]">
      {/* FAR LEFT VERTICAL NAVIGATION RAIL */}
      <nav className="w-14 shrink-0 bg-white border-r border-[#E2E8F0] flex flex-col items-center py-3 gap-1.5">
        {railItems.map((item) => {
          const Icon = item.icon;
          const active = railTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRailTab(item.id)}
              className={`w-11 py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
                active
                  ? 'bg-gradient-to-br from-pink-500 to-violet-600 text-white shadow-sm'
                  : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* LEFT CONTEXTUAL PANEL (Pages & Layers / File / Agents / Assets / Tools / Variables) */}
      <aside className="w-64 shrink-0 bg-white flex flex-col min-h-0 overflow-hidden">
        {/* Document Header */}
        <div className="p-3 border-b border-[#E2E8F0] space-y-1">
          <input
            type="text"
            value={studioDoc.projectName}
            onChange={(e) => onUpdateProjectName(e.target.value)}
            className="w-full text-xs font-bold text-[#1E293B] bg-transparent hover:bg-[#F8FAFC] focus:bg-[#F8FAFC] border border-transparent focus:border-blue-500 rounded px-1.5 py-1 outline-none"
            aria-label="Document Title"
          />
          <div className="px-1.5 text-[10px] text-[#64748B] flex items-center justify-between">
            <span>STACK QUEUE Design Studio</span>
            <span>{elements.length} layers</span>
          </div>
        </div>

        {/* FILE TAB (Pages + Layers + File Actions) */}
        {railTab === 'file' && (
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
            {/* File Quick Actions */}
            <div className="px-3 py-2 border-b border-[#E2E8F0] flex flex-wrap gap-1">
              {[
                { id: 'new', label: 'New' },
                { id: 'duplicate', label: 'Duplicate' },
                { id: 'save', label: 'Save' },
                { id: 'import', label: 'Import' }
              ].map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onFileAction(act.id)}
                  className="px-2 py-1 rounded-md bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] text-[10px] font-semibold text-[#1E293B]"
                >
                  {act.label}
                </button>
              ))}
            </div>

            {/* PAGES SECTION */}
            <div className="p-3 border-b border-[#E2E8F0] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">Pages</span>
                <button
                  type="button"
                  onClick={onAddPage}
                  title="Add Page"
                  className="p-1 rounded-md hover:bg-[#F8FAFC] text-[#64748B] hover:text-violet-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="relative">
                <Search className="w-3 h-3 text-[#64748B] absolute left-2 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pageSearch}
                  onChange={(e) => setPageSearch(e.target.value)}
                  placeholder="Search pages..."
                  className="w-full pl-6 pr-2 py-1 text-[11px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-md text-[#1E293B] outline-none focus:border-blue-500"
                />
              </div>
              <div className="space-y-0.5 max-h-32 overflow-y-auto">
                {filteredPages.map((page) => {
                  const isCurrent = page.id === activePage?.id;
                  return (
                    <div
                      key={page.id}
                      onClick={() => onSelectPage(page.id)}
                      className={`group flex items-center justify-between px-2 py-1 rounded-md text-xs cursor-pointer ${
                        isCurrent ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-[#1E293B] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {editingPageId === page.id ? (
                        <input
                          autoFocus
                          value={page.name}
                          onChange={(e) => onRenamePage(page.id, e.target.value)}
                          onBlur={() => setEditingPageId(null)}
                          onKeyDown={(e) => e.key === 'Enter' && setEditingPageId(null)}
                          className="bg-white border border-blue-500 rounded px-1 text-xs w-full outline-none"
                        />
                      ) : (
                        <span onDoubleClick={() => setEditingPageId(page.id)} className="truncate flex-1">
                          {page.name}
                        </span>
                      )}
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); onDuplicatePage(page); }}
                          className="p-0.5 hover:text-violet-700"
                          title="Duplicate Page"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        {studioDoc.pages.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onDeletePage(page.id); }}
                            className="p-0.5 hover:text-rose-600"
                            title="Delete Page"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* LAYERS SECTION */}
            <div className="flex-1 p-3 space-y-2 overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B] flex items-center gap-1">
                  <Layers className="w-3 h-3 text-[#64748B]" /> Layers
                </span>
                <div className="flex items-center gap-1">
                  {selectedIds.length >= 2 && (
                    <button
                      type="button"
                      onClick={onGroupSelected}
                      title="Group (Ctrl+G)"
                      className="text-[10px] px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 font-semibold flex items-center gap-0.5"
                    >
                      <Group className="w-3 h-3" /> Group
                    </button>
                  )}
                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={onUngroupSelected}
                      title="Ungroup (Ctrl+Shift+G)"
                      className="text-[10px] p-1 rounded hover:bg-[#F8FAFC] text-[#64748B]"
                    >
                      <Ungroup className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {elements.length === 0 ? (
                <p className="text-[11px] text-[#64748B] text-center py-6">
                  Canvas is empty. Use the bottom toolbar or Assets tab to add frames and elements.
                </p>
              ) : (
                <div className="space-y-0.5">
                  {[...elements].reverse().map((el, revIdx) => {
                    const realIdx = elements.length - 1 - revIdx;
                    const isSel = selectedIds.includes(el.id);
                    const isGroup = Boolean(el.groupId);
                    const collapsed = isGroup && collapsedGroups[el.groupId];
                    return (
                      <div
                        key={el.id}
                        draggable
                        onDragStart={() => setDragLayerIdx(realIdx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragLayerIdx !== null && dragLayerIdx !== realIdx) {
                            onReorderLayers(dragLayerIdx, realIdx);
                          }
                          setDragLayerIdx(null);
                        }}
                        onClick={(e) => {
                          if (e.shiftKey) {
                            setSelectedIds((prev) => (prev.includes(el.id) ? prev.filter((i) => i !== el.id) : [...prev, el.id]));
                          } else {
                            setSelectedIds([el.id]);
                          }
                        }}
                        className={`group flex items-center justify-between px-2 py-1.5 rounded-md text-xs cursor-pointer border ${
                          isSel
                            ? 'bg-blue-50 border-blue-400 text-blue-800 font-medium'
                            : 'bg-white border-transparent hover:bg-[#F8FAFC] text-[#1E293B]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          {isGroup && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCollapsedGroups((c) => ({ ...c, [el.groupId]: !c[el.groupId] }));
                              }}
                              className="text-[#64748B]"
                            >
                              {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            </button>
                          )}
                          <span className="text-[9px] font-bold uppercase px-1 py-0.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] shrink-0">
                            {el.type.slice(0, 3)}
                          </span>
                          {editingLayerId === el.id ? (
                            <input
                              autoFocus
                              value={el.name}
                              onChange={(e) => onRenameElement(el.id, e.target.value)}
                              onBlur={() => setEditingLayerId(null)}
                              onKeyDown={(e) => e.key === 'Enter' && setEditingLayerId(null)}
                              className="bg-white border border-blue-500 rounded px-1 text-xs w-full outline-none"
                            />
                          ) : (
                            <span onDoubleClick={() => setEditingLayerId(el.id)} className="truncate">
                              {el.name}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onToggleElementProp(el.id, 'visible'); }}
                            className="p-0.5 text-[#64748B] hover:text-[#1E293B]"
                            title={el.visible ? 'Hide' : 'Show'}
                          >
                            {el.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onToggleElementProp(el.id, 'locked'); }}
                            className="p-0.5 text-[#64748B] hover:text-[#1E293B]"
                            title={el.locked ? 'Unlock' : 'Lock'}
                          >
                            {el.locked ? <Lock className="w-3 h-3 text-amber-600" /> : <Unlock className="w-3 h-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onDeleteElement(el.id); }}
                            className="p-0.5 text-[#64748B] hover:text-rose-600"
                            title="Delete"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* AGENTS TAB (STACK QUEUE Design Assistant) */}
        {railTab === 'agents' && (
          <div className="flex-1 p-3 space-y-3 overflow-y-auto">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-violet-600" /> SQ Design Assistant
            </div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Generate editable UI frames, layouts, or mobile screens directly onto your canvas.
            </p>
            <div className="space-y-1.5">
              {[
                { id: 'landing', title: 'SaaS Hero & Navbar', desc: 'Desktop frame + Navbar + CTA + Feature cards' },
                { id: 'mobile_login', title: 'Mobile Login Screen', desc: '390×844 frame + Inputs + Primary button' },
                { id: 'dashboard', title: 'Analytics Dashboard', desc: 'Sidebar + Header + Metric cards' }
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onAgentGenerate(preset.id)}
                  className="w-full text-left p-2.5 rounded-xl bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] hover:border-violet-300 transition"
                >
                  <div className="text-xs font-semibold text-[#1E293B]">{preset.title}</div>
                  <div className="text-[10px] text-[#64748B] mt-0.5">{preset.desc}</div>
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
              <textarea
                rows={3}
                value={agentPrompt}
                onChange={(e) => setAgentPrompt(e.target.value)}
                placeholder="Describe a UI section (e.g. pricing cards, profile header)..."
                className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-2 text-xs text-[#1E293B] outline-none focus:border-blue-500 resize-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!agentPrompt.trim()) return;
                  onAgentGenerate('custom', agentPrompt.trim());
                  setAgentPrompt('');
                }}
                className="w-full py-2 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-white text-xs font-bold shadow-sm hover:opacity-95"
              >
                Generate on Canvas
              </button>
            </div>
          </div>
        )}

        {/* ASSETS TAB (Uploads, Icons, Reusable Components, Libraries) */}
        {railTab === 'assets' && (
          <div className="flex-1 p-3 space-y-4 overflow-y-auto">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B] mb-2">Upload Media & SVG</div>
              <input ref={imgInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              <input ref={svgInputRef} type="file" accept=".svg,image/svg+xml" className="hidden" onChange={handleSvgUpload} />
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="py-2 px-2 rounded-lg bg-[#F8FAFC] hover:bg-violet-50 border border-dashed border-[#CBD5E1] text-[11px] font-semibold text-[#1E293B] flex items-center justify-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5 text-violet-600" /> Image
                </button>
                <button
                  type="button"
                  onClick={() => svgInputRef.current?.click()}
                  className="py-2 px-2 rounded-lg bg-[#F8FAFC] hover:bg-violet-50 border border-dashed border-[#CBD5E1] text-[11px] font-semibold text-[#1E293B] flex items-center justify-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5 text-pink-600" /> SVG
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">Components ({masterComponents.length})</span>
                <button
                  type="button"
                  onClick={onCreateMasterComponent}
                  className="text-[10px] font-semibold text-violet-700 hover:underline"
                >
                  + From Selected
                </button>
              </div>
              {masterComponents.length === 0 ? (
                <p className="text-[11px] text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-2">
                  Select an element and click "+ From Selected" to create a reusable Master Component.
                </p>
              ) : (
                <div className="space-y-1">
                  {masterComponents.map((comp) => (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => onInsertComponentInstance(comp)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-violet-50/70 hover:bg-violet-100 border border-violet-200 text-xs text-violet-900 font-medium"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <Component className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                        {comp.name}
                      </span>
                      <Plus className="w-3 h-3 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B] mb-2">UI Library</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(DESIGN_ELEMENTS || []).map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('sq-element-type', item.type)}
                    onClick={() => onAddElement(item.type, item.defaultProps || {})}
                    className="px-2 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] text-[11px] font-medium text-[#1E293B] text-left truncate"
                  >
                    + {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B] mb-2">Icons & Snippets</div>
              <div className="grid grid-cols-2 gap-1.5">
                {BUILTIN_ICONS.map((ic) => (
                  <button
                    key={ic.id}
                    type="button"
                    onClick={() => onAddElement('button', { w: 48, h: 48, borderRadius: 9999, bg: ic.bg, textColor: ic.textColor, text: ic.text, name: ic.label, fontSize: 18 })}
                    className="px-2 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] text-[11px] text-[#1E293B] flex items-center gap-1.5"
                  >
                    <span>{ic.text}</span>
                    <span className="truncate">{ic.label}</span>
                  </button>
                ))}
                {(ASSET_SNIPPETS || []).map((snip) => (
                  <button
                    key={snip.id || snip.label}
                    type="button"
                    onClick={() => onAddElement(snip.type || 'rect', { ...(snip.props || snip.defaultProps || {}), name: snip.label })}
                    className="px-2 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] text-[11px] text-[#1E293B] text-left truncate"
                  >
                    + {snip.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TOOLS TAB (Frame Presets & Quick Shapes) */}
        {railTab === 'tools' && (
          <div className="flex-1 p-3 space-y-4 overflow-y-auto">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B] mb-2">Artboard Presets</div>
              <div className="space-y-1.5">
                {(FRAME_PRESETS || []).map((p) => {
                  const w = p.w || p.width || 1440;
                  const h = p.h || p.height || 900;
                  const label = p.label || p.name;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => onAddElement('frame', { w, h, name: label, x: 60, y: 60 })}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] text-xs text-[#1E293B]"
                    >
                      <span className="font-medium truncate">{label}</span>
                      <span className="text-[10px] font-mono text-[#64748B]">{w}×{h}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center gap-1">
                <input
                  type="number"
                  value={customFrame.w}
                  onChange={(e) => setCustomFrame((f) => ({ ...f, w: Number(e.target.value) || 320 }))}
                  className="w-16 bg-[#F8FAFC] border border-[#E2E8F0] rounded px-1.5 py-1 text-[11px] text-[#1E293B]"
                />
                <span className="text-xs text-[#64748B]">×</span>
                <input
                  type="number"
                  value={customFrame.h}
                  onChange={(e) => setCustomFrame((f) => ({ ...f, h: Number(e.target.value) || 320 }))}
                  className="w-16 bg-[#F8FAFC] border border-[#E2E8F0] rounded px-1.5 py-1 text-[11px] text-[#1E293B]"
                />
                <button
                  type="button"
                  onClick={() => onAddElement('frame', { w: customFrame.w, h: customFrame.h, name: `Frame ${customFrame.w}×${customFrame.h}`, x: 60, y: 60 })}
                  className="flex-1 py-1 rounded bg-violet-50 hover:bg-violet-100 border border-violet-200 text-[11px] font-semibold text-violet-700"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VARIABLES TAB (Design Tokens) */}
        {railTab === 'variables' && (
          <div className="flex-1 p-3 space-y-3 overflow-y-auto">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">Design Variables</div>
            <p className="text-[11px] text-[#64748B]">
              Update global color tokens below. Linked elements update automatically.
            </p>
            <div className="space-y-2">
              {variables.map((v) => (
                <div key={v.id} className="flex items-center justify-between p-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div>
                    <div className="text-xs font-semibold text-[#1E293B]">{v.name}</div>
                    <div className="text-[10px] font-mono text-[#64748B]">{v.value}</div>
                  </div>
                  <input
                    type="color"
                    value={v.value}
                    onChange={(e) => onUpdateVariable(v.id, e.target.value)}
                    className="w-7 h-7 rounded cursor-pointer border border-[#E2E8F0]"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
