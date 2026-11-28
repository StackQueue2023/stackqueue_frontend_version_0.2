import React, { useState, useEffect } from 'react';
import { X, Save, Sliders } from 'lucide-react';
import api from '../../api/client';

const ENV_TYPES = [
  { id: 'uiux_figma', label: 'UI/UX Design Studio (Visual Editor)' },
  { id: 'data_analytics', label: 'Data Analytics & Spreadsheet Studio' },
  { id: 'bi_dashboard', label: 'Business Analytics & BI Studio' },
  { id: 'network_security', label: 'Networking & Security Topology Studio' },
  { id: 'cloud_aws', label: 'Cloud Architecture Studio' },
  { id: 'manual_testing', label: 'Software Testing & QA Studio' },
  { id: 'marketing_workspace', label: 'Digital Marketing Studio' },
  { id: 'rpa_designer', label: 'RPA Workflow Designer' },
  { id: 'cad_solidworks', label: '3D Parametric CAD Studio' }
];

const STRATEGIES = [
  'UIUX_DOM_RUBRIC',
  'DATA_ANALYTICS_EVAL',
  'CLOUD_ARCH_EVAL',
  'CYBER_DEFENSE_EVAL',
  'MANUAL_TESTING_EVAL',
  'RPA_WORKFLOW_EVAL',
  'CAD_GEOMETRY_EVAL',
  'COMPILER_TEST_CASES'
];

export default function AdminWorkspaceConfigModal({ course, onClose, onSaved }) {
  const [environmentType, setEnvironmentType] = useState('uiux_figma');
  const [validationStrategy, setValidationStrategy] = useState('UIUX_DOM_RUBRIC');
  const [classification, setClassification] = useState('non-coding');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!course?._id) return;
    api.get(`/workspace/config/${course._id}`)
      .then((res) => {
        const cfg = res.data?.config;
        if (cfg) {
          if (cfg.environmentType) setEnvironmentType(cfg.environmentType);
          if (cfg.validationStrategy) setValidationStrategy(cfg.validationStrategy);
          if (cfg.classification) setClassification(cfg.classification);
        }
      })
      .catch(() => {});
  }, [course?._id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const selected = ENV_TYPES.find((e) => e.id === environmentType);
      await api.put(`/workspace/config/${course._id}`, {
        courseTitle: course.title,
        courseSlug: course.slug || course.title?.toLowerCase().replace(/\s+/g, '-'),
        classification,
        environmentType,
        environmentName: selected?.label || environmentType,
        validationStrategy
      });
      onSaved?.();
      onClose?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-2xl w-full max-w-md p-5 space-y-4 text-[#1E293B]">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Sliders className="w-4 h-4 text-violet-600" />
            <span>Workspace Feature Control — {course?.title}</span>
          </div>
          <button type="button" onClick={onClose} className="text-[#64748B] hover:text-[#1E293B]"><X className="w-4 h-4" /></button>
        </div>

        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold text-[#64748B]">Course Classification</span>
            <select value={classification} onChange={(e) => setClassification(e.target.value)} className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
              <option value="non-coding">Non-Coding Studio</option>
              <option value="hybrid">Hybrid (Studio + Script)</option>
              <option value="coding">Coding Compiler</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-semibold text-[#64748B]">Assigned Workspace Studio</span>
            <select value={environmentType} onChange={(e) => setEnvironmentType(e.target.value)} className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
              {ENV_TYPES.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-semibold text-[#64748B]">Evaluation Rubric Strategy</span>
            <select value={validationStrategy} onChange={(e) => setValidationStrategy(e.target.value)} className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
              {STRATEGIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold">Cancel</button>
          <button type="button" onClick={handleSave} disabled={saving} className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-pink-500 to-violet-600 text-white text-xs font-bold flex items-center gap-1.5">
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>
    </div>
  );
}
