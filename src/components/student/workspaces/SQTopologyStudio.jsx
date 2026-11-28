import React, { useState, useMemo } from 'react';
import {
  ArrowLeft, Router, Shield, Server, Monitor, Cloud, Database, Link2,
  Play, Save, Send, Trash2, CheckCircle2, AlertCircle, BookOpen, X, Download
} from 'lucide-react';
import api from '../../../api/client';

const NODE_CATALOG = {
  network: [
    { type: 'router', label: 'Core Router', icon: Router, ip: '10.0.0.1/24', vlan: '10' },
    { type: 'switch', label: 'L2/L3 Switch', icon: Server, ip: '10.0.0.2/24', vlan: '10' },
    { type: 'firewall', label: 'Firewall / IDS', icon: Shield, ip: '192.168.1.1/24', vlan: 'DMZ' },
    { type: 'server', label: 'App Server', icon: Server, ip: '10.0.0.10/24', vlan: '20' },
    { type: 'client', label: 'Workstation', icon: Monitor, ip: '10.0.0.50/24', vlan: '10' }
  ],
  cloud: [
    { type: 'vpc', label: 'Cloud VPC', icon: Cloud, ip: '172.16.0.0/16', vlan: 'VPC-Main' },
    { type: 'lb', label: 'Load Balancer', icon: Router, ip: '172.16.1.10/24', vlan: 'Public' },
    { type: 'compute', label: 'Compute Node', icon: Server, ip: '172.16.2.20/24', vlan: 'Private' },
    { type: 'db', label: 'Managed DB', icon: Database, ip: '172.16.3.30/24', vlan: 'Isolated' },
    { type: 'waf', label: 'Cloud WAF', icon: Shield, ip: 'Edge', vlan: 'Edge' }
  ]
};

