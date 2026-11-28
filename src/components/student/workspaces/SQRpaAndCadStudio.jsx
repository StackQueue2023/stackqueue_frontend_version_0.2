import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft, GitBranch, Box, Play, Save, Send, Plus, Trash2,
  CheckCircle2, AlertCircle, BookOpen, X, RotateCw
} from 'lucide-react';
import api from '../../../api/client';

const RPA_ACTIVITIES = [
  { type: 'trigger', label: 'Schedule / File Trigger', config: 'Every day at 09:00 AM' },
  { type: 'read_csv', label: 'Read Excel / CSV', config: 'input_data.xlsx -> dtRecords' },
  { type: 'http', label: 'HTTP API Request', config: 'GET /api/orders -> jsonResp' },
  { type: 'condition', label: 'If / Else Decision', config: 'row.Amount > 1000' },
  { type: 'email', label: 'Send SMTP Email', config: 'To: ops@company.com' },
  { type: 'log', label: 'Log Message', config: 'Processed batch successfully' }
];

const CAD_FEATURES = [
  { type: 'extrude', label: 'Extrude / Pad', w: 120, h: 70, d: 90 },
  { type: 'revolve', label: 'Revolve Shaft', w: 90, h: 110, d: 90 },
  { type: 'fillet', label: 'Edge Fillet (R5)', w: 100, h: 50, d: 80 },
  { type: 'chamfer', label: 'Chamfer (45°)', w: 110, h: 40, d: 70 }
];

