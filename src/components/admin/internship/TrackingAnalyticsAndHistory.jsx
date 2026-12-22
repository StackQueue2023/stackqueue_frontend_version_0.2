import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3, History, Eye, Download, X, Filter, RefreshCw,
  FileText, Layers, Users, Building2, BookOpen, IndianRupee
} from 'lucide-react';
import api from '../../../api/client';

const PALETTE = ['#D8C4FF', '#FFC4DF', '#C5D9FF', '#C5F0DC', '#FFE0B8', '#C5EBF5'];

function InteractiveBarChart({ title, items = [], labelKey, valueKey, formatVal = (v) => v, onSelect }) {
  const maxVal = Math.max(1, ...items.map((i) => Number(i[valueKey] || 0)));
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
      <div className="text-xs font-black text-slate-900">{title}</div>
      {items.length === 0 ? (
        <div className="py-8 text-center text-[11px] text-slate-400">No data for selected filters</div>
      ) : (
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {items.map((item, idx) => {
            const val = Number(item[valueKey] || 0);
            const pct = Math.max(4, Math.round((val / maxVal) * 100));
            return (
              <button
                key={String(item[labelKey]) + idx}
                type="button"
                onClick={() => onSelect?.(item)}
                className="w-full text-left group cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] mb-0.5">
                  <span className="font-semibold text-slate-700 group-hover:text-purple-700 truncate max-w-[65%]">{item[labelKey]}</span>
                  <span className="font-mono font-bold text-slate-900">{formatVal(val)}</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100/70 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: PALETTE[idx % PALETTE.length] }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function InteractivePieChart({ title, items = [], labelKey, valueKey, onSelect }) {
  const total = items.reduce((s, i) => s + Number(i[valueKey] || 0), 0);
  let cumAngle = 0;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
      <div className="text-xs font-black text-slate-900">{title}</div>
      {items.length === 0 || total === 0 ? (
        <div className="py-8 text-center text-[11px] text-slate-400">No data for selected filters</div>
      ) : (
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 100 100" className="w-28 h-28 shrink-0">
            {items.map((item, idx) => {
              const val = Number(item[valueKey] || 0);
              const sliceAngle = (val / total) * 360;
              const startRad = ((cumAngle - 90) * Math.PI) / 180;
              const endRad = ((cumAngle + sliceAngle - 90) * Math.PI) / 180;
              cumAngle += sliceAngle;
              if (sliceAngle >= 359.9) {
                return (
                  <circle
                    key={idx}
                    cx="50"
                    cy="50"
                    r="42"
                    fill={PALETTE[idx % PALETTE.length]}
                    className="cursor-pointer hover:opacity-85"
                    onClick={() => onSelect?.(item)}
                  />
                );
              }
              const x1 = 50 + 42 * Math.cos(startRad);
              const y1 = 50 + 42 * Math.sin(startRad);
              const x2 = 50 + 42 * Math.cos(endRad);
              const y2 = 50 + 42 * Math.sin(endRad);
              const largeArc = sliceAngle > 180 ? 1 : 0;
              const d = `M 50 50 L ${x1} ${y1} A 42 42 0 ${largeArc} 1 ${x2} ${y2} Z`;
              return (
                <path
                  key={idx}
                  d={d}
                  fill={PALETTE[idx % PALETTE.length]}
                  className="cursor-pointer hover:opacity-85"
                  onClick={() => onSelect?.(item)}
                />
              );
            })}
          </svg>
          <div className="flex-1 space-y-1 text-[11px] max-h-28 overflow-y-auto">
            {items.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelect?.(item)}
                className="w-full flex items-center justify-between hover:bg-slate-50 px-1.5 py-0.5 rounded cursor-pointer"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PALETTE[idx % PALETTE.length] }} />
                  <span className="truncate text-slate-700 font-medium">{item[labelKey]}</span>
                </span>
                <span className="font-mono font-bold text-slate-900">{item[valueKey]}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackingAnalyticsAndHistory({ refreshTrigger = 0, externalPreviewSessionId = null, onClearExternalPreview, showAnalytics = true, showHistory = true }) {
  const [sessions, setSessions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);

  // Filters
  const [sessionFilter, setSessionFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const [batchFilter, setBatchFilter] = useState('');

  // Drilldown & Modals
  const [drilldown, setDrilldown] = useState(null);
  const [sessionDetail, setSessionDetail] = useState(null);
  const [previewPdfState, setPreviewPdfState] = useState(null); // { sessionId, blobUrl }

  const loadSessionsAndAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        sessionFilter,
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        ...(collegeFilter && { college: collegeFilter }),
        ...(domainFilter && { domain: domainFilter }),
        ...(batchFilter && { batchNo: batchFilter })
      });

      const [sessRes, anaRes] = await Promise.all([
        api.get('/api/internship/tracking/sessions'),
        api.get(`/api/internship/tracking/analytics?${params.toString()}`)
      ]);
      if (sessRes.data?.success) setSessions(sessRes.data.sessions || []);
      if (anaRes.data?.success) setAnalytics(anaRes.data);
    } finally {
      setLoading(false);
    }
  }, [sessionFilter, startDate, endDate, collegeFilter, domainFilter, batchFilter]);

  useEffect(() => {
    loadSessionsAndAnalytics();
  }, [loadSessionsAndAnalytics, refreshTrigger]);

  const extractBlobError = async (err, fallback) => {
    try {
      if (err?.response?.data instanceof Blob) {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed?.message) return parsed.message;
      }
    } catch (_) {}
    return err?.response?.data?.message || fallback;
  };

  const handlePreviewPdf = useCallback(async (sessionId) => {
    try {
      const res = await api.get(`/api/internship/tracking/sessions/${sessionId}/pdf`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      setPreviewPdfState({ sessionId, blobUrl });
    } catch (err) {
      alert(await extractBlobError(err, 'PDF is not available for this session.'));
    }
  }, []);

  useEffect(() => {
    if (externalPreviewSessionId) {
      handlePreviewPdf(externalPreviewSessionId);
      onClearExternalPreview?.();
    }
  }, [externalPreviewSessionId, handlePreviewPdf, onClearExternalPreview]);

  const handleExportPdf = async (sessionId) => {
    try {
      const res = await api.get(`/api/internship/tracking/sessions/${sessionId}/pdf?download=true`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `STACK_QUEUE_Batch_Report_${sessionId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(await extractBlobError(err, 'Failed to export PDF.'));
    }
  };

  const handleViewDetails = async (sessionId) => {
    const res = await api.get(`/api/internship/tracking/sessions/${sessionId}`);
    if (res.data?.success) setSessionDetail(res.data);
  };

  const summary = analytics?.summary || {};
  const batches = analytics?.batches || [];
  const byDomain = analytics?.byDomain || [];
  const byCollege = analytics?.byCollege || [];
  const imports = analytics?.imports || [];

  const uniqueColleges = Array.from(new Set(batches.map((b) => b.collegeName).filter(Boolean)));
  const uniqueDomains = Array.from(new Set(batches.map((b) => b.domain).filter(Boolean)));
  const uniqueBatchNos = Array.from(new Set(batches.map((b) => b.batchNo).filter(Boolean)));

  return (
    <div className="space-y-6">
      {/* DATA ANALYTICS DASHBOARD */}
      {showAnalytics && (
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">Google Sheet Tracking Data Analytics</h2>
              <p className="text-xs text-slate-500">Synchronized with finalized tracking session snapshots &amp; consolidated PDF totals</p>
            </div>
          </div>

          {/* Session & Dimension Filters */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select value={sessionFilter} onChange={(e) => setSessionFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold">
              <option value="all">All Sessions</option>
              <option value="current">Current Active Session</option>
              <option value="previous">Previous Completed Sessions</option>
              {sessions.map((s) => (
                <option key={s.sessionId} value={s.sessionId}>{s.sessionId} ({s.status})</option>
              ))}
            </select>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5" title="Start Date" />
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5" title="End Date" />
            <select value={collegeFilter} onChange={(e) => setCollegeFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              <option value="">All Colleges</option>
              {uniqueColleges.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              <option value="">All Domains</option>
              {uniqueDomains.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              <option value="">All Batches</option>
              {uniqueBatchNos.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <button type="button" onClick={loadSessionsAndAnalytics} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* 6 Overall Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Batches', val: summary.totalBatches ?? 0, icon: Layers, cls: 'text-purple-700 bg-purple-50 border-purple-200' },
            { label: 'Total Students', val: summary.totalStudents ?? 0, icon: Users, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
            { label: 'Total Colleges', val: summary.totalColleges ?? 0, icon: Building2, cls: 'text-blue-700 bg-blue-50 border-blue-200' },
            { label: 'Total Domains', val: summary.totalDomains ?? 0, icon: BookOpen, cls: 'text-pink-700 bg-pink-50 border-pink-200' },
            { label: 'Sheet Imports', val: summary.totalImports ?? 0, icon: FileText, cls: 'text-amber-700 bg-amber-50 border-amber-200' },
            { label: 'Overall Total', val: `₹${(summary.overallTotalAmount ?? 0).toLocaleString('en-IN')}`, icon: IndianRupee, cls: 'text-slate-900 bg-slate-50 border-slate-200' }
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.label} className={`rounded-2xl p-3.5 border ${c.cls}`}>
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider opacity-80">
                  <span>{c.label}</span>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="text-lg font-black font-mono mt-1">{c.val}</div>
              </div>
            );
          })}
        </div>

        {/* Interactive Charts Grid: Domain, College, Batch */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <InteractiveBarChart title="Students Count by Domain" items={byDomain} labelKey="domain" valueKey="studentsCount" onSelect={(d) => setDrilldown({ title: `Domain: ${d.domain}`, batches: d.batches })} />
          <InteractivePieChart title="Batch Count by Domain" items={byDomain} labelKey="domain" valueKey="batchCount" onSelect={(d) => setDrilldown({ title: `Domain: ${d.domain}`, batches: d.batches })} />
          <InteractiveBarChart title="Total Amount by Domain" items={byDomain} labelKey="domain" valueKey="totalAmount" formatVal={(v) => `₹${v.toLocaleString('en-IN')}`} onSelect={(d) => setDrilldown({ title: `Domain: ${d.domain}`, batches: d.batches })} />

          <InteractiveBarChart title="Students Count by College" items={byCollege} labelKey="collegeName" valueKey="studentsCount" onSelect={(c) => setDrilldown({ title: `College: ${c.collegeName}`, batches: c.batches })} />
          <InteractiveBarChart title="Batch Count by College" items={byCollege} labelKey="collegeName" valueKey="batchCount" onSelect={(c) => setDrilldown({ title: `College: ${c.collegeName}`, batches: c.batches })} />
          <InteractivePieChart title="Course Distribution by College" items={byCollege.map((c) => ({ ...c, courseCount: c.courses?.length || 0 }))} labelKey="collegeName" valueKey="courseCount" onSelect={(c) => setDrilldown({ title: `College: ${c.collegeName}`, batches: c.batches })} />

          <InteractiveBarChart title="Total Amount per Batch" items={batches.map((b) => ({ ...b, totalNum: b.totalAmountInBatch ?? 0 }))} labelKey="batchNo" valueKey="totalNum" formatVal={(v) => `₹${v.toLocaleString('en-IN')}`} onSelect={(b) => setDrilldown({ title: `Batch: ${b.batchNo}`, batches: [b] })} />
        </div>

        {/* Import Analytics Strip */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div><span className="text-slate-500">Total Imports:</span> <strong className="font-mono text-slate-900">{summary.totalImports ?? 0}</strong></div>
          <div><span className="text-slate-500">New Student Records:</span> <strong className="font-mono text-emerald-700">{summary.newRecords ?? 0}</strong></div>
          <div><span className="text-slate-500">Updated Records:</span> <strong className="font-mono text-blue-700">{summary.updatedRecords ?? 0}</strong></div>
          <div><span className="text-slate-500">Duplicates Prevented:</span> <strong className="font-mono text-purple-700">{summary.duplicatesPrevented ?? 0}</strong></div>
        </div>

        {/* Chart Click Drilldown Card */}
        {drilldown && (
          <div className="bg-purple-50/60 border border-purple-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-purple-900">Drilldown — {drilldown.title}</span>
              <button type="button" onClick={() => setDrilldown(null)} className="text-purple-700"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
              {(drilldown.batches || []).map((b) => (
                <div key={b.batchNo} className="bg-white border border-purple-200 rounded-xl p-2.5 space-y-0.5">
                  <div className="font-mono font-bold text-purple-700">{b.batchNo} • {b.domain}</div>
                  <div className="text-slate-600">{b.collegeName}</div>
                  <div className="font-mono text-[11px]">
                    Students: <strong>{b.studentsCount}</strong> | Fees: <strong>{b.fees !== null ? `₹${b.fees}` : 'N/A'}</strong> | Total: <strong>{b.totalAmountInBatch !== null ? `₹${b.totalAmountInBatch.toLocaleString('en-IN')}` : 'N/A'}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      {/* TRACKING HISTORY SECTION */}
      {showHistory && (
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">Tracking History</h2>
            <p className="text-xs text-slate-500">Immutable completed tracking sessions and archived PDF reports</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold">
                <th className="py-3 px-4">Session ID</th>
                <th className="py-3 px-4">Start Date</th>
                <th className="py-3 px-4">End Date</th>
                <th className="py-3 px-4 text-right">Total Batches</th>
                <th className="py-3 px-4 text-right">Total Students</th>
                <th className="py-3 px-4 text-right">Total Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sessions.length === 0 ? (
                <tr><td colSpan={8} className="py-8 text-center text-slate-400">No tracking sessions recorded yet.</td></tr>
              ) : (
                sessions.map((s) => {
                  const sum = s.snapshot?.summary || {};
                  return (
                    <tr key={s._id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-purple-700">{s.sessionId}</td>
                      <td className="py-3 px-4 text-slate-600">{s.startedAt ? new Date(s.startedAt).toLocaleString() : '—'}</td>
                      <td className="py-3 px-4 text-slate-600">{s.endedAt ? new Date(s.endedAt).toLocaleString() : 'In Progress'}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold">{sum.totalBatches ?? s.batchIds?.length ?? 0}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold">{sum.totalUniqueStudents ?? 0}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold">₹{(sum.overallTotalAmount ?? 0).toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'
                        }`}>{s.status}</span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button type="button" onClick={() => handleViewDetails(s.sessionId)} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 cursor-pointer">View Details</button>
                        {s.status === 'Completed' && (
                          <>
                            <button type="button" onClick={() => handlePreviewPdf(s.sessionId)} className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 font-bold text-blue-700 inline-flex items-center gap-1 cursor-pointer">
                              <Eye className="w-3 h-3" /> Preview PDF
                            </button>
                            <button type="button" onClick={() => handleExportPdf(s.sessionId)} className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 font-bold text-white inline-flex items-center gap-1 cursor-pointer">
                              <Download className="w-3 h-3" /> Export PDF
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* PREVIEW PDF MODAL */}
      {previewPdfState && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="font-black text-sm text-slate-900">
                PDF Preview — STACK_QUEUE_Batch_Report_{previewPdfState.sessionId}.pdf
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleExportPdf(previewPdfState.sessionId)}
                  className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewPdfState.blobUrl);
                    setPreviewPdfState(null);
                  }}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <iframe title="Session PDF Preview" src={previewPdfState.blobUrl} className="flex-1 w-full border-0" />
          </div>
        </div>
      )}

      {/* SESSION DETAILS MODAL */}
      {sessionDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <div>
                <h3 className="text-sm font-black text-slate-900">Session Snapshot — {sessionDetail.session?.sessionId}</h3>
                <p className="text-xs text-slate-500">
                  {sessionDetail.summary?.totalBatches ?? 0} Batches • {sessionDetail.summary?.totalUniqueStudents ?? 0} Students • Overall Total: ₹{(sessionDetail.summary?.overallTotalAmount ?? 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePreviewPdf(sessionDetail.session?.sessionId)}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportPdf(sessionDetail.session?.sessionId)}
                  className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export PDF</span>
                </button>
                <button type="button" onClick={() => setSessionDetail(null)} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold">
                    <th className="py-2 px-3">BATCH NO</th>
                    <th className="py-2 px-3">DOMAIN</th>
                    <th className="py-2 px-3">DURATION</th>
                    <th className="py-2 px-3">FEES</th>
                    <th className="py-2 px-3">COLLEGE NAME</th>
                    <th className="py-2 px-3 text-right">STUDENTS COUNT</th>
                    <th className="py-2 px-3 text-right">TOTAL AMOUNT IN BATCH</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(sessionDetail.batches || []).map((b) => (
                    <tr key={b.batchNo}>
                      <td className="py-2 px-3 font-mono font-bold text-purple-700">{b.batchNo}</td>
                      <td className="py-2 px-3 font-semibold">{b.domain}</td>
                      <td className="py-2 px-3">{b.duration}</td>
                      <td className="py-2 px-3 font-mono">{b.fees !== null ? `₹${b.fees}` : 'Not Available'}</td>
                      <td className="py-2 px-3">{b.collegeName}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold">{b.studentsCount}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold">{b.totalAmountInBatch !== null ? `₹${b.totalAmountInBatch.toLocaleString('en-IN')}` : 'Not Available'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
