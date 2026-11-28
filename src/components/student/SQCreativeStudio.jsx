import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft, Undo2, Redo2, Save, Eye, Send, Download, Plus, Trash2, Layers,
  FileText, LayoutTemplate, History, Sliders, CheckCircle2, AlertCircle,
  Upload, Sparkles, Maximize2, ZoomIn, ZoomOut
} from 'lucide-react';
import api from '../../api/client';
import { resolveStudioPreset } from '../../constants/creativeStudioTools';

function createInitialDoc(task) {
  if (task?.creativeDraft && Array.isArray(task.creativeDraft.pages)) {
    return task.creativeDraft;
  }
  return {
    pages: [
      {
        id: 'page-1',
        name: 'Page 1 — Main Deliverable',
        elements: []
      }
    ],
    sections: [
      { id: 'sec-1', heading: 'Approach & Rationale', content: task?.submittedTextAnswer || '' },
      { id: 'sec-2', heading: 'Expected Outcome & Notes', content: '' }
    ]
  };
}

export default function SQCreativeStudio({
  task,
  isLocked,
  isSubmitting,
  submissionFeedback,
  onSubmitEvaluation,
  onBack = null,
  fullScreen = false
}) {
  const preset = resolveStudioPreset(task);
  const [studioDoc, setStudioDoc] = useState(() => createInitialDoc(task));
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [activePageId, setActivePageId] = useState('page-1');
  const [selectedElId, setSelectedElId] = useState(null);
  const [editingElId, setEditingElId] = useState(null);
  const [centerMode, setCenterMode] = useState(preset.defaultMode || 'canvas'); // 'canvas' | 'document'
  const [previewMode, setPreviewMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [leftTab, setLeftTab] = useState('components'); // 'pages' | 'layers' | 'components' | 'templates' | 'history'
  const [rightTab, setRightTab] = useState('properties'); // 'properties' | 'rubric'
  const [textAnswer, setTextAnswer] = useState(task?.submittedTextAnswer || '');
  const [attachmentUrl, setAttachmentUrl] = useState(task?.submittedScreenshot || '');
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'saving' | 'dirty'
  const [historyList, setHistoryList] = useState(Array.isArray(task?.creativeHistory) ? task.creativeHistory : []);
  const dragRef = useRef(null);
  const resizeRef = useRef(null);
  const autosaveTimerRef = useRef(null);

  useEffect(() => {
    const nextDoc = createInitialDoc(task);
    setStudioDoc(nextDoc);
    setActivePageId(nextDoc.pages?.[0]?.id || 'page-1');
    setTextAnswer(task?.submittedTextAnswer || '');
    setAttachmentUrl(task?.submittedScreenshot || '');
    setHistoryList(Array.isArray(task?.creativeHistory) ? task.creativeHistory : []);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedElId(null);
    setEditingElId(null);
    setSaveState('saved');
  }, [task?._id]);

  const activePage = studioDoc.pages.find(p => p.id === activePageId) || studioDoc.pages[0];
  const elements = activePage?.elements || [];
  const selectedEl = elements.find(e => e.id === selectedElId) || null;

  const commitDoc = (updater) => {
    setStudioDoc(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setUndoStack(u => [...u.slice(-19), prev]);
      setRedoStack([]);
      setSaveState('dirty');
      return next;
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack(u => u.slice(0, -1));
    setRedoStack(r => [...r, studioDoc]);
    setStudioDoc(prev);
    setSaveState('dirty');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack(r => r.slice(0, -1));
    setUndoStack(u => [...u, studioDoc]);
    setStudioDoc(next);
    setSaveState('dirty');
  };

  const handleSaveDraft = async () => {
    if (!task?._id || isLocked) return;
    setSaveState('saving');
    try {
      const res = await api.post(`/domain/tasks/${task._id}/save-draft`, {
        studioDocument: studioDoc,
        textAnswer,
        fileUrl: attachmentUrl
      });
      if (res.data?.success) {
        setSaveState('saved');
        if (Array.isArray(res.data?.data?.history)) {
          setHistoryList(res.data.data.history);
        }
      }
    } catch {
      setSaveState('dirty');
    }
  };

  // Debounced 3s autosave
  useEffect(() => {
    if (saveState !== 'dirty' || isLocked) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      handleSaveDraft();
    }, 3000);
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [saveState, studioDoc, textAnswer, attachmentUrl]);

  const handleAddToolElement = (tool) => {
    if (previewMode || isLocked) return;
    const id = `el-${Date.now().toString(36)}`;
    const offset = (elements.length % 5) * 22;
    const newEl = {
      id,
      type: tool.type,
      label: tool.label,
      x: 40 + offset,
      y: 32 + offset,
      w: tool.defaultW || 170,
      h: tool.defaultH || 64,
      bg: tool.bg || '#FFFFFF',
      border: tool.border || '#9333EA',
      text: tool.text || '#0F172A'
    };
    commitDoc(prev => ({
      ...prev,
      pages: prev.pages.map(p => p.id === activePage.id ? { ...p, elements: [...p.elements, newEl] } : p)
    }));
    setSelectedElId(id);
    setCenterMode('canvas');
  };

  const handleUpdateEl = (id, patch) => {
    commitDoc(prev => ({
      ...prev,
      pages: prev.pages.map(p =>
        p.id === activePage.id
          ? { ...p, elements: p.elements.map(e => (e.id === id ? { ...e, ...patch } : e)) }
          : p
      )
    }));
  };

  const handleDeleteEl = (id) => {
    commitDoc(prev => ({
      ...prev,
      pages: prev.pages.map(p =>
        p.id === activePage.id
          ? { ...p, elements: p.elements.filter(e => e.id !== id) }
          : p
      )
    }));
    if (selectedElId === id) setSelectedElId(null);
  };

  const handleAddPage = () => {
    const num = studioDoc.pages.length + 1;
    const id = `page-${Date.now().toString(36)}`;
    commitDoc(prev => ({
      ...prev,
      pages: [...prev.pages, { id, name: `Page ${num}`, elements: [] }]
    }));
    setActivePageId(id);
  };

  const handleApplyTemplate = (tpl) => {
    commitDoc(prev => ({
      ...prev,
      pages: prev.pages.map(p =>
        p.id === activePage.id
          ? { ...p, elements: tpl.elements.map(el => ({ ...el, id: `${el.id}-${Date.now().toString(36)}` })) }
          : p
      )
    }));
    setCenterMode('canvas');
  };

  const handleRestoreSnapshot = (snap) => {
    if (snap?.documentSnapshot) {
      commitDoc(snap.documentSnapshot);
    }
    if (snap?.textAnswer !== undefined) setTextAnswer(snap.textAnswer);
    if (snap?.attachmentUrl !== undefined) setAttachmentUrl(snap.attachmentUrl);
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ taskTitle: task?.title, workspaceType: preset.label, studioDocument: studioDoc, textAnswer }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sq-studio-${task?._id || 'draft'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onCanvasMouseMove = (e) => {
    if (previewMode || isLocked) return;
    if (resizeRef.current) {
      const { id, startX, startY, origW, origH } = resizeRef.current;
      const dx = (e.clientX - startX) / zoom;
      const dy = (e.clientY - startY) / zoom;
      setStudioDoc(prev => ({
        ...prev,
        pages: prev.pages.map(p =>
          p.id === activePage.id
            ? {
                ...p,
                elements: p.elements.map(el =>
                  el.id === id ? { ...el, w: Math.max(80, Math.round(origW + dx)), h: Math.max(32, Math.round(origH + dy)) } : el
                )
              }
            : p
        )
      }));
      return;
    }
    if (dragRef.current) {
      const { id, startX, startY, origX, origY } = dragRef.current;
      const dx = (e.clientX - startX) / zoom;
      const dy = (e.clientY - startY) / zoom;
      setStudioDoc(prev => ({
        ...prev,
        pages: prev.pages.map(p =>
          p.id === activePage.id
            ? {
                ...p,
                elements: p.elements.map(el =>
                  el.id === id ? { ...el, x: Math.max(4, Math.round(origX + dx)), y: Math.max(4, Math.round(origY + dy)) } : el
                )
              }
            : p
        )
      }));
    }
  };

  const onCanvasMouseUp = () => {
    if (dragRef.current || resizeRef.current) {
      dragRef.current = null;
      resizeRef.current = null;
      setSaveState('dirty');
    }
  };

  return (
    <div className={`flex flex-col ${fullScreen ? 'h-screen w-screen' : 'h-full'} bg-slate-50 overflow-hidden`}>
      {/* 1. TOP TOOLBAR */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to assignment</span>
            </button>
          )}
          <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase bg-purple-50 text-purple-800 border border-purple-200 flex items-center gap-1 shrink-0">
            <Sparkles className="w-3 h-3 text-pink-600" />
            <span>{preset.label}</span>
          </span>
          <h2 className="text-xs sm:text-sm font-black text-slate-900 truncate max-w-md">
            {task?.title || 'SQ Creative Studio'}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button type="button" onClick={handleUndo} disabled={undoStack.length === 0} title="Undo" className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 cursor-pointer">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={handleRedo} disabled={redoStack.length === 0} title="Redo" className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 cursor-pointer">
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={handleSaveDraft} disabled={isLocked} className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer">
            <Save className="w-3.5 h-3.5 text-purple-600" />
            <span>{saveState === 'saving' ? 'Saving...' : saveState === 'dirty' ? 'Save*' : 'Saved'}</span>
          </button>
          <button type="button" onClick={() => setPreviewMode(p => !p)} className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${previewMode ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-slate-700 border-slate-200'}`}>
            <Eye className="w-3.5 h-3.5" />
            <span>{previewMode ? 'Edit' : 'Preview'}</span>
          </button>
          <button type="button" onClick={handleExportJson} title="Export Deliverable" className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:text-slate-900 text-[11px] font-bold flex items-center gap-1 cursor-pointer">
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            type="button"
            disabled={isSubmitting || isLocked}
            onClick={() => onSubmitEvaluation({
              studioDocument: studioDoc,
              textAnswer,
              fileUrl: attachmentUrl
            })}
            className="bg-[linear-gradient(110deg,#EC4899,#9333EA)] text-white px-3.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs hover:opacity-95 disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-3 h-3" />
            <span>{isSubmitting ? 'Evaluating...' : 'Submit'}</span>
          </button>
        </div>
      </div>

      {/* 2. THREE-COLUMN WORKSPACE */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR: Tools, Elements, Pages, Layers, Templates, History */}
        <div className="w-56 bg-white border-r border-slate-200 flex flex-col shrink-0 overflow-hidden">
          <div className="grid grid-cols-5 border-b border-slate-100 bg-slate-50/70">
            {[
              { id: 'components', icon: Plus, title: 'Tools & Components' },
              { id: 'pages', icon: FileText, title: 'Pages' },
              { id: 'layers', icon: Layers, title: 'Layers' },
              { id: 'templates', icon: LayoutTemplate, title: 'Templates' },
              { id: 'history', icon: History, title: 'History' }
            ].map(t => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  title={t.title}
                  onClick={() => setLeftTab(t.id)}
                  className={`py-2.5 flex items-center justify-center border-b-2 cursor-pointer ${leftTab === t.id ? 'border-purple-600 text-purple-700 bg-white' : 'border-transparent text-slate-400 hover:text-slate-700'}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
            {leftTab === 'components' && (
              <>
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Course Tools & Elements</div>
                {preset.tools.map(tool => (
                  <button
                    key={tool.id}
                    type="button"
                    disabled={previewMode || isLocked}
                    onClick={() => handleAddToolElement(tool)}
                    className="w-full text-left px-3 py-2 rounded-xl border border-slate-200 hover:border-purple-300 bg-white hover:bg-purple-50/40 font-semibold text-slate-700 flex items-center justify-between cursor-pointer disabled:opacity-50"
                  >
                    <span>{tool.label}</span>
                    <Plus className="w-3.5 h-3.5 text-purple-600" />
                  </button>
                ))}
              </>
            )}

            {leftTab === 'pages' && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Pages</span>
                  <button type="button" onClick={handleAddPage} className="text-[10px] font-bold text-purple-700 hover:underline cursor-pointer">+ Add</button>
                </div>
                {studioDoc.pages.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePageId(p.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl border text-[11px] font-bold cursor-pointer ${p.id === activePage.id ? 'bg-purple-50 border-purple-300 text-purple-900' : 'bg-white border-slate-200 text-slate-600'}`}
                  >
                    {p.name} ({p.elements.length})
                  </button>
                ))}
              </>
            )}

            {leftTab === 'layers' && (
              <>
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Layers ({elements.length})</div>
                {elements.length === 0 ? (
                  <p className="text-[11px] text-slate-400">No layers yet. Add a component.</p>
                ) : elements.map(el => (
                  <div
                    key={el.id}
                    onClick={() => setSelectedElId(el.id)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between cursor-pointer ${selectedElId === el.id ? 'bg-purple-50 border-purple-300 text-purple-900 font-bold' : 'bg-white border-slate-200 text-slate-600'}`}
                  >
                    <span className="truncate">{el.label}</span>
                    <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteEl(el.id); }} className="text-slate-400 hover:text-rose-600 cursor-pointer">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </>
            )}

            {leftTab === 'templates' && (
              <>
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Templates</div>
                {(preset.templates || []).map((tpl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-purple-300 bg-white space-y-1 cursor-pointer"
                  >
                    <div className="font-bold text-slate-800 text-[11px]">{tpl.name}</div>
                    <div className="text-[10px] text-purple-600 font-semibold">Apply starter layout</div>
                  </button>
                ))}
              </>
            )}

            {leftTab === 'history' && (
              <>
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Versions ({historyList.length})</div>
                {historyList.length === 0 ? (
                  <p className="text-[11px] text-slate-400">No saved snapshots yet.</p>
                ) : [...historyList].reverse().map((h, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleRestoreSnapshot(h)}
                    className="w-full text-left p-2 rounded-xl border border-slate-200 hover:border-purple-300 bg-white space-y-0.5 cursor-pointer"
                  >
                    <div className="font-bold text-slate-800 text-[11px]">v{h.version} {h.evaluation ? `• ${h.evaluation.percentage}%` : '• Draft'}</div>
                    <div className="text-[10px] text-slate-400">{h.savedAt ? new Date(h.savedAt).toLocaleTimeString() : ''}</div>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>

        {/* CENTER WORKSPACE: Large Interactive Canvas + Zoom Controls */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <div className="bg-white border-b border-slate-200 px-3 py-1.5 flex items-center justify-between shrink-0">
            <span className="px-3 py-1 rounded-lg text-[11px] font-bold bg-purple-100 text-purple-800">
              Interactive Canvas ({elements.length})
            </span>

            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setZoom(z => Math.max(0.5, Number((z - 0.1).toFixed(1))))} className="p-1 rounded border border-slate-200 bg-white text-slate-600 cursor-pointer" title="Zoom Out">
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => setZoom(1)} className="px-2 py-0.5 rounded border border-slate-200 bg-white text-[10px] font-mono font-bold text-slate-700 cursor-pointer">
                {Math.round(zoom * 100)}%
              </button>
              <button type="button" onClick={() => setZoom(z => Math.min(1.5, Number((z + 0.1).toFixed(1))))} className="p-1 rounded border border-slate-200 bg-white text-slate-600 cursor-pointer" title="Zoom In">
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
              onMouseMove={onCanvasMouseMove}
              onMouseUp={onCanvasMouseUp}
              onMouseLeave={onCanvasMouseUp}
              className="flex-1 relative overflow-auto bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] bg-slate-50 p-6"
            >
              {elements.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none">
                  <Maximize2 className="w-9 h-9 text-purple-300 mb-2" />
                  <p className="text-sm font-bold text-slate-600">Add elements or apply a template from the left sidebar</p>
                  <p className="text-xs text-slate-400 mt-1">Drag to position, drag the corner handle to resize, and double-click any block to edit text inline.</p>
                </div>
              )}
              <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }} className="relative min-w-[900px] min-h-[600px]">
                {elements.map(el => {
                  const isSel = selectedElId === el.id && !previewMode;
                  return (
                    <div
                      key={el.id}
                      onMouseDown={(e) => {
                        setSelectedElId(el.id);
                        if (!previewMode && !isLocked && editingElId !== el.id) {
                          dragRef.current = { id: el.id, startX: e.clientX, startY: e.clientY, origX: el.x, origY: el.y };
                        }
                      }}
                      onDoubleClick={() => { if (!previewMode && !isLocked) setEditingElId(el.id); }}
                      style={{
                        left: el.x,
                        top: el.y,
                        width: el.w,
                        height: el.h,
                        backgroundColor: el.bg,
                        borderColor: isSel ? '#9333EA' : el.border,
                        color: el.text
                      }}
                      className={`absolute rounded-xl border-2 p-2.5 shadow-xs select-none flex items-center justify-center text-center text-xs font-bold transition-shadow ${
                        previewMode ? 'cursor-default' : 'cursor-move'
                      } ${isSel ? 'ring-2 ring-purple-400/40 shadow-md z-10' : ''}`}
                    >
                      {editingElId === el.id ? (
                        <input
                          autoFocus
                          type="text"
                          value={el.label}
                          onChange={(e) => handleUpdateEl(el.id, { label: e.target.value })}
                          onBlur={() => setEditingElId(null)}
                          onKeyDown={(e) => { if (e.key === 'Enter') setEditingElId(null); }}
                          className="w-full bg-transparent text-center outline-none border-b border-purple-400"
                        />
                      ) : (
                        <span>{el.label}</span>
                      )}

                      {isSel && (
                        <div
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            resizeRef.current = { id: el.id, startX: e.clientX, startY: e.clientY, origW: el.w, origH: el.h };
                          }}
                          title="Drag to resize"
                          className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-purple-600 border-2 border-white rounded-sm cursor-nwse-resize"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
        </div>

        {/* RIGHT SIDEBAR: Properties, Formatting & Evaluation */}
        <div className="w-64 bg-white border-l border-slate-200 flex flex-col shrink-0 overflow-hidden">
          <div className="grid grid-cols-2 border-b border-slate-100 bg-slate-50/70">
            <button
              type="button"
              onClick={() => setRightTab('properties')}
              className={`py-2.5 text-[11px] font-bold flex items-center justify-center gap-1 border-b-2 cursor-pointer ${rightTab === 'properties' ? 'border-purple-600 text-purple-700 bg-white' : 'border-transparent text-slate-500'}`}
            >
              <Sliders className="w-3 h-3" />
              <span>Properties</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab('rubric')}
              className={`py-2.5 text-[11px] font-bold flex items-center justify-center gap-1 border-b-2 cursor-pointer ${rightTab === 'rubric' ? 'border-purple-600 text-purple-700 bg-white' : 'border-transparent text-slate-500'}`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>Evaluation</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
            {rightTab === 'properties' ? (
              selectedEl ? (
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Label</label>
                    <input
                      type="text"
                      value={selectedEl.label}
                      onChange={(e) => handleUpdateEl(selectedEl.id, { label: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Width</label>
                      <input
                        type="number"
                        value={selectedEl.w}
                        onChange={(e) => handleUpdateEl(selectedEl.id, { w: Number(e.target.value) || 120 })}
                        className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Height</label>
                      <input
                        type="number"
                        value={selectedEl.h}
                        onChange={(e) => handleUpdateEl(selectedEl.id, { h: Number(e.target.value) || 48 })}
                        className="w-full px-2 py-1 border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Fill</label>
                      <input type="color" value={selectedEl.bg} onChange={(e) => handleUpdateEl(selectedEl.id, { bg: e.target.value })} className="w-full h-7 rounded cursor-pointer" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Text</label>
                      <input type="color" value={selectedEl.text} onChange={(e) => handleUpdateEl(selectedEl.id, { text: e.target.value })} className="w-full h-7 rounded cursor-pointer" />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteEl(selectedEl.id)}
                    className="w-full py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove Element</span>
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">Select an element on the canvas to edit properties and formatting.</p>
              )
            ) : (
              <div className="space-y-2.5">
                {Array.isArray(task?.designRubric) && task.designRubric.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-black uppercase text-slate-400">Evaluation Rubric</div>
                    {task.designRubric.map((r, i) => (
                      <div key={i} className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-slate-700">{r.criterion}</span>
                        <span className="text-[10px] font-black text-purple-700 shrink-0">{r.maxMarks}m</span>
                      </div>
                    ))}
                  </div>
                )}

                {submissionFeedback && (
                  <div className={`p-2.5 rounded-xl border space-y-1.5 ${submissionFeedback.allPassed ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
                    <div className="font-black text-[11px] flex items-center gap-1">
                      {submissionFeedback.allPassed ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <AlertCircle className="w-3.5 h-3.5 text-amber-600" />}
                      <span>{submissionFeedback.finalStatus || (submissionFeedback.allPassed ? 'Passed' : 'Needs Improvement')}</span>
                    </div>
                    {submissionFeedback.marksObtained !== undefined && (
                      <div className="text-[11px] font-bold">
                        Marks: {submissionFeedback.marksObtained} / {submissionFeedback.maxMarks || 100} ({submissionFeedback.percentage}%)
                      </div>
                    )}
                    {Array.isArray(submissionFeedback.criterionMarks) && submissionFeedback.criterionMarks.map((cm, idx) => (
                      <div key={idx} className="text-[10px] flex justify-between border-t border-black/5 pt-1">
                        <span className="truncate pr-1">{cm.criterion}</span>
                        <span className="font-bold shrink-0">{cm.obtainedMarks}/{cm.maxMarks}</span>
                      </div>
                    ))}
                    {Array.isArray(submissionFeedback.improvementSuggestions) && submissionFeedback.improvementSuggestions.length > 0 && (
                      <p className="text-[10px] pt-1 border-t border-black/5">{submissionFeedback.improvementSuggestions[0]}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