export default function SQRpaAndCadStudio({
  task,
  mode = 'rpa', // rpa | cad
  isLocked = false,
  isSubmitting = false,
  submissionFeedback = null,
  onSubmitEvaluation,
  onBack
}) {
  const initialDraft = task?.draft?.studioDocument;
  const [steps, setSteps] = useState(() => initialDraft?.steps || []);
  const [features, setFeatures] = useState(() =>
    initialDraft?.features || (mode === 'cad' ? [{ id: 'f1', type: 'extrude', label: 'Base Pad', w: 120, h: 70, d: 90 }] : [])
  );
  const [yaw, setYaw] = useState(35);
  const [pitch, setPitch] = useState(25);
  const [wireframe, setWireframe] = useState(false);
  const [botLogs, setBotLogs] = useState([]);
  const [saveState, setSaveState] = useState('saved');
  const [showBrief, setShowBrief] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const canvasRef = useRef(null);

  // 3D Isometric / Orbit Canvas Renderer for CAD Mode
  useEffect(() => {
    if (mode !== 'cad') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, W, H);

    // Subtle ground grid
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let i = 0; i < W; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.stroke();
    }
    for (let j = 0; j < H; j += 32) {
      ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(W, j); ctx.stroke();
    }

    const radY = (yaw * Math.PI) / 180;
    const radP = (pitch * Math.PI) / 180;
    const project = (x, y, z) => {
      const rx = x * Math.cos(radY) - z * Math.sin(radY);
      const rz = x * Math.sin(radY) + z * Math.cos(radY);
      const ry = y * Math.cos(radP) - rz * Math.sin(radP);
      return [W / 2 + rx * 1.4, H / 2 - ry * 1.4];
    };

    let yOffset = -40;
    features.forEach((feat, idx) => {
      const hw = (feat.w || 100) / 2;
      const hh = (feat.h || 60) / 2;
      const hd = (feat.d || 80) / 2;
      const cy = yOffset + idx * 35;
      const verts = [
        [-hw, cy - hh, -hd], [hw, cy - hh, -hd], [hw, cy + hh, -hd], [-hw, cy + hh, -hd],
        [-hw, cy - hh, hd], [hw, cy - hh, hd], [hw, cy + hh, hd], [-hw, cy + hh, hd]
      ].map(([x, y, z]) => project(x, y, z));

      const faces = [
        [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]
      ];
      faces.forEach((f, fi) => {
        ctx.beginPath();
        f.forEach((vi, k) => {
          const [px, py] = verts[vi];
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        if (!wireframe) {
          ctx.fillStyle = fi % 2 === 0 ? 'rgba(124, 58, 237, 0.16)' : 'rgba(236, 72, 153, 0.14)';
          ctx.fill();
        }
        ctx.strokeStyle = '#7C3AED';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      });
    });
  }, [mode, features, yaw, pitch, wireframe]);

  const runBot = () => {
    if (steps.length === 0) {
      setBotLogs(['[WARN] Add at least one RPA activity block first.']);
      return;
    }
    const logs = [`[START] Initializing RPA Bot (${steps.length} step(s))...`];
    steps.forEach((s, i) => logs.push(`[STEP ${i + 1}] Executed ${s.label} — (${s.config}) [OK]`));
    logs.push('[DONE] Bot workflow completed with 0 errors.');
    setBotLogs(logs);
  };

  const handleSave = async () => {
    if (!task?._id) return;
    setSaveState('saving');
    try {
      const studioDocument = mode === 'rpa' ? { type: 'RPA_WORKFLOW', steps } : { type: 'CAD_MODEL', features };
      await api.post(`/domain/tasks/${task._id}/save-draft`, {
        studioDocument,
        textAnswer: mode === 'rpa' ? `RPA Workflow (${steps.length} steps)` : `3D CAD (${features.length} features)`
      });
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  const handleSubmit = async () => {
    if (mode === 'rpa' && steps.length === 0) {
      setErrorMsg('Add at least one RPA activity block before submitting.');
      return;
    }
    if (mode === 'cad' && features.length === 0) {
      setErrorMsg('Add at least one 3D CAD feature before submitting.');
      return;
    }
    setErrorMsg('');
    const studioDocument = mode === 'rpa'
      ? { type: 'RPA_WORKFLOW', steps, pages: [{ id: 'p1', name: 'RPA Flow', elements: steps.map((s) => ({ id: s.id, type: 'card', text: s.label })) }] }
      : { type: 'CAD_MODEL', features, pages: [{ id: 'p1', name: '3D Part', elements: features.map((f) => ({ id: f.id, type: 'card', text: `${f.label} (${f.w}x${f.h}x${f.d})` })) }] };
    await onSubmitEvaluation?.({
      studioDocument,
      textAnswer: mode === 'rpa'
        ? `RPA Submission: ${steps.length} activities executed.`
        : `3D CAD Submission: ${features.length} solid features modeled.`
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white text-[#1E293B]">
      <header className="h-14 shrink-0 bg-white border-b border-[#E2E8F0] px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold flex items-center gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center">
              {mode === 'rpa' ? <GitBranch className="w-4 h-4 text-white" /> : <Box className="w-4 h-4 text-white" />}
            </div>
            <div>
              <div className="text-xs font-bold">{mode === 'rpa' ? 'STACK QUEUE RPA Workflow Studio' : 'STACK QUEUE 3D Parametric CAD Studio'}</div>
              <div className="text-[10px] text-[#64748B] truncate max-w-xs">{task?.title}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'rpa' && (
            <button type="button" onClick={runBot} className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5" /> Run Bot
            </button>
          )}
          <button type="button" onClick={handleSave} className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold flex items-center gap-1.5">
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

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Palette */}
        <aside className="w-64 shrink-0 bg-white border-r border-[#E2E8F0] p-3 space-y-2 overflow-y-auto">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">
            {mode === 'rpa' ? 'RPA Activities' : 'Parametric 3D Features'}
          </div>
          {(mode === 'rpa' ? RPA_ACTIVITIES : CAD_FEATURES).map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => {
                if (mode === 'rpa') {
                  setSteps((p) => [...p, { id: `st_${Date.now()}`, ...item }]);
                } else {
                  setFeatures((p) => [...p, { id: `ft_${Date.now()}`, ...item }]);
                }
                setSaveState('unsaved');
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] text-xs font-semibold text-[#1E293B]"
            >
              <span>{item.label}</span>
              <Plus className="w-3.5 h-3.5 text-violet-600" />
            </button>
          ))}
        </aside>

        {/* Center Workspace */}
        <main className="flex-1 bg-[#F8FAFC] p-6 overflow-auto">
          {mode === 'rpa' ? (
            <div className="max-w-xl mx-auto space-y-3">
              {steps.length === 0 ? (
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center text-xs text-[#64748B]">
                  Click activities on the left to build your automated RPA sequence.
                </div>
              ) : (
                steps.map((s, i) => (
                  <div key={s.id} className="bg-white border border-[#E2E8F0] rounded-xl p-3 shadow-sm flex items-center justify-between gap-3">
                    <div className="flex-1">
                      <div className="text-[10px] font-bold uppercase text-violet-600">Step {i + 1} • {s.type}</div>
                      <div className="text-xs font-bold text-[#1E293B]">{s.label}</div>
                      <input
                        value={s.config}
                        onChange={(e) => setSteps((p) => p.map((x, idx) => (idx === i ? { ...x, config: e.target.value } : x)))}
                        className="mt-1 w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-1 text-xs font-mono"
                      />
                    </div>
                    <button type="button" onClick={() => setSteps((p) => p.filter((_, idx) => idx !== i))} className="text-rose-600 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-3">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-3 shadow-sm">
                <div className="flex items-center justify-between mb-2 text-xs">
                  <span className="font-bold flex items-center gap-1.5"><RotateCw className="w-3.5 h-3.5 text-violet-600" /> 3D Orbit Viewport</span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1">Yaw <input type="range" min={-180} max={180} value={yaw} onChange={(e) => setYaw(Number(e.target.value))} className="w-20 accent-violet-600" /></label>
                    <label className="flex items-center gap-1">Pitch <input type="range" min={-90} max={90} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="w-20 accent-violet-600" /></label>
                    <button type="button" onClick={() => setWireframe((w) => !w)} className="px-2 py-0.5 rounded border border-[#E2E8F0] bg-[#F8FAFC] font-semibold">
                      {wireframe ? 'Shaded' : 'Wireframe'}
                    </button>
                  </div>
                </div>
                <canvas ref={canvasRef} width={680} height={420} className="w-full rounded-xl border border-[#E2E8F0]" />
              </div>
            </div>
          )}
        </main>

        {/* Right Panel */}
        <aside className="w-72 shrink-0 bg-white border-l border-[#E2E8F0] p-3 space-y-3 overflow-y-auto">
          {mode === 'rpa' ? (
            <>
              <div className="text-[11px] font-bold uppercase tracking-wider">Bot Execution Console</div>
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-2.5 font-mono text-[11px] space-y-1 max-h-72 overflow-y-auto">
                {botLogs.length === 0 ? <span className="text-[#64748B]">Click "Run Bot" to simulate execution.</span> : botLogs.map((l, i) => <div key={i}>{l}</div>)}
              </div>
            </>
          ) : (
            <>
              <div className="text-[11px] font-bold uppercase tracking-wider">Feature Tree ({features.length})</div>
              <div className="space-y-2">
                {features.map((f, i) => (
                  <div key={f.id} className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-bold">
                      <span>{f.label}</span>
                      <button type="button" onClick={() => setFeatures((p) => p.filter((_, idx) => idx !== i))} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <input type="number" value={f.w} onChange={(e) => setFeatures((p) => p.map((x, idx) => (idx === i ? { ...x, w: Number(e.target.value) } : x)))} className="bg-white border border-[#E2E8F0] rounded px-1.5 py-0.5" title="Width" />
                      <input type="number" value={f.h} onChange={(e) => setFeatures((p) => p.map((x, idx) => (idx === i ? { ...x, h: Number(e.target.value) } : x)))} className="bg-white border border-[#E2E8F0] rounded px-1.5 py-0.5" title="Height" />
                      <input type="number" value={f.d} onChange={(e) => setFeatures((p) => p.map((x, idx) => (idx === i ? { ...x, d: Number(e.target.value) } : x)))} className="bg-white border border-[#E2E8F0] rounded px-1.5 py-0.5" title="Depth" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {submissionFeedback && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              <div className="font-bold flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Score: {submissionFeedback.score ?? 0}%</div>
              <p className="mt-1">{submissionFeedback.feedback}</p>
            </div>
          )}
        </aside>
      </div>

      {showBrief && (
        <div className="fixed inset-y-14 right-0 w-96 bg-white border-l border-[#E2E8F0] shadow-2xl z-40 p-5 overflow-y-auto space-y-3">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
            <h3 className="text-sm font-bold">Assignment Brief</h3>
            <button type="button" onClick={() => setShowBrief(false)}><X className="w-4 h-4 text-[#64748B]" /></button>
          </div>
          <p className="text-xs whitespace-pre-wrap leading-relaxed">{task?.description || task?.problemStatement}</p>
        </div>
      )}
    </div>
  );
}