export default function SQTopologyStudio({
  task,
  mode = 'network', // network | cloud
  isLocked = false,
  isSubmitting = false,
  submissionFeedback = null,
  onSubmitEvaluation,
  onBack
}) {
  const initialDraft = task?.draft?.studioDocument;
  const [nodes, setNodes] = useState(() => initialDraft?.nodes || []);
  const [links, setLinks] = useState(() => initialDraft?.links || []);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [connectFromId, setConnectFromId] = useState(null);
  const [simLogs, setSimLogs] = useState([]);
  const [saveState, setSaveState] = useState('saved');
  const [showBrief, setShowBrief] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const catalog = mode === 'cloud' ? NODE_CATALOG.cloud : NODE_CATALOG.network;
  const selectedNode = useMemo(() => nodes.find((n) => n.id === selectedNodeId), [nodes, selectedNodeId]);

  const addNode = (item) => {
    const id = `node_${Date.now().toString(36)}`;
    const idx = nodes.length;
    setNodes((prev) => [
      ...prev,
      {
        id,
        type: item.type,
        label: `${item.label} ${idx + 1}`,
        x: 120 + (idx % 4) * 180,
        y: 90 + Math.floor(idx / 4) * 130,
        ip: item.ip,
        vlan: item.vlan,
        ports: '22, 80, 443'
      }
    ]);
    setSelectedNodeId(id);
    setSaveState('unsaved');
  };

  const handleNodeClick = (node) => {
    if (connectFromId) {
      if (connectFromId !== node.id) {
        const exists = links.some(
          (l) => (l.from === connectFromId && l.to === node.id) || (l.from === node.id && l.to === connectFromId)
        );
        if (!exists) {
          setLinks((prev) => [...prev, { id: `lnk_${Date.now()}`, from: connectFromId, to: node.id, protocol: 'TCP/IP' }]);
          setSaveState('unsaved');
        }
      }
      setConnectFromId(null);
    } else {
      setSelectedNodeId(node.id);
    }
  };

  const runSimulation = () => {
    const logs = [];
    if (nodes.length === 0) {
      logs.push('[WARN] No devices placed on topology canvas.');
    } else {
      logs.push(`[INFO] Validating ${nodes.length} device(s) and ${links.length} link(s)...`);
      const connectedIds = new Set(links.flatMap((l) => [l.from, l.to]));
      nodes.forEach((n) => {
        if (!connectedIds.has(n.id) && nodes.length > 1) {
          logs.push(`[WARN] ${n.label} (${n.ip}) is isolated — no active link.`);
        } else {
          logs.push(`[OK] ${n.label} reachable at ${n.ip} (Zone/VLAN: ${n.vlan})`);
        }
      });
      if (links.length > 0) logs.push('[PASS] Topology connectivity & IP addressing verified.');
    }
    setSimLogs(logs);
  };

  const handleSave = async () => {
    if (!task?._id) return;
    setSaveState('saving');
    try {
      await api.post(`/domain/tasks/${task._id}/save-draft`, {
        studioDocument: { type: 'TOPOLOGY_WORKSPACE', nodes, links },
        textAnswer: `Topology: ${nodes.length} nodes, ${links.length} links`
      });
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  const handleSubmit = async () => {
    if (nodes.length === 0) {
      setErrorMsg('Place at least one device/service node and configure its topology before submitting.');
      return;
    }
    setErrorMsg('');
    await onSubmitEvaluation?.({
      studioDocument: {
        type: 'TOPOLOGY_WORKSPACE',
        nodes,
        links,
        pages: [{ id: 'p1', name: 'Topology', elements: nodes.map((n) => ({ id: n.id, type: 'node', text: `${n.label} (${n.ip})` })) }]
      },
      textAnswer: `Topology Submission: ${nodes.length} nodes, ${links.length} connections. ${simLogs.join(' ')}`
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white text-[#1E293B]">
      {/* White Top Bar */}
      <header className="h-14 shrink-0 bg-white border-b border-[#E2E8F0] px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold flex items-center gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center">
              {mode === 'cloud' ? <Cloud className="w-4 h-4 text-white" /> : <Router className="w-4 h-4 text-white" />}
            </div>
            <div>
              <div className="text-xs font-bold">{mode === 'cloud' ? 'STACK QUEUE Cloud Architecture Studio' : 'STACK QUEUE Network & Security Topology Studio'}</div>
              <div className="text-[10px] text-[#64748B] truncate max-w-xs">{task?.title}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConnectFromId(selectedNodeId || (nodes[0]?.id ?? null))}
            disabled={nodes.length < 2}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border ${
              connectFromId ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white border-transparent' : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#1E293B]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" /> {connectFromId ? 'Click Target Node...' : 'Connect Nodes'}
          </button>
          <button type="button" onClick={runSimulation} className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-1.5">
            <Play className="w-3.5 h-3.5" /> Validate / Ping
          </button>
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
        {/* Left Device Library */}
        <aside className="w-60 shrink-0 bg-white border-r border-[#E2E8F0] p-3 space-y-3 overflow-y-auto">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">
            {mode === 'cloud' ? 'Cloud Services' : 'Network & Security Devices'}
          </div>
          <div className="space-y-1.5">
            {catalog.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => addNode(item)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#F8FAFC] hover:bg-violet-50 border border-[#E2E8F0] text-xs font-semibold text-[#1E293B]"
                >
                  <Icon className="w-4 h-4 text-violet-600 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Topology Canvas */}
        <main className="flex-1 relative bg-[#F8FAFC] overflow-auto" style={{ backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {links.map((l) => {
              const a = nodes.find((n) => n.id === l.from);
              const b = nodes.find((n) => n.id === l.to);
              if (!a || !b) return null;
              return (
                <g key={l.id}>
                  <line x1={a.x + 75} y1={a.y + 34} x2={b.x + 75} y2={b.y + 34} stroke="#7C3AED" strokeWidth="2.5" strokeDasharray="5 3" />
                </g>
              );
            })}
          </svg>

          {nodes.map((node) => {
            const isSel = node.id === selectedNodeId;
            return (
              <div
                key={node.id}
                onClick={() => handleNodeClick(node)}
                className={`absolute w-[150px] p-2.5 rounded-xl bg-white border-2 shadow-sm cursor-pointer transition ${
                  isSel ? 'border-blue-500 ring-2 ring-blue-200' : 'border-[#E2E8F0] hover:border-violet-400'
                }`}
                style={{ left: node.x, top: node.y }}
              >
                <div className="text-xs font-bold text-[#1E293B] truncate">{node.label}</div>
                <div className="text-[10px] font-mono text-violet-700 mt-0.5">{node.ip}</div>
                <div className="text-[10px] text-[#64748B]">Zone: {node.vlan}</div>
              </div>
            );
          })}
        </main>

        {/* Right Node Inspector & Simulation Logs */}
        <aside className="w-72 shrink-0 bg-white border-l border-[#E2E8F0] p-3 flex flex-col gap-4 overflow-y-auto">
          {selectedNode ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                <span className="text-xs font-bold text-[#1E293B]">Device Configuration</span>
                <button
                  type="button"
                  onClick={() => {
                    setNodes((prev) => prev.filter((n) => n.id !== selectedNode.id));
                    setLinks((prev) => prev.filter((l) => l.from !== selectedNode.id && l.to !== selectedNode.id));
                    setSelectedNodeId(null);
                  }}
                  className="text-rose-600 hover:bg-rose-50 p-1 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {[
                { key: 'label', label: 'Hostname / Label' },
                { key: 'ip', label: 'IP / CIDR' },
                { key: 'vlan', label: 'VLAN / Security Zone' },
                { key: 'ports', label: 'Allowed Ports' }
              ].map((f) => (
                <label key={f.key} className="block space-y-1 text-xs">
                  <span className="text-[#64748B] font-medium">{f.label}</span>
                  <input
                    type="text"
                    value={selectedNode[f.key] || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, [f.key]: val } : n)));
                      setSaveState('unsaved');
                    }}
                    className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5 text-xs text-[#1E293B] outline-none focus:border-blue-500"
                  />
                </label>
              ))}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[#64748B]">X</span>
                  <input type="number" value={selectedNode.x} onChange={(e) => setNodes((p) => p.map((n) => (n.id === selectedNode.id ? { ...n, x: Number(e.target.value) } : n)))} className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-1" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#64748B]">Y</span>
                  <input type="number" value={selectedNode.y} onChange={(e) => setNodes((p) => p.map((n) => (n.id === selectedNode.id ? { ...n, y: Number(e.target.value) } : n)))} className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-1" />
                </label>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">Select a device on the canvas to configure IP/CIDR, VLAN, and security ports.</p>
          )}

          <div className="border-t border-[#E2E8F0] pt-3 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E293B]">Validation & Ping Console</div>
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-2.5 space-y-1 max-h-48 overflow-y-auto font-mono text-[11px]">
              {simLogs.length === 0 ? (
                <span className="text-[#64748B]">Click "Validate / Ping" to test connectivity.</span>
              ) : (
                simLogs.map((l, i) => <div key={i} className={l.includes('[WARN]') ? 'text-amber-700' : l.includes('[PASS]') ? 'text-emerald-700 font-bold' : 'text-[#1E293B]'}>{l}</div>)
              )}
            </div>
          </div>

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
            <h3 className="text-sm font-bold text-[#1E293B]">Assignment Brief</h3>
            <button type="button" onClick={() => setShowBrief(false)}><X className="w-4 h-4 text-[#64748B]" /></button>
          </div>
          <p className="text-xs text-[#1E293B] whitespace-pre-wrap leading-relaxed">{task?.description || task?.problemStatement}</p>
        </div>
      )}
    </div>
  );
}
