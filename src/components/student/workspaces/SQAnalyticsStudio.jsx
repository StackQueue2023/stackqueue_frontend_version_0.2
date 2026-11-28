import React, { useState, useMemo, useRef } from 'react';
import {
  ArrowLeft, Plus, Trash2, Download, Upload, Save, Send, Undo2, Redo2,
  BarChart3, Table2, Sparkles, Filter, CheckCircle2, AlertCircle, BookOpen, X
} from 'lucide-react';
import api from '../../../api/client';

const COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const DEFAULT_ROWS = 12;

function createEmptyGrid(rows = DEFAULT_ROWS, cols = COLS.length) {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => ''));
}

function parseCellRef(ref) {
  const m = /^([A-H])(\d+)$/i.exec(String(ref || '').trim());
  if (!m) return null;
  const c = COLS.indexOf(m[1].toUpperCase());
  const r = parseInt(m[2], 10) - 1;
  if (c < 0 || r < 0) return null;
  return { r, c };
}

function evalFormula(raw, grid, depth = 0) {
  if (depth > 8) return '#CYCLE!';
  const s = String(raw ?? '').trim();
  if (!s.startsWith('=')) return raw;

  const expr = s.slice(1).trim();
  const rangeMatch = /^(SUM|AVG|AVERAGE|MIN|MAX|COUNT)\(([A-H]\d+):([A-H]\d+)\)$/i.exec(expr);
  if (rangeMatch) {
    const fn = rangeMatch[1].toUpperCase();
    const p1 = parseCellRef(rangeMatch[2]);
    const p2 = parseCellRef(rangeMatch[3]);
    if (!p1 || !p2) return '#REF!';
    const nums = [];
    for (let r = Math.min(p1.r, p2.r); r <= Math.max(p1.r, p2.r); r++) {
      for (let c = Math.min(p1.c, p2.c); c <= Math.max(p1.c, p2.c); c++) {
        const val = evalFormula(grid[r]?.[c] ?? '', grid, depth + 1);
        const n = Number(val);
        if (val !== '' && !Number.isNaN(n)) nums.push(n);
      }
    }
    if (fn === 'COUNT') return nums.length;
    if (nums.length === 0) return 0;
    if (fn === 'SUM') return +nums.reduce((a, b) => a + b, 0).toFixed(2);
    if (fn === 'AVG' || fn === 'AVERAGE') return +(nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2);
    if (fn === 'MIN') return Math.min(...nums);
    if (fn === 'MAX') return Math.max(...nums);
  }

  // Simple arithmetic with cell refs (e.g. =A1+B1)
  try {
    const replaced = expr.replace(/\b([A-H]\d+)\b/gi, (m) => {
      const p = parseCellRef(m);
      if (!p) return '0';
      const v = Number(evalFormula(grid[p.r]?.[p.c] ?? 0, grid, depth + 1));
      return Number.isNaN(v) ? '0' : String(v);
    });
    if (/^[0-9+\-*/().\s]+$/.test(replaced)) {
      // eslint-disable-next-line no-new-func
      const res = Function(`"use strict"; return (${replaced})`)();
      return Number.isFinite(res) ? +res.toFixed(2) : '#ERR!';
    }
  } catch {
    return '#ERR!';
  }
  return '#FORMULA?';
}

