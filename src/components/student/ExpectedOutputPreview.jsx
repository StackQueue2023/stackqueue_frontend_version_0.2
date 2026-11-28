import React from 'react';
import { Eye, Layers, Network, FileText, Presentation, BarChart3, ShieldCheck } from 'lucide-react';
import { resolveStudioPreset } from '../../constants/creativeStudioTools';

/**
 * Dynamically renders a visual Reference Preview of the Expected Output
 * matching the assignment type (Design, Diagram, Report, Presentation, QA/Analytics).
 * Clearly marked as read-only reference preview, separate from student's editable work.
 */
export default function ExpectedOutputPreview({ task = {} }) {
  const preset = resolveStudioPreset(task);
  const ws = String(task.workspaceType || '').toUpperCase();
  const text = `${task.title || ''} ${task.topic || ''} ${task.domain || ''} ${task.outputFormat || ''}`.toLowerCase();

  const isPresentation = ws.includes('PRESENTATION') || text.includes('slide') || text.includes('powerpoint') || text.includes('presentation');
  const isDiagram = ws.includes('DIAGRAM') || ws.includes('CLOUD') || text.includes('topology') || text.includes('network') || text.includes('architecture') || text.includes('flowchart');
  const isReport = ws.includes('MARKETING') || ws.includes('QA') || ws.includes('SPREADSHEET') || text.includes('report') || text.includes('analysis') || text.includes('test case');

  const requirements = Array.isArray(task.designRequirements) && task.designRequirements.length > 0
    ? task.designRequirements
    : Array.isArray(task.expectedDeliverables) && task.expectedDeliverables.length > 0
    ? task.expectedDeliverables
    : [task.expectedOutput || task.outputFormat || 'Structured deliverable matching all rubric criteria'];

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 h-full flex flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-purple-600" />
          <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
            Expected Output Preview
          </span>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
          Reference Only (Read-Only)
        </span>
      </div>

      {/* Visual Reference Canvas / Structure */}
      <div className="flex-1 bg-white rounded-xl border border-dashed border-purple-200 p-4 flex flex-col justify-between gap-3">
        {isPresentation ? (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-purple-700">
              <Presentation className="w-3.5 h-3.5" />
              <span>Expected Slide Deck Structure</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {['Slide 1: Title & Objective', 'Slide 2: Core Analysis / Visuals', 'Slide 3: Summary & Takeaways'].map((s, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-purple-50/60 border border-purple-200 text-center space-y-1">
                  <div className="text-[10px] font-black text-purple-800">{s}</div>
                  <div className="h-2 bg-purple-200/70 rounded w-3/4 mx-auto" />
                  <div className="h-2 bg-purple-100 rounded w-1/2 mx-auto" />
                </div>
              ))}
            </div>
          </div>
        ) : isDiagram ? (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-700">
              <Network className="w-3.5 h-3.5" />
              <span>Expected Diagram / Architecture Flow</span>
            </div>
            <div className="flex flex-col items-center gap-2 py-2">
              <div className="px-4 py-2 rounded-xl bg-blue-50 border border-blue-300 text-[11px] font-bold text-blue-900">
                Entry / Gateway Node
              </div>
              <div className="w-0.5 h-4 bg-blue-300" />
              <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
                <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-center text-[11px] font-bold text-emerald-900">
                  Core Service / Switch
                </div>
                <div className="px-3 py-2 rounded-xl bg-purple-50 border border-purple-300 text-center text-[11px] font-bold text-purple-900">
                  Storage / Security Layer
                </div>
              </div>
            </div>
          </div>
        ) : isReport ? (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Expected Report / Matrix Layout</span>
            </div>
            <div className="space-y-2">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-800">
                1. Executive Summary & Scope ({task.topic || 'Topic'})
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-900 font-semibold">
                  Structured Evidence / Table
                </div>
                <div className="p-2.5 rounded-xl bg-purple-50/70 border border-purple-200 text-[11px] text-purple-900 font-semibold">
                  Recommendations & Metrics
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-purple-700">
              <Layers className="w-3.5 h-3.5" />
              <span>Expected Visual Deliverable ({preset.label})</span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-purple-200">
                <span className="text-[11px] font-bold text-slate-800">Header / Primary Frame</span>
                <span className="px-2 py-0.5 rounded bg-purple-600 text-white text-[10px] font-bold">Primary Action</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-[10px] font-semibold text-slate-600">
                  Organized Component Group
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-[10px] font-semibold text-slate-600">
                  Structured Hierarchy & Labels
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-slate-100 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Expected Deliverables Checklist</span>
          </div>
          <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600">
            {requirements.slice(0, 4).map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
