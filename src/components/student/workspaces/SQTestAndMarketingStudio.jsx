import React, { useState, useMemo } from 'react';
import {
  ArrowLeft, CheckSquare, Bug, Megaphone, Calendar, TrendingUp, Plus,
  Trash2, Download, Save, Send, CheckCircle2, AlertCircle, BookOpen, X
} from 'lucide-react';
import api from '../../../api/client';

export default function SQTestAndMarketingStudio({
  task,
  mode = 'qa', // qa | marketing
  isLocked = false,
  isSubmitting = false,
  submissionFeedback = null,
  onSubmitEvaluation,
  onBack
}) {
  const initialDraft = task?.draft?.studioDocument;

  // QA State
  const [testCases, setTestCases] = useState(() =>
    initialDraft?.testCases || [
      { id: 'TC-01', title: 'Valid User Login', steps: 'Enter valid email & password -> Click Login', expected: 'Redirect to Dashboard', actual: 'Redirected to Dashboard', status: 'Pass', priority: 'High' },
      { id: 'TC-02', title: 'Empty Password Validation', steps: 'Leave password blank -> Click Login', expected: 'Show inline error message', actual: '', status: 'Pending', priority: 'Medium' }
    ]
  );
  const [bugs, setBugs] = useState(() =>
    initialDraft?.bugs || [
      { id: 'BUG-01', linkedTc: 'TC-02', summary: 'Submit button stays enabled on blank input', severity: 'Major', status: 'Open' }
    ]
  );

  // Marketing State
  const [campaigns, setCampaigns] = useState(() =>
    initialDraft?.campaigns || [
      { id: 'CMP-1', name: 'Launch Awareness Campaign', channel: 'Meta Ads', objective: 'Lead Gen', budget: 15000, impressions: 120000, clicks: 3600, conversions: 240, revenue: 48000 }
    ]
  );
  const [calendarItems, setCalendarItems] = useState(() =>
    initialDraft?.calendarItems || [
      { id: 'CAL-1', date: '2026-12-01', channel: 'Instagram Carousel', topic: 'Product Walkthrough', status: 'Scheduled' },
      { id: 'CAL-2', date: '2026-12-03', channel: 'LinkedIn Article', topic: 'Industry Case Study', status: 'Draft' }
    ]
  );

  const [tab, setTab] = useState(mode === 'qa' ? 'cases' : 'campaigns');
  const [saveState, setSaveState] = useState('saved');
  const [showBrief, setShowBrief] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const qaStats = useMemo(() => {
    const pass = testCases.filter((t) => t.status === 'Pass').length;
    const fail = testCases.filter((t) => t.status === 'Fail').length;
    const blocked = testCases.filter((t) => t.status === 'Blocked').length;
    return { total: testCases.length, pass, fail, blocked };
  }, [testCases]);

  const mktStats = useMemo(() => {
    const spend = campaigns.reduce((s, c) => s + Number(c.budget || 0), 0);
    const clicks = campaigns.reduce((s, c) => s + Number(c.clicks || 0), 0);
    const impr = campaigns.reduce((s, c) => s + Number(c.impressions || 0), 0);
    const rev = campaigns.reduce((s, c) => s + Number(c.revenue || 0), 0);
    const ctr = impr ? ((clicks / impr) * 100).toFixed(2) : '0.00';
    const roas = spend ? (rev / spend).toFixed(2) : '0.00';
    return { spend, clicks, rev, ctr, roas };
  }, [campaigns]);

  const exportCsv = () => {
    const rows = mode === 'qa'
      ? [['ID', 'Title', 'Steps', 'Expected', 'Actual', 'Status', 'Priority'], ...testCases.map((t) => [t.id, t.title, t.steps, t.expected, t.actual, t.status, t.priority])]
      : [['ID', 'Campaign', 'Channel', 'Objective', 'Budget', 'Impressions', 'Clicks', 'Conversions', 'Revenue'], ...campaigns.map((c) => [c.id, c.name, c.channel, c.objective, c.budget, c.impressions, c.clicks, c.conversions, c.revenue])];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mode === 'qa' ? 'qa_test_suite' : 'marketing_campaigns'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = async () => {
    if (!task?._id) return;
    setSaveState('saving');
    try {
      const studioDocument = mode === 'qa'
        ? { type: 'QA_WORKSPACE', testCases, bugs }
        : { type: 'MARKETING_WORKSPACE', campaigns, calendarItems };
      await api.post(`/domain/tasks/${task._id}/save-draft`, {
        studioDocument,
        textAnswer: mode === 'qa' ? `QA Suite: ${testCases.length} cases, ${bugs.length} bugs` : `Marketing: ${campaigns.length} campaigns`
      });
      setSaveState('saved');
    } catch {
      setSaveState('error');
    }
  };

  const handleSubmit = async () => {
    if (mode === 'qa' && testCases.length === 0) {
      setErrorMsg('Add at least one test case before submitting.');
      return;
    }
    if (mode === 'marketing' && campaigns.length === 0) {
      setErrorMsg('Add at least one campaign before submitting.');
      return;
    }
    setErrorMsg('');
    const studioDocument = mode === 'qa'
      ? { type: 'QA_WORKSPACE', testCases, bugs, pages: [{ id: 'p1', name: 'QA Matrix', elements: testCases.map((t) => ({ id: t.id, type: 'card', text: `${t.id}: ${t.title} [${t.status}]` })) }] }
      : { type: 'MARKETING_WORKSPACE', campaigns, calendarItems, pages: [{ id: 'p1', name: 'Campaigns', elements: campaigns.map((c) => ({ id: c.id, type: 'card', text: `${c.name} (${c.channel})` })) }] };
    await onSubmitEvaluation?.({
      studioDocument,
      textAnswer: mode === 'qa'
        ? `QA Submission: ${qaStats.total} test cases (${qaStats.pass} Pass, ${qaStats.fail} Fail), ${bugs.length} bugs logged.`
        : `Marketing Submission: ${campaigns.length} campaigns, ROAS ${mktStats.roas}x, CTR ${mktStats.ctr}%, ${calendarItems.length} calendar items.`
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
              {mode === 'qa' ? <CheckSquare className="w-4 h-4 text-white" /> : <Megaphone className="w-4 h-4 text-white" />}
            </div>
            <div>
              <div className="text-xs font-bold">{mode === 'qa' ? 'STACK QUEUE Software Testing & QA Studio' : 'STACK QUEUE Digital Marketing Studio'}</div>
              <div className="text-[10px] text-[#64748B] truncate max-w-xs">{task?.title}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={exportCsv} className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-semibold flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5 text-blue-600" /> Export CSV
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

      {/* Sub-navigation Tabs */}
      <div className="h-11 shrink-0 bg-[#F8FAFC] border-b border-[#E2E8F0] px-4 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {mode === 'qa' ? (
            <>
              <button type="button" onClick={() => setTab('cases')} className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${tab === 'cases' ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white' : 'bg-white border border-[#E2E8F0] text-[#1E293B]'}`}>
                <CheckSquare className="w-3.5 h-3.5" /> Test Cases ({testCases.length})
              </button>
              <button type="button" onClick={() => setTab('bugs')} className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${tab === 'bugs' ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white' : 'bg-white border border-[#E2E8F0] text-[#1E293B]'}`}>
                <Bug className="w-3.5 h-3.5" /> Bug Tracker ({bugs.length})
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setTab('campaigns')} className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${tab === 'campaigns' ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white' : 'bg-white border border-[#E2E8F0] text-[#1E293B]'}`}>
                <Megaphone className="w-3.5 h-3.5" /> Campaigns & ROI ({campaigns.length})
              </button>
              <button type="button" onClick={() => setTab('calendar')} className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${tab === 'calendar' ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white' : 'bg-white border border-[#E2E8F0] text-[#1E293B]'}`}>
                <Calendar className="w-3.5 h-3.5" /> Content Calendar ({calendarItems.length})
              </button>
            </>
          )}
        </div>

        <div className="text-xs text-[#64748B] font-medium">
          {mode === 'qa'
            ? `Pass: ${qaStats.pass} | Fail: ${qaStats.fail} | Blocked: ${qaStats.blocked}`
            : `Spend: ₹${mktStats.spend.toLocaleString()} | CTR: ${mktStats.ctr}% | ROAS: ${mktStats.roas}x`}
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 overflow-auto bg-[#F8FAFC] p-5">
        <div className="max-w-6xl mx-auto space-y-4">
          {mode === 'qa' && tab === 'cases' && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Test Case Matrix</h3>
                <button
                  type="button"
                  onClick={() => setTestCases((p) => [...p, { id: `TC-0${p.length + 1}`, title: 'New Test Case', steps: '', expected: '', actual: '', status: 'Pending', priority: 'Medium' }])}
                  className="px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 text-xs font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Test Case
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left">
                      <th className="p-2">ID</th><th className="p-2">Title</th><th className="p-2">Steps</th><th className="p-2">Expected</th><th className="p-2">Actual</th><th className="p-2">Status</th><th className="p-2">Priority</th><th className="p-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {testCases.map((tc, i) => (
                      <tr key={tc.id + i} className="border-b border-[#E2E8F0]">
                        <td className="p-1.5 font-mono font-bold text-violet-700">{tc.id}</td>
                        <td className="p-1.5"><input value={tc.title} onChange={(e) => setTestCases((p) => p.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)))} className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-1" /></td>
                        <td className="p-1.5"><input value={tc.steps} onChange={(e) => setTestCases((p) => p.map((x, idx) => (idx === i ? { ...x, steps: e.target.value } : x)))} className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-1" /></td>
                        <td className="p-1.5"><input value={tc.expected} onChange={(e) => setTestCases((p) => p.map((x, idx) => (idx === i ? { ...x, expected: e.target.value } : x)))} className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-1" /></td>
                        <td className="p-1.5"><input value={tc.actual} onChange={(e) => setTestCases((p) => p.map((x, idx) => (idx === i ? { ...x, actual: e.target.value } : x)))} className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-1" /></td>
                        <td className="p-1.5">
                          <select value={tc.status} onChange={(e) => setTestCases((p) => p.map((x, idx) => (idx === i ? { ...x, status: e.target.value } : x)))} className="bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-1">
                            <option>Pending</option><option>Pass</option><option>Fail</option><option>Blocked</option>
                          </select>
                        </td>
                        <td className="p-1.5">
                          <select value={tc.priority} onChange={(e) => setTestCases((p) => p.map((x, idx) => (idx === i ? { ...x, priority: e.target.value } : x)))} className="bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-1">
                            <option>High</option><option>Medium</option><option>Low</option>
                          </select>
                        </td>
                        <td className="p-1.5"><button type="button" onClick={() => setTestCases((p) => p.filter((_, idx) => idx !== i))} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {mode === 'qa' && tab === 'bugs' && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Defect & Bug Log</h3>
                <button
                  type="button"
                  onClick={() => setBugs((p) => [...p, { id: `BUG-0${p.length + 1}`, linkedTc: 'TC-01', summary: 'New Defect', severity: 'Major', status: 'Open' }])}
                  className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Log Bug
                </button>
              </div>
              {bugs.map((b, i) => (
                <div key={b.id + i} className="grid grid-cols-5 gap-2 items-center p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                  <span className="font-mono font-bold text-rose-700">{b.id}</span>
                  <input value={b.summary} onChange={(e) => setBugs((p) => p.map((x, idx) => (idx === i ? { ...x, summary: e.target.value } : x)))} className="col-span-2 bg-white border border-[#E2E8F0] rounded px-2 py-1" />
                  <select value={b.severity} onChange={(e) => setBugs((p) => p.map((x, idx) => (idx === i ? { ...x, severity: e.target.value } : x)))} className="bg-white border border-[#E2E8F0] rounded px-2 py-1">
                    <option>Critical</option><option>Major</option><option>Minor</option>
                  </select>
                  <div className="flex items-center justify-between gap-2">
                    <select value={b.status} onChange={(e) => setBugs((p) => p.map((x, idx) => (idx === i ? { ...x, status: e.target.value } : x)))} className="bg-white border border-[#E2E8F0] rounded px-2 py-1 flex-1">
                      <option>Open</option><option>In Progress</option><option>Resolved</option>
                    </select>
                    <button type="button" onClick={() => setBugs((p) => p.filter((_, idx) => idx !== i))} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {mode === 'marketing' && tab === 'campaigns' && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Campaign & ROI Planner</h3>
                <button
                  type="button"
                  onClick={() => setCampaigns((p) => [...p, { id: `CMP-${p.length + 1}`, name: 'New Campaign', channel: 'Google Search', objective: 'Conversions', budget: 10000, impressions: 50000, clicks: 1500, conversions: 90, revenue: 25000 }])}
                  className="px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 text-xs font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Campaign
                </button>
              </div>
              <div className="space-y-2">
                {campaigns.map((c, i) => (
                  <div key={c.id + i} className="grid grid-cols-7 gap-2 items-center p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                    <input value={c.name} onChange={(e) => setCampaigns((p) => p.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)))} className="col-span-2 bg-white border border-[#E2E8F0] rounded px-2 py-1 font-semibold" />
                    <input value={c.channel} onChange={(e) => setCampaigns((p) => p.map((x, idx) => (idx === i ? { ...x, channel: e.target.value } : x)))} className="bg-white border border-[#E2E8F0] rounded px-2 py-1" />
                    <input type="number" value={c.budget} onChange={(e) => setCampaigns((p) => p.map((x, idx) => (idx === i ? { ...x, budget: Number(e.target.value) } : x)))} className="bg-white border border-[#E2E8F0] rounded px-2 py-1" title="Budget" />
                    <input type="number" value={c.clicks} onChange={(e) => setCampaigns((p) => p.map((x, idx) => (idx === i ? { ...x, clicks: Number(e.target.value) } : x)))} className="bg-white border border-[#E2E8F0] rounded px-2 py-1" title="Clicks" />
                    <input type="number" value={c.revenue} onChange={(e) => setCampaigns((p) => p.map((x, idx) => (idx === i ? { ...x, revenue: Number(e.target.value) } : x)))} className="bg-white border border-[#E2E8F0] rounded px-2 py-1" title="Revenue" />
                    <button type="button" onClick={() => setCampaigns((p) => p.filter((_, idx) => idx !== i))} className="text-rose-600 justify-self-end"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mode === 'marketing' && tab === 'calendar' && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Content Calendar</h3>
                <button
                  type="button"
                  onClick={() => setCalendarItems((p) => [...p, { id: `CAL-${p.length + 1}`, date: '2026-12-05', channel: 'YouTube Short', topic: 'New Content', status: 'Draft' }])}
                  className="px-3 py-1.5 rounded-lg bg-pink-50 text-pink-700 border border-pink-200 text-xs font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Post
                </button>
              </div>
              {calendarItems.map((item, i) => (
                <div key={item.id + i} className="grid grid-cols-5 gap-2 items-center p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                  <input type="date" value={item.date} onChange={(e) => setCalendarItems((p) => p.map((x, idx) => (idx === i ? { ...x, date: e.target.value } : x)))} className="bg-white border border-[#E2E8F0] rounded px-2 py-1" />
                  <input value={item.channel} onChange={(e) => setCalendarItems((p) => p.map((x, idx) => (idx === i ? { ...x, channel: e.target.value } : x)))} className="bg-white border border-[#E2E8F0] rounded px-2 py-1" />
                  <input value={item.topic} onChange={(e) => setCalendarItems((p) => p.map((x, idx) => (idx === i ? { ...x, topic: e.target.value } : x)))} className="col-span-2 bg-white border border-[#E2E8F0] rounded px-2 py-1" />
                  <div className="flex items-center gap-2">
                    <select value={item.status} onChange={(e) => setCalendarItems((p) => p.map((x, idx) => (idx === i ? { ...x, status: e.target.value } : x)))} className="bg-white border border-[#E2E8F0] rounded px-2 py-1 flex-1">
                      <option>Draft</option><option>Scheduled</option><option>Published</option>
                    </select>
                    <button type="button" onClick={() => setCalendarItems((p) => p.filter((_, idx) => idx !== i))} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {submissionFeedback && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Score: <strong>{submissionFeedback.score ?? 0}%</strong> — {submissionFeedback.feedback}</span>
            </div>
          )}
        </div>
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