export default function SQAnalyticsStudio({
  task,
  isLocked = false,
  isSubmitting = false,
  submissionFeedback = null,
  onSubmitEvaluation,
  onBack
}) {
  const initialDraft = task?.draft?.studioDocument;
  const [sheets, setSheets] = useState(() =>
    initialDraft?.sheets?.length
      ? initialDraft.sheets
      : [
          {
            id: 'sheet_1',
            name: 'Dataset 1',
            grid: [
              ['Category', 'Q1 Sales', 'Q2 Sales', 'Target', 'Total', 'Status', '', ''],
              ['Cloud', '12400', '15800', '25000', '=B2+C2', 'On Track', '', ''],
              ['AI & Data', '18200', '21400', '35000', '=B3+C3', 'Exceeding', '', ''],
              ['UI/UX', '9500', '11200', '20000', '=B4+C4', 'On Track', '', ''],
              ['Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)', '=SUM(E2:E4)', '', '', ''],
              ...createEmptyGrid(7, 8)
            ]
          }
        ]
  );
  const [activeSheetId, setActiveSheetId] = useState(sheets[0]?.id || 'sheet_1');
  const [selectedCell, setSelectedCell] = useState({ r: 0, c: 0 });
  const [viewTab, setViewTab] = useState('sheet'); // sheet | dashboard
  const [chartType, setChartType] = useState('bar'); // bar | line
  const [filterText, setFilterText] = useState('');
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [saveState, setSaveState] = useState('saved');
  const [showBrief, setShowBrief] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const csvInputRef = useRef(null);

  const activeSheet = useMemo(
    () => sheets.find((s) => s.id === activeSheetId) || sheets[0],
    [sheets, activeSheetId]
  );
  const grid = activeSheet?.grid || createEmptyGrid();

  const updateSheets = (updater) => {
    setHistory((h) => [...h.slice(-29), sheets]);
    setFuture([]);
    setSheets((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    setSaveState('unsaved');
  };

  const updateCell = (r, c, value) => {
    if (isLocked) return;
    updateSheets((prev) =>
      prev.map((s) =>
        s.id === activeSheet.id
          ? { ...s, grid: s.grid.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? value : cell)) : row)) }
          : s
      )
    );
  };

  const handleUndo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [sheets, ...f]);
    setSheets(prev);
  };

  const handleRedo = () => {
    if (!future.length) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, sheets]);
    setSheets(next);
  };

  const handleCleanTrimAndDedupe = () => {
    const seen = new Set();
    const cleaned = [];
    for (let r = 0; r < grid.length; r++) {
      const row = grid[r].map((v) => String(v ?? '').trim());
      const key = row.join('|');
      if (r === 0 || key.replace(/\|/g, '') === '' || !seen.has(key)) {
        if (key.replace(/\|/g, '') !== '') seen.add(key);
        cleaned.push(row);
      }
    }
    while (cleaned.length < DEFAULT_ROWS) cleaned.push(Array(COLS.length).fill(''));
    updateSheets((prev) => prev.map((s) => (s.id === activeSheet.id ? { ...s, grid: cleaned } : s)));
  };

  const handleCsvImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || '').split(/\r?\n/).filter(Boolean);
      const parsed = lines.slice(0, 40).map((line) => {
        const cols = line.split(',').map((c) => c.trim());
        while (cols.length < COLS.length) cols.push('');
        return cols.slice(0, COLS.length);
      });
      while (parsed.length < DEFAULT_ROWS) parsed.push(Array(COLS.length).fill(''));
      updateSheets((prev) => prev.map((s) => (s.id === activeSheet.id ? { ...s, grid: parsed } : s)));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCsvExport = () => {
    const csv = grid
      .map((row) => row.map((cell) => `"${String(evalFormula(cell, grid)).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeSheet?.name || 'analytics').replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const chartSeries = useMemo(() => {
    const items = [];
    for (let r = 1; r < grid.length; r++) {
      const label = String(grid[r]?.[0] || '').trim();
      const val = Number(evalFormula(grid[r]?.[1] ?? '', grid));
      if (label && label.toLowerCase() !== 'total' && !Number.isNaN(val)) {
        items.push({ label, value: val });
      }
    }
    return items;
  }, [grid]);

  const maxChartVal = Math.max(1, ...chartSeries.map((i) => i.value));

  const handleSave = async () => {
    if (!task?._id) return;
    setSaveState('saving');
    try {
      await api.post(`/domain/tasks/${task._id}/save-draft`, {
        studioDocument: { type: 'ANALYTICS_WORKBOOK', sheets, activeSheetId },
        textAnswer: `Workbook (${sheets.length} sheet(s), ${chartSeries.length} data rows)`
      });
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  const handleSubmit = async () => {
    const nonEmpty = grid.flat().filter((c) => String(c).trim() !== '').length;
    if (nonEmpty === 0) {
      setErrorMsg('Workbook is empty. Enter data or import a CSV before submitting.');
      return;
    }
    setErrorMsg('');
    await onSubmitEvaluation?.({
      studioDocument: {
        type: 'ANALYTICS_WORKBOOK',
        sheets,
        pages: [{ id: 'p1', name: activeSheet.name, elements: chartSeries.map((c, i) => ({ id: `row_${i}`, type: 'card', text: `${c.label}: ${c.value}` })) }]
      },
      textAnswer: `Data Analytics & Spreadsheet Submission: ${sheets.length} sheet(s), ${chartSeries.length} chart series.`
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white text-[#1E293B]">
      <input ref={csvInputRef} type="file" accept=".csv" className="hidden" onChange={handleCsvImport} />

      {/* Top White Toolbar */}
      <header className="h-14 shrink-0 bg-white border-b border-[#E2E8F0] px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-xs font-semibold flex items-center gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E293B]">STACK QUEUE Analytics & Spreadsheet Studio</div>
              <div className="text-[10px] text-[#64748B] truncate max-w-xs">{task?.title}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={handleUndo} disabled={!history.length} className="p-1.5 rounded-lg hover:bg-[#F8FAFC] disabled:opacity-30" title="Undo"><Undo2 className="w-4 h-4" /></button>
          <button type="button" onClick={handleRedo} disabled={!future.length} className="p-1.5 rounded-lg hover:bg-[#F8FAFC] disabled:opacity-30" title="Redo"><Redo2 className="w-4 h-4" /></button>
          <button type="button" onClick={() => csvInputRef.current?.click()} className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-xs font-semibold flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5 text-violet-600" /> Import CSV
          </button>
          <button type="button" onClick={handleCleanTrimAndDedupe} className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-xs font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-pink-600" /> Clean & Dedupe
          </button>
          <button type="button" onClick={handleCsvExport} className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-xs font-semibold flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5 text-blue-600" /> Export CSV
          </button>
          <button type="button" onClick={handleSave} className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-xs font-semibold flex items-center gap-1.5">
            <Save className="w-3.5 h-3.5 text-violet-600" /> {saveState === 'saving' ? 'Saving...' : saveState === 'saved' ? 'Saved' : 'Save'}
          </button>
          <button type="button" onClick={() => setShowBrief((v) => !v)} className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" /> Brief
          </button>
          <button type="button" onClick={handleSubmit} disabled={isSubmitting || isLocked} className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-white text-xs font-bold flex items-center gap-1.5">
            <Send className="w-3.5 h-3.5" /> {isSubmitting ? 'Submitting...' : isLocked ? 'Submitted' : 'Submit'}
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2 text-xs text-rose-700 flex items-center justify-between">
          <span className="flex items-center gap-1.5"><AlertCircle className="w-4 h-4" /> {errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Formula Bar & View Switcher */}
      <div className="h-10 shrink-0 bg-[#F8FAFC] border-b border-[#E2E8F0] px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1">
          <span className="px-2 py-0.5 rounded bg-white border border-[#E2E8F0] text-xs font-mono font-bold text-violet-700">
            {COLS[selectedCell.c]}{selectedCell.r + 1}
          </span>
          <span className="text-xs font-mono text-[#64748B]">fx</span>
          <input
            type="text"
            value={grid[selectedCell.r]?.[selectedCell.c] ?? ''}
            onChange={(e) => updateCell(selectedCell.r, selectedCell.c, e.target.value)}
            placeholder="Enter value or formula e.g. =SUM(B2:B4), =AVG(B2:B4)"
            className="flex-1 bg-white border border-[#E2E8F0] focus:border-blue-500 rounded-md px-2.5 py-1 text-xs font-mono outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Filter className="w-3 h-3 text-[#64748B] absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter rows..."
              className="pl-6 pr-2 py-1 text-xs bg-white border border-[#E2E8F0] rounded-md w-36 outline-none"
            />
          </div>
          <div className="flex bg-white border border-[#E2E8F0] rounded-lg p-0.5">
            <button type="button" onClick={() => setViewTab('sheet')} className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 ${viewTab === 'sheet' ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white' : 'text-[#64748B]'}`}>
              <Table2 className="w-3.5 h-3.5" /> Sheet
            </button>
            <button type="button" onClick={() => setViewTab('dashboard')} className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 ${viewTab === 'dashboard' ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white' : 'text-[#64748B]'}`}>
              <BarChart3 className="w-3.5 h-3.5" /> BI Charts
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto bg-[#F8FAFC] p-4">
        {viewTab === 'sheet' ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-sm overflow-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                  <th className="w-10 p-2 border-r border-[#E2E8F0] text-[#64748B] font-semibold">#</th>
                  {COLS.map((col) => (
                    <th key={col} className="min-w-[120px] p-2 border-r border-[#E2E8F0] text-[#1E293B] font-bold">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grid.map((row, r) => {
                  if (filterText && r > 0 && !row.some((c) => String(c).toLowerCase().includes(filterText.toLowerCase()))) {
                    return null;
                  }
                  return (
                    <tr key={r} className="border-b border-[#E2E8F0] hover:bg-slate-50/60">
                      <td className="p-2 border-r border-[#E2E8F0] bg-[#F8FAFC] text-center text-[#64748B] font-mono">{r + 1}</td>
                      {row.map((cell, c) => {
                        const isSel = selectedCell.r === r && selectedCell.c === c;
                        const computed = evalFormula(cell, grid);
                        const isHeader = r === 0;
                        return (
                          <td
                            key={c}
                            onClick={() => setSelectedCell({ r, c })}
                            className={`border-r border-[#E2E8F0] p-0 ${isSel ? 'ring-2 ring-inset ring-blue-500 bg-blue-50/30' : ''} ${isHeader ? 'bg-[#F8FAFC] font-bold' : ''}`}
                          >
                            <input
                              type="text"
                              value={isSel ? cell : computed}
                              onFocus={() => setSelectedCell({ r, c })}
                              onChange={(e) => updateCell(r, c, e.target.value)}
                              className="w-full h-full px-2.5 py-2 bg-transparent outline-none text-xs text-[#1E293B]"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <div className="text-xs text-[#64748B] font-medium">Total Sum (Col B)</div>
                <div className="text-2xl font-bold text-[#1E293B] mt-1">
                  {chartSeries.reduce((s, i) => s + i.value, 0).toLocaleString()}
                </div>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <div className="text-xs text-[#64748B] font-medium">Average (Col B)</div>
                <div className="text-2xl font-bold text-violet-700 mt-1">
                  {chartSeries.length ? Math.round(chartSeries.reduce((s, i) => s + i.value, 0) / chartSeries.length).toLocaleString() : 0}
                </div>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                <div className="text-xs text-[#64748B] font-medium">Active Categories</div>
                <div className="text-2xl font-bold text-pink-600 mt-1">{chartSeries.length}</div>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1E293B]">Live Visualization ({activeSheet?.name})</h3>
                <div className="flex gap-1">
                  {['bar', 'line'].map((ct) => (
                    <button key={ct} type="button" onClick={() => setChartType(ct)} className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize ${chartType === ct ? 'bg-violet-600 text-white' : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B]'}`}>
                      {ct} Chart
                    </button>
                  ))}
                </div>
              </div>

              {chartSeries.length === 0 ? (
                <p className="text-xs text-[#64748B] py-10 text-center">Add numeric values in Column B with labels in Column A to generate charts.</p>
              ) : (
                <div className="h-64 flex items-end gap-4 pt-6 border-b border-[#E2E8F0] pb-2">
                  {chartSeries.map((item, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-[11px] font-bold text-[#1E293B]">{item.value.toLocaleString()}</span>
                      <div
                        className="w-full max-w-[64px] rounded-t-lg bg-gradient-to-t from-violet-600 to-pink-500 transition-all"
                        style={{ height: `${Math.max(8, (item.value / maxChartVal) * 180)}px` }}
                      />
                      <span className="text-xs font-medium text-[#64748B] truncate max-w-full">{item.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {submissionFeedback && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-2 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Evaluation Score: <strong>{submissionFeedback.score ?? submissionFeedback.percentage ?? 0}%</strong> — {submissionFeedback.feedback}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Sheet Tabs */}
      <footer className="h-10 shrink-0 bg-white border-t border-[#E2E8F0] px-4 flex items-center gap-2">
        {sheets.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveSheetId(s.id)}
            className={`px-3 py-1 rounded-md text-xs font-semibold border ${
              s.id === activeSheet.id ? 'bg-violet-50 border-violet-300 text-violet-700' : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
            }`}
          >
            {s.name}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            const id = `sheet_${Date.now()}`;
            updateSheets((prev) => [...prev, { id, name: `Dataset ${prev.length + 1}`, grid: createEmptyGrid() }]);
            setActiveSheetId(id);
          }}
          className="p-1 rounded-md hover:bg-[#F8FAFC] text-[#64748B]"
          title="Add Worksheet"
        >
          <Plus className="w-4 h-4" />
        </button>
      </footer>

      {showBrief && (
        <div className="fixed inset-y-14 right-0 w-96 bg-white border-l border-[#E2E8F0] shadow-2xl z-40 p-5 overflow-y-auto space-y-3">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
            <h3 className="text-sm font-bold text-[#1E293B]">Assignment Brief</h3>
            <button type="button" onClick={() => setShowBrief(false)}><X className="w-4 h-4 text-[#64748B]" /></button>
          </div>
          <p className="text-xs text-[#1E293B] whitespace-pre-wrap leading-relaxed">{task?.description || task?.problemStatement}</p>
        </div>
      )}
    </div>
  );
}
