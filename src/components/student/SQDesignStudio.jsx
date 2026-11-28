import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ArrowLeft, Undo2, Redo2, Save, ZoomIn, ZoomOut, Maximize2, Eye, Download,
  Send, Share2, BookOpen, Grid, Ruler, RotateCw, AlertCircle, Sparkles, X,
  Check, Monitor, Tablet, Smartphone, Copy, Trash2, Group, Ungroup, Layers,
  Scissors, ClipboardPaste, ArrowUpToLine, ArrowDownToLine, Component
} from 'lucide-react';
import api from '../../api/client';
import useWorkspaceSync from '../../hooks/useWorkspaceSync';
import {
  renderPageToDataUrl,
  downloadDataUrl,
  exportDesignAsPdf,
  exportDesignAsSvg,
  exportDesignAsJson
} from '../../utils/designStudioExport';
import LeftRailAndPanel from './designStudio/LeftRailAndPanel';
import RightInspectorPanel from './designStudio/RightInspectorPanel';
import BottomFloatingToolbar from './designStudio/BottomFloatingToolbar';

const uid = (prefix = 'el') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

const SHADOW_MAP = {
  none: 'none',
  sm: '0 1px 3px rgba(15, 23, 42, 0.08)',
  md: '0 8px 24px rgba(15, 23, 42, 0.12)',
  lg: '0 18px 40px rgba(15, 23, 42, 0.18)'
};

const createDefaultElement = (type, overrides = {}) => {
  const defaults = {
    frame: { w: 1440, h: 900, bg: '#FFFFFF', borderColor: '#CBD5E1', borderWidth: 1, borderRadius: 4, name: 'Frame' },
    rect: { w: 220, h: 140, bg: '#EDE9FE', borderColor: '#8B5CF6', borderWidth: 1, borderRadius: 12, name: 'Rectangle' },
    ellipse: { w: 140, h: 140, bg: '#FCE7F3', borderColor: '#EC4899', borderWidth: 1, borderRadius: 9999, name: 'Ellipse' },
    line: { w: 240, h: 4, bg: '#64748B', borderColor: '#64748B', borderWidth: 0, borderRadius: 2, name: 'Line' },
    polygon: { w: 140, h: 140, bg: '#DBEAFE', borderColor: '#3B82F6', borderWidth: 1, borderRadius: 0, name: 'Polygon' },
    text: {
      w: 280, h: 48, bg: 'transparent', textColor: '#1E293B', fontSize: 24, fontWeight: '700',
      textAlign: 'left', lineHeight: 1.3, letterSpacing: 0, text: 'Heading Text', borderWidth: 0, borderRadius: 0, name: 'Text'
    },
    button: {
      w: 168, h: 46, bg: '#7C3AED', textColor: '#FFFFFF', fontSize: 14, fontWeight: '600',
      textAlign: 'center', text: 'Primary Action', borderWidth: 0, borderRadius: 10, shadow: 'md', name: 'Button'
    },
    input: {
      w: 280, h: 44, bg: '#FFFFFF', textColor: '#64748B', borderColor: '#CBD5E1', borderWidth: 1,
      borderRadius: 8, fontSize: 14, textAlign: 'left', text: 'Enter your email...', padding: 12, name: 'Input Field'
    },
    navbar: {
      w: 1100, h: 68, bg: '#FFFFFF', textColor: '#1E293B', borderColor: '#E2E8F0', borderWidth: 1,
      borderRadius: 12, fontSize: 15, fontWeight: '600', text: 'Brand   •   Home   Features   Pricing   Contact',
      padding: 20, shadow: 'sm', name: 'Navigation Bar'
    },
    card: {
      w: 320, h: 220, bg: '#FFFFFF', textColor: '#1E293B', borderColor: '#E2E8F0', borderWidth: 1,
      borderRadius: 16, fontSize: 15, fontWeight: '600', text: 'Feature Card\n\nClean hierarchy, spacing, and visual balance.',
      padding: 20, shadow: 'md', name: 'UI Card'
    },
    container: {
      w: 440, h: 280, bg: '#F8FAFC', borderColor: '#CBD5E1', borderWidth: 1, borderRadius: 14,
      padding: 20, gap: 12, flexDirection: 'column', name: 'Container'
    },
    autolayout: {
      w: 480, h: 120, bg: '#F5F3FF', borderColor: '#C4B5FD', borderWidth: 1, borderRadius: 12,
      padding: 16, gap: 12, flexDirection: 'row', name: 'Auto Layout'
    },
    image: {
      w: 320, h: 220, bg: '#F1F5F9', borderColor: '#CBD5E1', borderWidth: 1, borderRadius: 12,
      text: '', name: 'Image'
    },
    path: {
      w: 200, h: 200, bg: 'transparent', borderColor: '#1E293B', borderWidth: 2, borderRadius: 0,
      svgPath: '', name: 'Vector Path'
    }
  };

  const preset = defaults[type] || defaults.rect;
  return {
    id: uid(type),
    type,
    name: preset.name || type,
    x: 120,
    y: 120,
    w: preset.w || 200,
    h: preset.h || 120,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    bg: preset.bg ?? '#FFFFFF',
    textColor: preset.textColor ?? '#1E293B',
    borderColor: preset.borderColor ?? '#CBD5E1',
    borderWidth: preset.borderWidth ?? 0,
    borderRadius: preset.borderRadius ?? 8,
    shadow: preset.shadow ?? 'none',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: preset.fontSize ?? 14,
    fontWeight: preset.fontWeight ?? '500',
    textAlign: preset.textAlign ?? 'left',
    lineHeight: preset.lineHeight ?? 1.4,
    letterSpacing: preset.letterSpacing ?? 0,
    padding: preset.padding ?? 12,
    margin: 0,
    gap: preset.gap ?? 8,
    flexDirection: preset.flexDirection ?? 'column',
    text: preset.text ?? '',
    src: '',
    svgPath: preset.svgPath ?? '',
    groupId: null,
    componentId: null,
    prototype: null,
    ...overrides
  };
};

const createInitialStudioDoc = (task) => {
  const draft = task?.draft?.studioDocument;
  if (draft && Array.isArray(draft.pages) && draft.pages.length > 0) {
    return {
      version: 3,
      projectName: draft.projectName || task?.title || 'Untitled Design',
      pages: draft.pages.map((p, idx) => ({
        id: p.id || uid('page'),
        name: p.name || `Page ${idx + 1}`,
        background: p.background || '#F8FAFC',
        elements: Array.isArray(p.elements) ? p.elements : []
      })),
      activePageId: draft.activePageId || draft.pages[0].id,
      components: Array.isArray(draft.components) ? draft.components : [],
      variables: Array.isArray(draft.variables) ? draft.variables : undefined,
      versions: Array.isArray(draft.versions) ? draft.versions : []
    };
  }
  const firstPageId = uid('page');
  return {
    version: 3,
    projectName: task?.title || 'STACK QUEUE Design Project',
    pages: [{ id: firstPageId, name: 'Page 1', background: '#F8FAFC', elements: [] }],
    activePageId: firstPageId,
    components: [],
    versions: []
  };
};

export default function SQDesignStudio({
  task,
  isLocked = false,
  isSubmitting = false,
  submissionFeedback = null,
  onSubmitEvaluation,
  onBack
}) {
  const [studioDoc, setStudioDoc] = useState(() => createInitialStudioDoc(task));
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [railTab, setRailTab] = useState('file'); // file | agents | assets | tools | variables
  const [editorMode, setEditorMode] = useState('design'); // design | prototype
  const [devMode, setDevMode] = useState(false);
  const [activeTool, setActiveTool] = useState('select'); // select | hand | frame | rect | ellipse | line | polygon | pen | text
  const [selectedShapeType, setSelectedShapeType] = useState('ellipse');
  const [shapeSubmenuOpen, setShapeSubmenuOpen] = useState(false);

  const [zoom, setZoom] = useState(0.75);
  const [pan, setPan] = useState({ x: 80, y: 60 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showRulers, setShowRulers] = useState(true);
  const [showBrief, setShowBrief] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [previewTransition, setPreviewTransition] = useState('dissolve');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [shareToast, setShareToast] = useState('');

  const [saveState, setSaveState] = useState('saved'); // saved | saving | unsaved | error
  const [validationError, setValidationError] = useState('');
  const [editingTextId, setEditingTextId] = useState(null);
  const [snapGuides, setSnapGuides] = useState({ x: null, y: null });
  const [clipboard, setClipboard] = useState([]);
  const [contextMenu, setContextMenu] = useState(null);
  const [penPoints, setPenPoints] = useState([]);
  const [drawBox, setDrawBox] = useState(null);

  const canvasViewportRef = useRef(null);
  const importJsonRef = useRef(null);
  const dragSessionRef = useRef(null);
  const autosaveTimerRef = useRef(null);
  const isFirstRenderRef = useRef(true);

  const activePage = useMemo(() => {
    return studioDoc.pages.find((p) => p.id === studioDoc.activePageId) || studioDoc.pages[0];
  }, [studioDoc]);

  const elements = activePage?.elements || [];

  const totalElementsCount = useMemo(
    () => studioDoc.pages.reduce((sum, p) => sum + (p.elements?.length || 0), 0),
    [studioDoc.pages]
  );

  const selectedElements = useMemo(
    () => elements.filter((el) => selectedIds.includes(el.id)),
    [elements, selectedIds]
  );

  const primarySelected = selectedElements.length === 1 ? selectedElements[0] : null;

  const { wsStatus, sendIncrementalPatch, getRecoveredDoc, clearLocalBackup } = useWorkspaceSync({
    taskId: task?._id,
    studioDoc,
    onConflictResolved: (serverDoc) => {
      if (serverDoc && Array.isArray(serverDoc.pages)) {
        setStudioDoc(serverDoc);
        setSaveState('saved');
      }
    }
  });

  // Recover unsaved local backup if newer & draft was empty
  useEffect(() => {
    const recovered = getRecoveredDoc();
    if (recovered && Array.isArray(recovered.pages)) {
      const recoveredCount = recovered.pages.reduce((s, p) => s + (p.elements?.length || 0), 0);
      if (totalElementsCount === 0 && recoveredCount > 0) {
        setStudioDoc(recovered);
        setSaveState('unsaved');
      }
    }
  }, []);

  const commitDoc = useCallback((updater, recordHistory = true) => {
    setStudioDoc((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (recordHistory) {
        setHistory((h) => [...h.slice(-49), prev]);
        setFuture([]);
      }
      sendIncrementalPatch([{ op: 'sync_doc', doc: next }], next);
      return next;
    });
    setSaveState('unsaved');
    setValidationError('');
  }, [sendIncrementalPatch]);

  const updateActivePageElements = useCallback(
    (updater, recordHistory = true) => {
      commitDoc((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === (prev.activePageId || prev.pages[0]?.id)
            ? { ...p, elements: typeof updater === 'function' ? updater(p.elements) : updater }
            : p
        )
      }), recordHistory);
    },
    [commitDoc]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [studioDoc, ...f]);
    setStudioDoc(previous);
    setSaveState('unsaved');
  }, [history, studioDoc]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, studioDoc]);
    setStudioDoc(next);
    setSaveState('unsaved');
  }, [future, studioDoc]);

  const handleSaveSnapshot = useCallback((label = 'Manual Snapshot') => {
    setStudioDoc((prev) => ({
      ...prev,
      versions: [
        {
          id: uid('ver'),
          label,
          createdAt: new Date().toISOString(),
          pages: JSON.parse(JSON.stringify(prev.pages))
        },
        ...(prev.versions || []).slice(0, 14)
      ]
    }));
  }, []);

  const handleSaveDraft = useCallback(async () => {
    if (!task?._id) return;
    setSaveState('saving');
    try {
      const previewUrl = renderPageToDataUrl(activePage, 'image/png');
      await api.post(`/domain/tasks/${task._id}/save-draft`, {
        studioDocument: studioDoc,
        textAnswer: studioDoc.projectName,
        fileUrl: previewUrl || ''
      });
      clearLocalBackup();
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  }, [task?._id, activePage, studioDoc, clearLocalBackup]);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    if (isLocked) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      handleSaveDraft();
    }, 3000);
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [studioDoc, isLocked, handleSaveDraft]);

  const addElementToCanvas = useCallback((type, customOverrides = {}) => {
    const offset = (elements.length % 6) * 24;
    const newEl = createDefaultElement(type, {
      x: 100 + offset,
      y: 80 + offset,
      ...customOverrides
    });
    updateActivePageElements((els) => [...els, newEl]);
    setSelectedIds([newEl.id]);
    setActiveTool('select');
  }, [elements.length, updateActivePageElements]);

  const commitPenPath = useCallback(() => {
    if (penPoints.length < 2) {
      setPenPoints([]);
      return;
    }
    const minX = Math.min(...penPoints.map((p) => p.x));
    const minY = Math.min(...penPoints.map((p) => p.y));
    const maxX = Math.max(...penPoints.map((p) => p.x));
    const maxY = Math.max(...penPoints.map((p) => p.y));
    const w = Math.max(24, maxX - minX);
    const h = Math.max(24, maxY - minY);
    const d = penPoints
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${Math.round(p.x - minX)} ${Math.round(p.y - minY)}`)
      .join(' ');
    addElementToCanvas('path', { x: minX, y: minY, w, h, svgPath: d, borderColor: '#1E293B', borderWidth: 2 });
    setPenPoints([]);
    setActiveTool('select');
  }, [penPoints, addElementToCanvas]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0 || isLocked) return;
    updateActivePageElements((els) => els.filter((el) => !selectedIds.includes(el.id)));
    setSelectedIds([]);
  }, [selectedIds, isLocked, updateActivePageElements]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.length === 0 || isLocked) return;
    const copies = selectedElements.map((el) => ({
      ...el,
      id: uid(el.type),
      name: `${el.name} Copy`,
      x: el.x + 24,
      y: el.y + 24
    }));
    updateActivePageElements((els) => [...els, ...copies]);
    setSelectedIds(copies.map((c) => c.id));
  }, [selectedIds.length, selectedElements, isLocked, updateActivePageElements]);

  const handleCutSelected = useCallback(() => {
    if (selectedElements.length === 0 || isLocked) return;
    setClipboard(selectedElements.map((el) => ({ ...el })));
    handleDeleteSelected();
  }, [selectedElements, isLocked, handleDeleteSelected]);

  const handlePaste = useCallback(() => {
    if (clipboard.length === 0 || isLocked) return;
    const pasted = clipboard.map((el) => ({
      ...el,
      id: uid(el.type),
      name: `${el.name} Copy`,
      x: el.x + 28,
      y: el.y + 28
    }));
    updateActivePageElements((els) => [...els, ...pasted]);
    setSelectedIds(pasted.map((p) => p.id));
  }, [clipboard, isLocked, updateActivePageElements]);

  const handleGroupSelected = useCallback(() => {
    if (selectedIds.length < 2 || isLocked) return;
    const groupId = uid('grp');
    updateActivePageElements((els) =>
      els.map((el) => (selectedIds.includes(el.id) ? { ...el, groupId } : el))
    );
  }, [selectedIds, isLocked, updateActivePageElements]);

  const handleUngroupSelected = useCallback(() => {
    if (selectedIds.length === 0 || isLocked) return;
    const targetGroups = new Set(selectedElements.map((e) => e.groupId).filter(Boolean));
    if (targetGroups.size === 0) return;
    updateActivePageElements((els) =>
      els.map((el) => (targetGroups.has(el.groupId) ? { ...el, groupId: null } : el))
    );
  }, [selectedIds.length, selectedElements, isLocked, updateActivePageElements]);

  const handleCreateMasterComponent = useCallback(() => {
    if (!primarySelected) return;
    const compId = uid('comp');
    const comp = { ...primarySelected, id: compId, name: `${primarySelected.name} Master` };
    commitDoc((prev) => ({
      ...prev,
      components: [...(prev.components || []), comp],
      pages: prev.pages.map((p) =>
        p.id === prev.activePageId
          ? {
              ...p,
              elements: p.elements.map((el) =>
                el.id === primarySelected.id ? { ...el, componentId: compId } : el
              )
            }
          : p
      )
    }));
  }, [primarySelected, commitDoc]);

  const handleInsertComponentInstance = useCallback((comp) => {
    addElementToCanvas(comp.type, {
      ...comp,
      id: uid(comp.type),
      name: `${comp.name} Instance`,
      componentId: comp.id,
      x: 140,
      y: 120
    });
  }, [addElementToCanvas]);

  const handleAgentGenerate = useCallback((presetId, promptText = '') => {
    if (presetId === 'landing') {
      const f = createDefaultElement('frame', { x: 40, y: 40, w: 1200, h: 760, name: 'Desktop Landing' });
      const nav = createDefaultElement('navbar', { x: 80, y: 64, w: 1120, h: 64, name: 'Top Navbar' });
      const hero = createDefaultElement('text', { x: 120, y: 180, w: 620, h: 90, fontSize: 38, fontWeight: '700', text: 'Design Faster with STACK QUEUE Studio', name: 'Hero Headline' });
      const cta = createDefaultElement('button', { x: 120, y: 300, w: 180, h: 48, text: 'Get Started Free', name: 'Hero CTA' });
      const c1 = createDefaultElement('card', { x: 120, y: 400, w: 320, h: 220, name: 'Feature Card 1' });
      const c2 = createDefaultElement('card', { x: 470, y: 400, w: 320, h: 220, name: 'Feature Card 2' });
      updateActivePageElements((els) => [...els, f, nav, hero, cta, c1, c2]);
    } else if (presetId === 'mobile_login') {
      const f = createDefaultElement('frame', { x: 100, y: 40, w: 390, h: 844, name: 'Mobile Login' });
      const title = createDefaultElement('text', { x: 132, y: 140, w: 326, h: 44, fontSize: 26, fontWeight: '700', text: 'Welcome Back', name: 'Login Title' });
      const email = createDefaultElement('input', { x: 132, y: 220, w: 326, h: 48, text: 'student@stackqueue.in', name: 'Email Input' });
      const pass = createDefaultElement('input', { x: 132, y: 284, w: 326, h: 48, text: '••••••••••', name: 'Password Input' });
      const btn = createDefaultElement('button', { x: 132, y: 360, w: 326, h: 48, text: 'Sign In', name: 'Login Button' });
      updateActivePageElements((els) => [...els, f, title, email, pass, btn]);
    } else if (presetId === 'dashboard') {
      const f = createDefaultElement('frame', { x: 40, y: 40, w: 1200, h: 760, name: 'Dashboard Frame' });
      const side = createDefaultElement('container', { x: 40, y: 40, w: 240, h: 760, bg: '#F8FAFC', name: 'Sidebar' });
      const m1 = createDefaultElement('card', { x: 320, y: 100, w: 260, h: 140, text: 'Active Users\n\n1,240', name: 'Metric 1' });
      const m2 = createDefaultElement('card', { x: 610, y: 100, w: 260, h: 140, text: 'Completion\n\n94.2%', name: 'Metric 2' });
      updateActivePageElements((els) => [...els, f, side, m1, m2]);
    } else {
      const f = createDefaultElement('frame', { x: 80, y: 60, w: 960, h: 600, name: promptText.slice(0, 28) });
      const h = createDefaultElement('text', { x: 120, y: 110, w: 600, h: 52, fontSize: 28, text: promptText, name: 'Generated Heading' });
      const card = createDefaultElement('card', { x: 120, y: 190, w: 420, h: 240, text: `${promptText}\n\nEditable component generated by SQ Design Assistant.`, name: 'Generated Card' });
      updateActivePageElements((els) => [...els, f, h, card]);
    }
  }, [updateActivePageElements]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || editingTextId) return;

      if (e.code === 'Space') {
        setSpacePressed(true);
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveSnapshot('Saved Checkpoint');
        handleSaveDraft();
      } else if (mod && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelectedIds(elements.map((el) => el.id));
      } else if (mod && e.key.toLowerCase() === 'c') {
        if (selectedElements.length > 0) {
          e.preventDefault();
          setClipboard(selectedElements.map((el) => ({ ...el })));
        }
      } else if (mod && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        handleCutSelected();
      } else if (mod && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handlePaste();
      } else if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
      } else if (mod && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.shiftKey) handleUngroupSelected();
        else handleGroupSelected();
      } else if (mod && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)));
      } else if (mod && e.key === '-') {
        e.preventDefault();
        setZoom((z) => Math.max(0.25, +(z - 0.1).toFixed(2)));
      } else if (mod && e.key === '0') {
        e.preventDefault();
        setZoom(0.75);
        setPan({ x: 80, y: 60 });
      } else if (e.key === 'Enter' && activeTool === 'pen') {
        e.preventDefault();
        commitPenPath();
      } else if (e.key === 'Escape') {
        setPenPoints([]);
        setContextMenu(null);
        setActiveTool('select');
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && selectedIds.length > 0 && !isLocked) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateActivePageElements((els) =>
          els.map((el) => (selectedIds.includes(el.id) && !el.locked ? { ...el, x: el.x + dx, y: el.y + dy } : el))
        );
      } else if (!mod) {
        const k = e.key.toLowerCase();
        if (k === 'v') setActiveTool('select');
        else if (k === 'h') setActiveTool('hand');
        else if (k === 'f') setActiveTool('frame');
        else if (k === 'r') setActiveTool('rect');
        else if (k === 't') setActiveTool('text');
        else if (k === 'p') setActiveTool('pen');
        else if (k === 'o') setActiveTool('ellipse');
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'Space') setSpacePressed(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    editingTextId, handleUndo, handleRedo, handleSaveSnapshot, handleSaveDraft, elements,
    selectedElements, handleCutSelected, handlePaste, handleDuplicateSelected, handleGroupSelected,
    handleUngroupSelected, activeTool, commitPenPath, selectedIds, handleDeleteSelected,
    isLocked, updateActivePageElements
  ]);

  // Pointer drag/draw/resize/rotate/pan
  useEffect(() => {
    const onPointerMove = (e) => {
      const sess = dragSessionRef.current;
      if (!sess) return;

      if (sess.mode === 'pan') {
        setPan({
          x: sess.startPan.x + (e.clientX - sess.startClientX),
          y: sess.startPan.y + (e.clientY - sess.startClientY)
        });
        return;
      }

      if (sess.mode === 'draw') {
        const rect = canvasViewportRef.current?.getBoundingClientRect();
        if (!rect) return;
        const curX = Math.round((e.clientX - rect.left - pan.x) / zoom);
        const curY = Math.round((e.clientY - rect.top - pan.y) / zoom);
        setDrawBox({
          x: Math.min(sess.startCanvasX, curX),
          y: Math.min(sess.startCanvasY, curY),
          w: Math.abs(curX - sess.startCanvasX),
          h: Math.abs(curY - sess.startCanvasY),
          tool: sess.tool
        });
        return;
      }

      const dx = (e.clientX - sess.startClientX) / zoom;
      const dy = (e.clientY - sess.startClientY) / zoom;

      if (sess.mode === 'move') {
        let snapDx = dx;
        let snapDy = dy;
        let guideX = null;
        let guideY = null;

        if (sess.primaryStart && sess.otherBounds.length > 0) {
          const targetX = sess.primaryStart.x + dx;
          const targetY = sess.primaryStart.y + dy;
          const targetCx = targetX + sess.primaryStart.w / 2;
          const targetCy = targetY + sess.primaryStart.h / 2;
          for (const ob of sess.otherBounds) {
            if (Math.abs(targetX - ob.x) < 6) { snapDx = ob.x - sess.primaryStart.x; guideX = ob.x; }
            else if (Math.abs(targetCx - ob.cx) < 6) { snapDx = ob.cx - sess.primaryStart.w / 2 - sess.primaryStart.x; guideX = ob.cx; }
            if (Math.abs(targetY - ob.y) < 6) { snapDy = ob.y - sess.primaryStart.y; guideY = ob.y; }
            else if (Math.abs(targetCy - ob.cy) < 6) { snapDy = ob.cy - sess.primaryStart.h / 2 - sess.primaryStart.y; guideY = ob.cy; }
          }
        }
        setSnapGuides({ x: guideX, y: guideY });

        setStudioDoc((prev) => ({
          ...prev,
          pages: prev.pages.map((p) =>
            p.id === prev.activePageId
              ? {
                  ...p,
                  elements: p.elements.map((el) => {
                    const orig = sess.initialMap[el.id];
                    if (!orig || el.locked) return el;
                    return { ...el, x: Math.round(orig.x + snapDx), y: Math.round(orig.y + snapDy) };
                  })
                }
              : p
          )
        }));
      } else if (sess.mode === 'resize') {
        const orig = sess.orig;
        let { x, y, w, h } = orig;
        const dir = sess.dir;
        if (dir.includes('e')) w = Math.max(16, Math.round(orig.w + dx));
        if (dir.includes('s')) h = Math.max(8, Math.round(orig.h + dy));
        if (dir.includes('w')) {
          const nw = Math.max(16, Math.round(orig.w - dx));
          x = Math.round(orig.x + (orig.w - nw));
          w = nw;
        }
        if (dir.includes('n')) {
          const nh = Math.max(8, Math.round(orig.h - dy));
          y = Math.round(orig.y + (orig.h - nh));
          h = nh;
        }
        setStudioDoc((prev) => ({
          ...prev,
          pages: prev.pages.map((p) =>
            p.id === prev.activePageId
              ? { ...p, elements: p.elements.map((el) => (el.id === orig.id ? { ...el, x, y, w, h } : el)) }
              : p
          )
        }));
      } else if (sess.mode === 'rotate') {
        const angleRad = Math.atan2(e.clientY - sess.centerClientY, e.clientX - sess.centerClientX);
        const deg = Math.round((angleRad * 180) / Math.PI + 90);
        setStudioDoc((prev) => ({
          ...prev,
          pages: prev.pages.map((p) =>
            p.id === prev.activePageId
              ? { ...p, elements: p.elements.map((el) => (el.id === sess.elId ? { ...el, rotation: deg } : el)) }
              : p
          )
        }));
      }
    };

    const onPointerUp = () => {
      const sess = dragSessionRef.current;
      if (!sess) return;
      if (sess.mode === 'draw' && drawBox) {
        if (drawBox.w > 12 && drawBox.h > 8) {
          addElementToCanvas(drawBox.tool, { x: drawBox.x, y: drawBox.y, w: drawBox.w, h: drawBox.h });
        } else {
          addElementToCanvas(drawBox.tool, { x: drawBox.x, y: drawBox.y });
        }
        setDrawBox(null);
      } else if (sess.mode !== 'pan' && sess.snapshotBefore) {
        setHistory((h) => [...h.slice(-49), sess.snapshotBefore]);
        setFuture([]);
        setSaveState('unsaved');
      }
      setSnapGuides({ x: null, y: null });
      dragSessionRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [zoom, pan, drawBox, addElementToCanvas]);

  const handleCanvasPointerDown = (e) => {
    setContextMenu(null);
    if (e.target !== e.currentTarget) return;

    if (activeTool === 'hand' || spacePressed || e.button === 1) {
      dragSessionRef.current = {
        mode: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPan: { ...pan }
      };
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const canvasX = Math.round((e.clientX - rect.left - pan.x) / zoom);
    const canvasY = Math.round((e.clientY - rect.top - pan.y) / zoom);

    if (activeTool === 'pen' && !isLocked) {
      setPenPoints((pts) => [...pts, { x: canvasX, y: canvasY }]);
      return;
    }

    if (activeTool === 'text' && !isLocked) {
      addElementToCanvas('text', { x: canvasX, y: canvasY });
      return;
    }

    if (['frame', 'rect', 'ellipse', 'line', 'polygon'].includes(activeTool) && !isLocked) {
      dragSessionRef.current = {
        mode: 'draw',
        tool: activeTool,
        startCanvasX: canvasX,
        startCanvasY: canvasY
      };
      setDrawBox({ x: canvasX, y: canvasY, w: 0, h: 0, tool: activeTool });
      return;
    }

    setSelectedIds([]);
    setEditingTextId(null);
  };

  const handleElementPointerDown = (e, el) => {
    e.stopPropagation();
    setContextMenu(null);
    if (activeTool === 'hand' || spacePressed) return;

    let nextSelected = selectedIds;
    if (e.shiftKey) {
      nextSelected = selectedIds.includes(el.id)
        ? selectedIds.filter((id) => id !== el.id)
        : [...selectedIds, el.id];
    } else if (!selectedIds.includes(el.id)) {
      if (el.groupId) {
        nextSelected = elements.filter((item) => item.groupId === el.groupId).map((item) => item.id);
      } else {
        nextSelected = [el.id];
      }
    }
    setSelectedIds(nextSelected);

    if (isLocked || el.locked) return;

    const initialMap = {};
    elements.forEach((item) => {
      if (nextSelected.includes(item.id)) initialMap[item.id] = { x: item.x, y: item.y, w: item.w, h: item.h };
    });

    const otherBounds = elements
      .filter((item) => !nextSelected.includes(item.id) && item.visible)
      .map((item) => ({ x: item.x, y: item.y, cx: item.x + item.w / 2, cy: item.y + item.h / 2 }));

    dragSessionRef.current = {
      mode: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialMap,
      primaryStart: { x: el.x, y: el.y, w: el.w, h: el.h },
      otherBounds,
      snapshotBefore: studioDoc
    };
  };

  const startResize = (e, el, dir) => {
    e.stopPropagation();
    if (isLocked || el.locked) return;
    dragSessionRef.current = {
      mode: 'resize',
      dir,
      startClientX: e.clientX,
      startClientY: e.clientY,
      orig: { ...el },
      snapshotBefore: studioDoc
    };
  };

  const startRotate = (e, el) => {
    e.stopPropagation();
    if (isLocked || el.locked) return;
    const node = e.currentTarget.parentElement;
    const rect = node.getBoundingClientRect();
    dragSessionRef.current = {
      mode: 'rotate',
      elId: el.id,
      centerClientX: rect.left + rect.width / 2,
      centerClientY: rect.top + rect.height / 2,
      snapshotBefore: studioDoc
    };
  };

  const updateSelectedProp = (patch) => {
    if (selectedIds.length === 0 || isLocked) return;
    updateActivePageElements((els) =>
      els.map((el) => {
        if (selectedIds.includes(el.id)) return { ...el, ...patch };
        // Master-instance component synchronization
        if (primarySelected?.componentId && el.componentId === primarySelected.componentId) {
          return { ...el, bg: patch.bg ?? el.bg, textColor: patch.textColor ?? el.textColor, borderRadius: patch.borderRadius ?? el.borderRadius };
        }
        return el;
      })
    );
  };

  const handleExport = async (format) => {
    setShowExportMenu(false);
    const safeName = (studioDoc.projectName || 'sq-design').replace(/[^a-z0-9-_]+/gi, '_');
    if (format === 'png') {
      const url = renderPageToDataUrl(activePage, 'image/png');
      if (url) downloadDataUrl(url, `${safeName}.png`);
    } else if (format === 'jpg') {
      const url = renderPageToDataUrl(activePage, 'image/jpeg');
      if (url) downloadDataUrl(url, `${safeName}.jpg`);
    } else if (format === 'svg') {
      exportDesignAsSvg(activePage, studioDoc.projectName);
    } else if (format === 'pdf') {
      await exportDesignAsPdf(activePage, studioDoc.projectName);
    } else if (format === 'json') {
      exportDesignAsJson(studioDoc, studioDoc.projectName);
    }
  };

  const handleFileAction = (action) => {
    if (action === 'new') {
      const pid = uid('page');
      commitDoc({
        version: 3,
        projectName: 'Untitled Design',
        pages: [{ id: pid, name: 'Page 1', background: '#F8FAFC', elements: [] }],
        activePageId: pid,
        components: [],
        versions: studioDoc.versions || []
      });
      setSelectedIds([]);
    } else if (action === 'duplicate') {
      commitDoc((prev) => ({ ...prev, projectName: `${prev.projectName} Copy` }));
    } else if (action === 'save') {
      handleSaveSnapshot('Manual Save');
      handleSaveDraft();
    } else if (action === 'import') {
      importJsonRef.current?.click();
    }
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const doc = parsed.studioDocument || parsed;
        if (doc && Array.isArray(doc.pages)) {
          commitDoc(doc);
        }
      } catch {
        setValidationError('Invalid .sqdesign.json file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSubmit = async () => {
    if (totalElementsCount === 0) {
      setValidationError('Your design canvas is empty. Add at least one Frame or UI element before submitting.');
      return;
    }
    setValidationError('');
    const previewUrl = renderPageToDataUrl(activePage, 'image/png') || '';
    const summaryText = `STACK QUEUE Design Studio Submission: ${studioDoc.projectName} (${studioDoc.pages.length} page(s), ${totalElementsCount} element(s)).`;
    await onSubmitEvaluation?.({
      studioDocument: studioDoc,
      textAnswer: summaryText,
      fileUrl: previewUrl
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white text-[#1E293B] select-none overflow-hidden">
      <input ref={importJsonRef} type="file" accept=".json" className="hidden" onChange={handleImportJson} />

      {/* PURE WHITE TOP TOOLBAR */}
      <header className="h-13 shrink-0 bg-white border-b border-[#E2E8F0] px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-[#1E293B] text-xs font-semibold transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2 pl-2 border-l border-[#E2E8F0]">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="hidden sm:block leading-tight">
              <div className="text-[11px] font-bold tracking-wide text-[#1E293B]">STACK QUEUE</div>
              <div className="text-[10px] font-medium text-[#64748B]">Design Studio</div>
            </div>
          </div>

          <input
            type="text"
            value={studioDoc.projectName}
            disabled={isLocked}
            onChange={(e) => commitDoc((prev) => ({ ...prev, projectName: e.target.value }), false)}
            className="ml-1 bg-[#F8FAFC] hover:bg-white focus:bg-white border border-[#E2E8F0] focus:border-blue-500 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#1E293B] outline-none w-40 sm:w-52 truncate"
            aria-label="Document Name"
          />
        </div>

        {/* Center Undo/Redo + Save Status + Mode */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-lg hover:bg-[#F8FAFC] text-[#1E293B] disabled:opacity-30"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            title="Redo (Ctrl+Shift+Z)"
            className="p-1.5 rounded-lg hover:bg-[#F8FAFC] text-[#1E293B] disabled:opacity-30"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={isLocked || saveState === 'saving'}
            title="Save (Ctrl+S)"
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-[11px] font-medium text-[#1E293B]"
          >
            <Save className="w-3.5 h-3.5 text-violet-600" />
            <span>
              {saveState === 'saving' ? 'Saving...' : saveState === 'saved' ? 'Saved' : saveState === 'error' ? 'Save Failed' : 'Unsaved'}
            </span>
          </button>

          {/* Zoom Controls */}
          <div className="hidden sm:flex items-center bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] px-1 py-0.5">
            <button type="button" onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.1).toFixed(2)))} className="p-1 text-[#64748B] hover:text-[#1E293B]" title="Zoom Out (Ctrl+-)">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => { setZoom(0.75); setPan({ x: 80, y: 60 }); }} className="px-1.5 text-[11px] font-semibold text-[#1E293B] min-w-[42px] text-center" title="Fit Workspace (Ctrl+0)">
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" onClick={() => setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)))} className="p-1 text-[#64748B] hover:text-[#1E293B]" title="Zoom In (Ctrl++)">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowBrief((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
              showBrief ? 'bg-violet-50 border-violet-300 text-violet-700' : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#1E293B] hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Brief</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-xs font-semibold text-[#1E293B] flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden md:inline">Preview</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-xs font-semibold text-[#1E293B] flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden md:inline">Export</span>
            </button>
            {showExportMenu && (
              <div className="absolute right-0 mt-1.5 w-40 bg-white border border-[#E2E8F0] rounded-xl shadow-xl py-1 z-50">
                {['png', 'jpg', 'svg', 'pdf', 'json'].map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => handleExport(fmt)}
                    className="w-full text-left px-3 py-1.5 text-xs text-[#1E293B] hover:bg-[#F8FAFC] uppercase font-medium"
                  >
                    Export {fmt}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(`${studioDoc.projectName} — ${studioDoc.pages.length} pages, ${totalElementsCount} layers`);
              setShareToast('Copied!');
              setTimeout(() => setShareToast(''), 2000);
            }}
            className="hidden lg:flex px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{shareToast || 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || isLocked}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 hover:opacity-95 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSubmitting ? 'Submitting...' : isLocked ? 'Submitted' : 'Submit'}</span>
          </button>
        </div>
      </header>

      {validationError && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2 flex items-center justify-between text-xs text-rose-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{validationError}</span>
          </div>
          <button type="button" onClick={() => setValidationError('')} className="text-rose-600 hover:text-rose-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT RAIL + PAGES/LAYERS/ASSETS PANEL */}
        <LeftRailAndPanel
          railTab={railTab}
          setRailTab={setRailTab}
          studioDoc={studioDoc}
          activePage={activePage}
          elements={elements}
          selectedIds={selectedIds}
          setSelectedIds={setSelectedIds}
          onUpdateProjectName={(name) => commitDoc((prev) => ({ ...prev, projectName: name }), false)}
          onAddPage={() => {
            const newId = uid('page');
            commitDoc((prev) => ({
              ...prev,
              pages: [...prev.pages, { id: newId, name: `Page ${prev.pages.length + 1}`, background: '#F8FAFC', elements: [] }],
              activePageId: newId
            }));
            setSelectedIds([]);
          }}
          onSelectPage={(id) => { setStudioDoc((prev) => ({ ...prev, activePageId: id })); setSelectedIds([]); }}
          onRenamePage={(id, name) => commitDoc((prev) => ({
            ...prev,
            pages: prev.pages.map((p) => (p.id === id ? { ...p, name } : p))
          }), false)}
          onDuplicatePage={(page) => {
            const newId = uid('page');
            commitDoc((prev) => ({
              ...prev,
              pages: [...prev.pages, { ...page, id: newId, name: `${page.name} Copy`, elements: page.elements.map((el) => ({ ...el, id: uid(el.type) })) }],
              activePageId: newId
            }));
          }}
          onDeletePage={(pageId) => {
            if (studioDoc.pages.length <= 1) return;
            commitDoc((prev) => {
              const rem = prev.pages.filter((p) => p.id !== pageId);
              return { ...prev, pages: rem, activePageId: prev.activePageId === pageId ? rem[0].id : prev.activePageId };
            });
          }}
          onReorderLayers={(fromIdx, toIdx) => {
            updateActivePageElements((els) => {
              const copy = [...els];
              const [moved] = copy.splice(fromIdx, 1);
              copy.splice(toIdx, 0, moved);
              return copy;
            });
          }}
          onToggleElementProp={(id, prop) => updateActivePageElements((els) => els.map((e) => (e.id === id ? { ...e, [prop]: !e[prop] } : e)))}
          onRenameElement={(id, name) => updateActivePageElements((els) => els.map((e) => (e.id === id ? { ...e, name } : e)), false)}
          onDeleteElement={(id) => { updateActivePageElements((els) => els.filter((e) => e.id !== id)); setSelectedIds((ids) => ids.filter((i) => i !== id)); }}
          onDuplicateSelected={handleDuplicateSelected}
          onGroupSelected={handleGroupSelected}
          onUngroupSelected={handleUngroupSelected}
          onAddElement={addElementToCanvas}
          onCreateMasterComponent={handleCreateMasterComponent}
          onInsertComponentInstance={handleInsertComponentInstance}
          onUpdateVariable={(varId, value) => {
            commitDoc((prev) => {
              const vars = (prev.variables || [
                { id: 'var_primary', name: 'Primary Brand', value: '#7C3AED', type: 'color' },
                { id: 'var_accent', name: 'Accent Pink', value: '#EC4899', type: 'color' },
                { id: 'var_surface', name: 'Card Surface', value: '#FFFFFF', type: 'color' },
                { id: 'var_text', name: 'Heading Text', value: '#1E293B', type: 'color' }
              ]).map((v) => (v.id === varId ? { ...v, value } : v));
              return { ...prev, variables: vars };
            });
          }}
          onAgentGenerate={handleAgentGenerate}
          onFileAction={handleFileAction}
        />

        {/* CENTER INFINITE WHITE WORKSPACE */}
        <main className="flex-1 relative overflow-hidden flex flex-col" style={{ backgroundColor: activePage?.background || '#F8FAFC' }}>
          {/* Sub-bar */}
          <div className="h-8 shrink-0 bg-white/95 border-b border-[#E2E8F0] px-3 flex items-center justify-between text-[11px] text-[#64748B]">
            <div className="flex items-center gap-3">
              <span>Page: <strong className="text-[#1E293B]">{activePage?.name}</strong></span>
              <span>Mode: <strong className="text-violet-700 capitalize">{editorMode}</strong></span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${wsStatus === 'connected' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-[#64748B]'}`}>
                {wsStatus === 'connected' ? 'Live Sync' : 'Local Sync'}
              </span>
              {activeTool === 'pen' && (
                <button type="button" onClick={commitPenPath} className="px-2 py-0.5 rounded bg-violet-600 text-white font-semibold">
                  Finish Path ({penPoints.length} pts)
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setShowGrid((g) => !g)} className={`px-2 py-0.5 rounded flex items-center gap-1 ${showGrid ? 'bg-violet-50 text-violet-700 font-semibold' : 'hover:text-[#1E293B]'}`}>
                <Grid className="w-3 h-3" /> Grid
              </button>
              <button type="button" onClick={() => setShowRulers((r) => !r)} className={`px-2 py-0.5 rounded flex items-center gap-1 ${showRulers ? 'bg-violet-50 text-violet-700 font-semibold' : 'hover:text-[#1E293B]'}`}>
                <Ruler className="w-3 h-3" /> Rulers
              </button>
            </div>
          </div>

          <div
            ref={canvasViewportRef}
            onPointerDown={handleCanvasPointerDown}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const elType = e.dataTransfer.getData('sq-element-type');
              if (!elType) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const cx = Math.round((e.clientX - rect.left - pan.x) / zoom);
              const cy = Math.round((e.clientY - rect.top - pan.y) / zoom);
              addElementToCanvas(elType, { x: cx, y: cy });
            }}
            onWheel={(e) => {
              if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                const delta = e.deltaY > 0 ? -0.08 : 0.08;
                setZoom((z) => Math.min(2, Math.max(0.25, +(z + delta).toFixed(2))));
              }
            }}
            className={`flex-1 relative overflow-hidden ${
              activeTool === 'hand' || spacePressed ? 'cursor-grab active:cursor-grabbing' : activeTool === 'pen' ? 'cursor-crosshair' : 'cursor-default'
            }`}
            style={{
              backgroundColor: activePage?.background || '#F8FAFC',
              backgroundImage: showGrid ? 'radial-gradient(#CBD5E1 1px, transparent 1px)' : 'none',
              backgroundSize: `${Math.max(12, 24 * zoom)}px ${Math.max(12, 24 * zoom)}px`,
              backgroundPosition: `${pan.x}px ${pan.y}px`
            }}
          >
            {/* White-Theme Rulers */}
            {showRulers && (
              <>
                <div className="absolute top-0 left-5 right-0 h-5 bg-white/95 border-b border-[#E2E8F0] z-20 pointer-events-none flex items-end overflow-hidden">
                  {Array.from({ length: 30 }).map((_, i) => (
                    <div key={i} style={{ left: `${pan.x + i * 100 * zoom}px` }} className="absolute bottom-0 text-[9px] text-[#64748B] border-l border-[#CBD5E1] pl-1 h-3">
                      {i * 100}
                    </div>
                  ))}
                </div>
                <div className="absolute top-5 left-0 bottom-0 w-5 bg-white/95 border-r border-[#E2E8F0] z-20 pointer-events-none overflow-hidden">
                  {Array.from({ length: 24 }).map((_, i) => (
                    <div key={i} style={{ top: `${pan.y + i * 100 * zoom}px` }} className="absolute left-0 text-[9px] text-[#64748B] border-t border-[#CBD5E1] pt-0.5 w-full text-center">
                      {i * 100}
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Transformed Canvas Layer */}
            <div className="absolute top-0 left-0 origin-top-left pointer-events-none" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
              {snapGuides.x !== null && <div className="absolute top-[-2000px] bottom-[-2000px] w-px bg-pink-500 z-40" style={{ left: snapGuides.x }} />}
              {snapGuides.y !== null && <div className="absolute left-[-2000px] right-[-2000px] h-px bg-pink-500 z-40" style={{ top: snapGuides.y }} />}

              {/* Live Pen Vector Preview */}
              {penPoints.length > 0 && (
                <svg className="absolute top-0 left-0 overflow-visible z-40 pointer-events-none" width="1" height="1">
                  <path
                    d={penPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="2"
                  />
                  {penPoints.map((p, i) => (
                    <circle key={i} cx={p.x} cy={p.y} r="4" fill="#FFFFFF" stroke="#3B82F6" strokeWidth="2" />
                  ))}
                </svg>
              )}

              {/* Live Drag-to-Draw Box */}
              {drawBox && drawBox.w > 2 && (
                <div
                  className="absolute border-2 border-blue-500 bg-blue-500/10 pointer-events-none z-40"
                  style={{ left: drawBox.x, top: drawBox.y, width: drawBox.w, height: drawBox.h, borderRadius: drawBox.tool === 'ellipse' ? '9999px' : '4px' }}
                />
              )}

              {/* Canvas Elements */}
              {elements.map((el) => {
                if (!el.visible) return null;
                const isSelected = selectedIds.includes(el.id);
                const isSingleSelected = isSelected && selectedIds.length === 1;

                return (
                  <div
                    key={el.id}
                    onPointerDown={(e) => handleElementPointerDown(e, el)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!selectedIds.includes(el.id)) setSelectedIds([el.id]);
                      setContextMenu({ x: e.clientX, y: e.clientY, el });
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (!isLocked && !el.locked && ['text', 'button', 'input', 'card', 'navbar'].includes(el.type)) {
                        setEditingTextId(el.id);
                      }
                    }}
                    className={`absolute pointer-events-auto ${isSelected ? 'ring-2 ring-blue-500' : 'hover:ring-1 hover:ring-blue-400/70'}`}
                    style={{
                      left: el.x,
                      top: el.y,
                      width: el.w,
                      height: el.h,
                      transform: `rotate(${el.rotation || 0}deg)`,
                      opacity: el.opacity ?? 1,
                      backgroundColor: el.type === 'polygon' || el.type === 'path' ? 'transparent' : el.bg,
                      color: el.textColor,
                      borderColor: el.type === 'polygon' || el.type === 'path' ? 'transparent' : el.borderColor,
                      borderWidth: el.type === 'polygon' || el.type === 'path' ? 0 : (el.borderWidth ? `${el.borderWidth}px` : 0),
                      borderStyle: el.borderWidth ? 'solid' : 'none',
                      borderRadius: el.type === 'ellipse' ? '9999px' : `${el.borderRadius || 0}px`,
                      boxShadow: SHADOW_MAP[el.shadow] || 'none',
                      padding: el.padding ? `${el.padding}px` : undefined,
                      fontFamily: el.fontFamily,
                      fontSize: `${el.fontSize || 14}px`,
                      fontWeight: el.fontWeight || '500',
                      textAlign: el.textAlign || 'left',
                      lineHeight: el.lineHeight || 1.4,
                      letterSpacing: el.letterSpacing ? `${el.letterSpacing}px` : undefined,
                      display: 'flex',
                      flexDirection: el.flexDirection || 'column',
                      gap: el.gap ? `${el.gap}px` : undefined,
                      alignItems: el.type === 'button' ? 'center' : undefined,
                      justifyContent: el.type === 'button' || el.type === 'navbar' || el.type === 'input' ? 'center' : 'flex-start',
                      overflow: el.type === 'frame' ? 'visible' : 'hidden'
                    }}
                  >
                    {el.type === 'frame' && (
                      <div className="absolute -top-6 left-0 text-[11px] font-semibold text-[#64748B] whitespace-nowrap pointer-events-none">
                        {el.name} ({el.w}×{el.h})
                      </div>
                    )}

                    {el.type === 'polygon' && (
                      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full pointer-events-none">
                        <polygon points="50,5 95,95 5,95" fill={el.bg || '#DBEAFE'} stroke={el.borderColor || '#3B82F6'} strokeWidth={el.borderWidth || 2} />
                      </svg>
                    )}

                    {el.type === 'path' && el.svgPath && (
                      <svg className="w-full h-full overflow-visible pointer-events-none">
                        <path d={el.svgPath} fill="none" stroke={el.borderColor || '#1E293B'} strokeWidth={el.borderWidth || 2} strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}

                    {el.type === 'image' && el.src ? (
                      <img src={el.src} alt={el.name} className="w-full h-full object-cover pointer-events-none" />
                    ) : editingTextId === el.id ? (
                      <textarea
                        autoFocus
                        value={el.text || ''}
                        onChange={(e) =>
                          updateActivePageElements((els) =>
                            els.map((item) => (item.id === el.id ? { ...item, text: e.target.value } : item)), false
                          )
                        }
                        onBlur={() => setEditingTextId(null)}
                        className="w-full h-full bg-transparent outline-none resize-none text-inherit font-inherit"
                      />
                    ) : (
                      el.text && <div className="w-full whitespace-pre-wrap break-words pointer-events-none">{el.text}</div>
                    )}

                    {/* Blue Selection Resize & Rotate Handles */}
                    {isSingleSelected && !el.locked && !isLocked && (
                      <>
                        <div
                          onPointerDown={(e) => startRotate(e, el)}
                          className="absolute -top-7 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border-2 border-blue-500 shadow flex items-center justify-center cursor-grab"
                          title="Rotate"
                        >
                          <RotateCw className="w-3 h-3 text-blue-600" />
                        </div>
                        {[
                          { dir: 'nw', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                          { dir: 'n', cls: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                          { dir: 'ne', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                          { dir: 'e', cls: 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize' },
                          { dir: 'se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
                          { dir: 's', cls: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                          { dir: 'sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                          { dir: 'w', cls: 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize' }
                        ].map((h) => (
                          <div
                            key={h.dir}
                            onPointerDown={(e) => startResize(e, el, h.dir)}
                            className={`absolute w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-sm ${h.cls}`}
                          />
                        ))}
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {elements.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="bg-white/95 border border-[#E2E8F0] rounded-2xl p-6 text-center max-w-sm shadow-lg">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center mx-auto mb-3">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-sm font-bold text-[#1E293B]">STACK QUEUE Design Studio</h3>
                  <p className="text-xs text-[#64748B] mt-1">
                    Pick a Frame, Rectangle, Pen, or Text tool from the bottom toolbar, or use Assets & SQ Design Assistant on the left.
                  </p>
                </div>
              </div>
            )}

            {/* PURE WHITE FLOATING BOTTOM TOOLBAR */}
            <BottomFloatingToolbar
              activeTool={activeTool}
              setActiveTool={setActiveTool}
              shapeSubmenuOpen={shapeSubmenuOpen}
              setShapeSubmenuOpen={setShapeSubmenuOpen}
              selectedShapeType={selectedShapeType}
              setSelectedShapeType={setSelectedShapeType}
              onOpenResources={() => setRailTab('assets')}
              devMode={devMode}
              setDevMode={setDevMode}
              onCreateComponent={handleCreateMasterComponent}
            />
          </div>
        </main>

        {/* RIGHT WHITE PROPERTIES & PROTOTYPE INSPECTOR */}
        <RightInspectorPanel
          editorMode={editorMode}
          setEditorMode={setEditorMode}
          devMode={devMode}
          primarySelected={primarySelected}
          selectedIds={selectedIds}
          activePage={activePage}
          studioDoc={studioDoc}
          versions={studioDoc.versions || []}
          submissionFeedback={submissionFeedback}
          onUpdateSelectedProp={updateSelectedProp}
          onDuplicateSelected={handleDuplicateSelected}
          onDeleteSelected={handleDeleteSelected}
          onUpdatePageBackground={(bg) =>
            commitDoc((prev) => ({
              ...prev,
              pages: prev.pages.map((p) => (p.id === activePage?.id ? { ...p, background: bg } : p))
            }))
          }
          onExport={handleExport}
          onRestoreVersion={(v) => {
            if (!v?.pages) return;
            commitDoc((prev) => ({ ...prev, pages: JSON.parse(JSON.stringify(v.pages)), activePageId: v.pages[0]?.id }));
          }}
          onSaveSnapshot={() => handleSaveSnapshot(`Snapshot ${(studioDoc.versions?.length || 0) + 1}`)}
          onOpenPreview={() => setShowPreview(true)}
        />
      </div>

      {/* RIGHT-CLICK CONTEXT MENU */}
      {contextMenu && (
        <div
          className="fixed z-50 w-48 bg-white border border-[#E2E8F0] rounded-xl shadow-xl py-1 text-xs text-[#1E293B]"
          style={{ left: Math.min(contextMenu.x, window.innerWidth - 200), top: Math.min(contextMenu.y, window.innerHeight - 260) }}
          onMouseLeave={() => setContextMenu(null)}
        >
          <button type="button" onClick={() => { setClipboard(selectedElements); setContextMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-[#F8FAFC] flex items-center gap-2"><Copy className="w-3.5 h-3.5" /> Copy (Ctrl+C)</button>
          <button type="button" onClick={() => { handleCutSelected(); setContextMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-[#F8FAFC] flex items-center gap-2"><Scissors className="w-3.5 h-3.5" /> Cut (Ctrl+X)</button>
          <button type="button" onClick={() => { handlePaste(); setContextMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-[#F8FAFC] flex items-center gap-2"><ClipboardPaste className="w-3.5 h-3.5" /> Paste (Ctrl+V)</button>
          <button type="button" onClick={() => { handleDuplicateSelected(); setContextMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-[#F8FAFC] flex items-center gap-2"><Layers className="w-3.5 h-3.5" /> Duplicate (Ctrl+D)</button>
          <div className="my-1 border-t border-[#E2E8F0]" />
          <button type="button" onClick={() => { handleGroupSelected(); setContextMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-[#F8FAFC] flex items-center gap-2"><Group className="w-3.5 h-3.5" /> Group (Ctrl+G)</button>
          <button type="button" onClick={() => { handleUngroupSelected(); setContextMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-[#F8FAFC] flex items-center gap-2"><Ungroup className="w-3.5 h-3.5" /> Ungroup</button>
          <button type="button" onClick={() => { handleCreateMasterComponent(); setContextMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-[#F8FAFC] flex items-center gap-2"><Component className="w-3.5 h-3.5" /> Create Component</button>
          <div className="my-1 border-t border-[#E2E8F0]" />
          <button type="button" onClick={() => { handleDeleteSelected(); setContextMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-rose-50 text-rose-600 flex items-center gap-2"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
        </div>
      )}

      {/* ASSIGNMENT BRIEF DRAWER */}
      {showBrief && (
        <div className="fixed inset-y-13 right-0 w-96 bg-white border-l border-[#E2E8F0] shadow-2xl z-40 p-5 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-violet-600" /> Assignment Brief
            </h3>
            <button type="button" onClick={() => setShowBrief(false)} className="text-[#64748B] hover:text-[#1E293B]">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="text-xs text-[#1E293B] whitespace-pre-wrap leading-relaxed">
            {task?.description || task?.problemStatement || 'Design a clean, responsive UI/UX deliverable using frames, typography, and reusable components.'}
          </div>
          {Array.isArray(task?.deliverables) && task.deliverables.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase text-violet-700">Expected Deliverables</div>
              <ul className="space-y-1 text-xs text-[#1E293B]">
                {task.deliverables.map((d, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* INTERACTIVE PROTOTYPE & PREVIEW MODAL */}
      {showPreview && (
        <div className="fixed inset-0 z-50 bg-[#F8FAFC] flex flex-col">
          <div className="h-14 bg-white border-b border-[#E2E8F0] px-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-[#1E293B]">Interactive Prototype Preview</span>
              <select
                value={activePage?.id}
                onChange={(e) => setStudioDoc((prev) => ({ ...prev, activePageId: e.target.value }))}
                className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1 text-xs text-[#1E293B]"
              >
                {studioDoc.pages.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              {[
                { id: 'desktop', icon: Monitor, label: 'Desktop' },
                { id: 'tablet', icon: Tablet, label: 'Tablet' },
                { id: 'mobile', icon: Smartphone, label: 'Mobile' }
              ].map((d) => {
                const Icon = d.icon;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setPreviewDevice(d.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                      previewDevice === d.id ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white' : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {d.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="ml-3 px-3 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-slate-200 border border-[#E2E8F0] text-xs font-semibold text-[#1E293B]"
              >
                Close Preview
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto flex items-start justify-center p-8">
            <div
              key={activePage?.id}
              className={`bg-white rounded-xl shadow-xl overflow-auto relative border border-[#E2E8F0] transition-all duration-300 ${
                previewTransition === 'slide-left' ? 'animate-fadeIn' : ''
              }`}
              style={{
                width: previewDevice === 'desktop' ? 1280 : previewDevice === 'tablet' ? 768 : 390,
                minHeight: 720
              }}
            >
              {elements.filter((el) => el.visible).map((el) => {
                const hasProtoLink = Boolean(el.prototype?.targetPageId);
                return (
                  <div
                    key={el.id}
                    onClick={() => {
                      if (hasProtoLink) {
                        setPreviewTransition(el.prototype.transition || 'dissolve');
                        setStudioDoc((prev) => ({ ...prev, activePageId: el.prototype.targetPageId }));
                      }
                    }}
                    className={hasProtoLink ? 'cursor-pointer hover:ring-2 hover:ring-violet-500 transition' : ''}
                    style={{
                      position: 'absolute',
                      left: el.x,
                      top: el.y,
                      width: el.w,
                      height: el.h,
                      transform: `rotate(${el.rotation || 0}deg)`,
                      opacity: el.opacity ?? 1,
                      backgroundColor: el.type === 'polygon' || el.type === 'path' ? 'transparent' : el.bg,
                      color: el.textColor,
                      borderColor: el.borderColor,
                      borderWidth: el.type === 'polygon' || el.type === 'path' ? 0 : (el.borderWidth ? `${el.borderWidth}px` : 0),
                      borderStyle: el.borderWidth ? 'solid' : 'none',
                      borderRadius: el.type === 'ellipse' ? '9999px' : `${el.borderRadius || 0}px`,
                      boxShadow: SHADOW_MAP[el.shadow] || 'none',
                      padding: el.padding ? `${el.padding}px` : undefined,
                      fontFamily: el.fontFamily,
                      fontSize: `${el.fontSize || 14}px`,
                      fontWeight: el.fontWeight || '500',
                      textAlign: el.textAlign || 'left',
                      lineHeight: el.lineHeight || 1.4,
                      display: 'flex',
                      flexDirection: el.flexDirection || 'column',
                      alignItems: el.type === 'button' ? 'center' : undefined,
                      justifyContent: el.type === 'button' || el.type === 'navbar' || el.type === 'input' ? 'center' : 'flex-start'
                    }}
                  >
                    {el.type === 'polygon' && (
                      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                        <polygon points="50,5 95,95 5,95" fill={el.bg || '#DBEAFE'} stroke={el.borderColor || '#3B82F6'} strokeWidth={el.borderWidth || 2} />
                      </svg>
                    )}
                    {el.type === 'path' && el.svgPath && (
                      <svg className="w-full h-full overflow-visible">
                        <path d={el.svgPath} fill="none" stroke={el.borderColor || '#1E293B'} strokeWidth={el.borderWidth || 2} />
                      </svg>
                    )}
                    {el.type === 'image' && el.src ? (
                      <img src={el.src} alt={el.name} className="w-full h-full object-cover" />
                    ) : (
                      el.text && <div className="w-full whitespace-pre-wrap">{el.text}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
