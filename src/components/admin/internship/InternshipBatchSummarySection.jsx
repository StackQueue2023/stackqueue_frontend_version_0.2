import React, { useState, useEffect, useCallback } from 'react';
import { Edit3, X, Users, Save, RefreshCw, Play, Square, Eye, Download, AlertCircle } from 'lucide-react';
import api from '../../../api/client';

export default function InternshipBatchSummarySection({
  refreshTrigger = 0,
  onTrackingChanged,
  onRequestPreviewPdf
}) {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);

  // Active Tracking Session State
  const [activeSession, setActiveSession] = useState(null);
  const [lastCompletedSession, setLastCompletedSession] = useState(null);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [trackingError, setTrackingError] = useState('');
  const [retrySessionId, setRetrySessionId] = useState('');

  // Batch Edit State
  const [editingBatch, setEditingBatch] = useState(null);
  const [batchForm, setBatchForm] = useState({ batchCode: '', courseName: '', duration: '', feePerStudent: '', collegeName: '' });
  const [savingBatch, setSavingBatch] = useState(false);
  const [batchError, setBatchError] = useState('');

  // Batch Students Modal State
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Individual Student Edit State
  const [editingStudent, setEditingStudent] = useState(null);
  const [studentForm, setStudentForm] = useState({ studentName: '', email: '', fee: '', paymentStatus: 'Unpaid' });
  const [savingStudent, setSavingStudent] = useState(false);

  const fetchBatches = useCallback(async () => {
    setLoading(true);
    try {
      const [batchRes, trackRes] = await Promise.all([
        api.get('/api/internship/batches?limit=100'),
        api.get('/api/internship/tracking/status')
      ]);
      if (batchRes.data?.success) {
        setBatches(batchRes.data.batches || []);
      }
      if (trackRes.data?.success) {
        setActiveSession(trackRes.data.activeSession || null);
      }
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  const handleStartTracking = async () => {
    setTrackingBusy(true);
    setTrackingError('');
    setLastCompletedSession(null);
    setRetrySessionId('');
    try {
      const res = await api.post('/api/internship/tracking/start');
      if (res.data?.success) {
        setActiveSession(res.data.activeSession);
        onTrackingChanged?.();
      }
    } catch (err) {
      setTrackingError(err.response?.data?.message || 'Failed to start tracking session.');
    } finally {
      setTrackingBusy(false);
    }
  };

  const handleEndTracking = async () => {
    setTrackingBusy(true);
    setTrackingError('');
    try {
      const res = await api.post('/api/internship/tracking/end');
      if (res.data?.success) {
        setActiveSession(null);
        setLastCompletedSession(res.data.session);
        onTrackingChanged?.();
      }
    } catch (err) {
      if (err.response?.data?.canRetryPdf && err.response?.data?.sessionId) {
        setRetrySessionId(err.response.data.sessionId);
      }
      setTrackingError(err.response?.data?.message || 'Failed to end tracking session.');
    } finally {
      setTrackingBusy(false);
    }
  };

  const handleRetryPdf = async () => {
    if (!retrySessionId) return;
    setTrackingBusy(true);
    setTrackingError('');
    try {
      const res = await api.post(`/api/internship/tracking/retry-pdf/${retrySessionId}`);
      if (res.data?.success) {
        setActiveSession(null);
        setLastCompletedSession(res.data.session);
        setRetrySessionId('');
        onTrackingChanged?.();
      }
    } catch (err) {
      setTrackingError(err.response?.data?.message || 'Retry PDF generation failed.');
    } finally {
      setTrackingBusy(false);
    }
  };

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
      setTrackingError(err.response?.data?.message || 'Failed to export PDF.');
    }
  };

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches, refreshTrigger]);

  const openBatchStudents = async (batch) => {
    setSelectedBatch(batch);
    setEditingStudent(null);
    setLoadingStudents(true);
    try {
      const res = await api.get(`/api/internship/batches/${batch._id}/students?limit=200`);
      if (res.data?.success) {
        setStudents(res.data.students || []);
      }
    } finally {
      setLoadingStudents(false);
    }
  };

  const openEditBatch = (e, batch) => {
    e?.stopPropagation();
    setBatchError('');
    setEditingBatch(batch);
    setBatchForm({
      batchCode: batch.batchCode || '',
      courseName: batch.courseName || '',
      duration: batch.duration || '',
      feePerStudent: batch.feePerStudent !== null && batch.feePerStudent !== undefined ? String(batch.feePerStudent) : '',
      collegeName: batch.collegeName || ''
    });
  };

  const handleSaveBatch = async (e) => {
    e.preventDefault();
    if (!editingBatch) return;
    setSavingBatch(true);
    setBatchError('');
    try {
      const res = await api.put(`/api/internship/batches/${editingBatch._id}`, {
        batchCode: batchForm.batchCode.trim(),
        courseName: batchForm.courseName.trim(),
        duration: batchForm.duration.trim(),
        feePerStudent: batchForm.feePerStudent === '' ? null : Number(batchForm.feePerStudent),
        collegeName: batchForm.collegeName.trim()
      });
      if (res.data?.success) {
        setEditingBatch(null);
        await fetchBatches();
        if (selectedBatch?._id === editingBatch._id && res.data.batch) {
          setSelectedBatch(res.data.batch);
        }
      }
    } catch (err) {
      setBatchError(err.response?.data?.message || 'Failed to update batch.');
    } finally {
      setSavingBatch(false);
    }
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSavingStudent(true);
    try {
      const feeNum = studentForm.fee === '' ? 0 : Number(studentForm.fee);
      const paidAmount = studentForm.paymentStatus === 'Fully Paid'
        ? feeNum
        : studentForm.paymentStatus === 'Unpaid'
        ? 0
        : editingStudent.paidAmount || 0;

      const res = await api.put(`/api/internship/students/${editingStudent._id}`, {
        studentName: studentForm.studentName.trim(),
        email: studentForm.email.trim(),
        fee: feeNum,
        paidAmount,
        paymentStatus: studentForm.paymentStatus
      });
      if (res.data?.success) {
        setStudents((prev) => prev.map((s) => (s._id === editingStudent._id ? res.data.student : s)));
        setEditingStudent(null);
        fetchBatches();
      }
    } finally {
      setSavingStudent(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            Course-Wise Batch Summary
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            Imported Google Sheet students grouped by College Name and Domain. Click any batch row to view or edit its students.
          </p>
          {activeSession && (
            <div className="mt-2 inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-900">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Active: <strong className="font-mono">{activeSession.sessionId}</strong></span>
              <span>• Started: {new Date(activeSession.startedAt).toLocaleString()}</span>
              <span>• Imports: <strong>{activeSession.imports?.length || 0}</strong></span>
              <span>• Batches: <strong>{activeSession.liveSummary?.totalBatches ?? 0}</strong></span>
              <span>• Students: <strong>{activeSession.liveSummary?.totalUniqueStudents ?? 0}</strong></span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStartTracking}
            disabled={trackingBusy || Boolean(activeSession)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Start Tracking</span>
          </button>

          <button
            type="button"
            onClick={handleEndTracking}
            disabled={trackingBusy || !activeSession}
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Square className="w-3.5 h-3.5" />
            <span>End Tracking</span>
          </button>

          {lastCompletedSession && (
            <>
              <button
                type="button"
                onClick={() => onRequestPreviewPdf?.(lastCompletedSession.sessionId)}
                className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview PDF</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportPdf(lastCompletedSession.sessionId)}
                className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export PDF</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={fetchBatches}
            disabled={loading}
            className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {trackingError && (
        <div className="px-5 py-2.5 bg-rose-50 border-b border-rose-200 text-xs text-rose-800 flex items-center justify-between">
          <span className="flex items-center gap-1.5"><AlertCircle className="w-4 h-4" /> {trackingError}</span>
          {retrySessionId && (
            <button type="button" onClick={handleRetryPdf} className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold">Retry PDF</button>
          )}
        </div>
      )}

      {/* EXACT 7-COLUMN MAIN BATCH SUMMARY TABLE */}
      <div className="w-full">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold">
              <th className="py-3 px-2.5 sm:px-3">BATCH NO</th>
              <th className="py-3 px-2.5 sm:px-3">DOMAIN</th>
              <th className="py-3 px-2.5 sm:px-3">DURATION</th>
              <th className="py-3 px-2.5 sm:px-3">FEES</th>
              <th className="py-3 px-2.5 sm:px-3">COLLEGE NAME</th>
              <th className="py-3 px-2.5 sm:px-3 text-right">STUDENTS COUNT</th>
              <th className="py-3 px-2.5 sm:px-3 text-right">TOTAL AMOUNT IN BATCH</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {batches.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400 font-medium">
                  {loading ? 'Loading batches...' : 'No batches imported yet. Use "Internship Students Add" to import from Google Sheets.'}
                </td>
              </tr>
            ) : (
              batches.map((b) => {
                const count = Number(b.totalStudents || 0);
                const hasFee = b.feePerStudent !== null && b.feePerStudent !== undefined && !Number.isNaN(Number(b.feePerStudent));
                const feeVal = hasFee ? Number(b.feePerStudent) : null;
                const totalAmount = b.totalExpectedFees !== undefined && b.totalExpectedFees !== null && Number(b.totalExpectedFees) > 0
                  ? Number(b.totalExpectedFees)
                  : (feeVal !== null ? feeVal * count : 0);

                return (
                  <tr
                    key={b._id}
                    onClick={() => openBatchStudents(b)}
                    className="hover:bg-purple-50/40 cursor-pointer transition group"
                  >
                    <td className="py-3 px-2.5 sm:px-3 font-mono font-bold text-purple-700">
                      <div className="flex items-start gap-1.5">
                        <span className="break-words">{b.batchName || b.batchCode}</span>
                        <button
                          type="button"
                          onClick={(e) => openEditBatch(e, b)}
                          title="Edit Batch"
                          className="opacity-70 group-hover:opacity-100 p-1 rounded hover:bg-purple-100 text-slate-500 hover:text-purple-700 shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-2.5 sm:px-3 font-bold text-slate-900">{b.internshipDomain || b.courseName || 'Not Available'}</td>
                    <td className="py-3 px-2.5 sm:px-3 text-slate-600">
                      {b.duration ? (
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          <span>{b.duration}</span>
                          {!['15 Days', '1 Month'].includes(b.duration) && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold">
                              Legacy
                            </span>
                          )}
                        </span>
                      ) : (
                        'Not Available'
                      )}
                    </td>
                    <td className="py-3 px-2.5 sm:px-3 font-mono font-semibold text-slate-800 whitespace-nowrap">
                      {feeVal !== null ? `₹${feeVal.toLocaleString('en-IN')}` : 'Not Available'}
                    </td>
                    <td className="py-3 px-2.5 sm:px-3 text-slate-700">{b.collegeName || 'Not Available'}</td>
                    <td className="py-3 px-2.5 sm:px-3 text-right font-mono font-black text-emerald-700">{count}</td>
                    <td className="py-3 px-2.5 sm:px-3 text-right font-mono font-black text-slate-900 whitespace-nowrap">
                      {totalAmount !== null ? `₹${totalAmount.toLocaleString('en-IN')}` : 'Not Available'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {batches.length > 0 && (
            <tfoot>
              <tr className="bg-purple-50/70 border-t-2 border-purple-200 font-black text-purple-900">
                <td colSpan={5} className="py-3 px-2.5 sm:px-3 text-right uppercase tracking-wider">
                  Overall Total ({batches.length} Batches)
                </td>
                <td className="py-3 px-2.5 sm:px-3 text-right font-mono">
                  {batches.reduce((s, b) => s + Number(b.totalStudents || 0), 0)}
                </td>
                <td className="py-3 px-2.5 sm:px-3 text-right font-mono whitespace-nowrap">
                  ₹{batches.reduce((s, b) => {
                    const c = Number(b.totalStudents || 0);
                    const f = b.feePerStudent !== null && b.feePerStudent !== undefined && !Number.isNaN(Number(b.feePerStudent)) ? Number(b.feePerStudent) : 0;
                    const amt = b.totalExpectedFees !== undefined && b.totalExpectedFees !== null && Number(b.totalExpectedFees) > 0 ? Number(b.totalExpectedFees) : f * c;
                    return s + amt;
                  }, 0).toLocaleString('en-IN')}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* BATCH EDIT MODAL */}
      {editingBatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900">Edit Batch — {editingBatch.batchCode}</h3>
              <button type="button" onClick={() => setEditingBatch(null)} className="text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
            </div>
            {batchError && <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">{batchError}</div>}
            <form onSubmit={handleSaveBatch} className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-bold text-slate-700">Batch No.</span>
                <input required value={batchForm.batchCode} onChange={(e) => setBatchForm({ ...batchForm, batchCode: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 font-mono uppercase" />
              </label>
              <label className="block space-y-1">
                <span className="font-bold text-slate-700">Domain</span>
                <input required value={batchForm.courseName} onChange={(e) => setBatchForm({ ...batchForm, courseName: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </label>
              <label className="block space-y-1">
                <span className="font-bold text-slate-700">Duration</span>
                <select
                  value={batchForm.duration}
                  onChange={(e) => setBatchForm({ ...batchForm, duration: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
                >
                  {batchForm.duration && !['15 Days', '1 Month'].includes(batchForm.duration) && (
                    <option value={batchForm.duration} disabled>
                      {batchForm.duration} (Legacy - Select 15 Days or 1 Month)
                    </option>
                  )}
                  {!batchForm.duration && (
                    <option value="" disabled>Select duration</option>
                  )}
                  <option value="15 Days">15 Days</option>
                  <option value="1 Month">1 Month</option>
                </select>
                {batchForm.duration && !['15 Days', '1 Month'].includes(batchForm.duration) && (
                  <p className="text-[11px] text-amber-700 font-medium">
                    Legacy duration detected. Choose 15 Days or 1 Month to update it.
                  </p>
                )}
              </label>
              <label className="block space-y-1">
                <span className="font-bold text-slate-700">Fees (Per Student)</span>
                <input type="number" min={0} value={batchForm.feePerStudent} onChange={(e) => setBatchForm({ ...batchForm, feePerStudent: e.target.value })} placeholder="Leave empty if Not Available" className="w-full border border-slate-200 rounded-lg px-3 py-2 font-mono" />
              </label>
              <label className="block space-y-1">
                <span className="font-bold text-slate-700">College Name</span>
                <input value={batchForm.collegeName} onChange={(e) => setBatchForm({ ...batchForm, collegeName: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
              </label>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setEditingBatch(null)} className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold text-slate-600">Cancel</button>
                <button type="submit" disabled={savingBatch} className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold flex items-center gap-1.5">
                  <Save className="w-3.5 h-3.5" /> {savingBatch ? 'Saving...' : 'Save Batch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BATCH STUDENT DETAILS MODAL */}
      {selectedBatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    {selectedBatch.batchCode} — {selectedBatch.courseName} ({selectedBatch.collegeName || 'Not Available'})
                  </h3>
                  <p className="text-xs text-slate-500">{students.length} Student(s) in Batch</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={(e) => openEditBatch(e, selectedBatch)} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-purple-700 hover:bg-purple-50 flex items-center gap-1">
                  <Edit3 className="w-3.5 h-3.5" /> Edit Batch
                </button>
                <button type="button" onClick={() => setSelectedBatch(null)} className="p-1.5 text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {loadingStudents ? (
                <div className="py-10 text-center text-xs text-slate-500">Loading batch students...</div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold">
                      <th className="py-2.5 px-3">Student Name</th>
                      <th className="py-2.5 px-3">Email</th>
                      <th className="py-2.5 px-3">Fee</th>
                      <th className="py-2.5 px-3">Payment Status</th>
                      <th className="py-2.5 px-3 text-right">Edit Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((st) => (
                      <tr key={st._id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-bold text-slate-900">{st.studentName}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">{st.email}</td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">₹{Number(st.fee || 0).toLocaleString('en-IN')}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            st.paymentStatus === 'Fully Paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : st.paymentStatus === 'Partially Paid'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            {st.paymentStatus || 'Unpaid'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStudent(st);
                              setStudentForm({
                                studentName: st.studentName || '',
                                email: st.email || '',
                                fee: String(st.fee ?? ''),
                                paymentStatus: st.paymentStatus || 'Unpaid'
                              });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[11px] inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {editingStudent && (
                <form onSubmit={handleSaveStudent} className="mt-4 p-4 rounded-2xl bg-purple-50/50 border border-purple-200 space-y-3 text-xs">
                  <div className="font-black text-slate-900">Edit Student: {editingStudent.studentName}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input required value={studentForm.studentName} onChange={(e) => setStudentForm({ ...studentForm, studentName: e.target.value })} placeholder="Student Name" className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5" />
                    <input required type="email" value={studentForm.email} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} placeholder="Email" className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono" />
                    <input type="number" min={0} value={studentForm.fee} onChange={(e) => setStudentForm({ ...studentForm, fee: e.target.value })} placeholder="Fee" className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono" />
                    <select value={studentForm.paymentStatus} onChange={(e) => setStudentForm({ ...studentForm, paymentStatus: e.target.value })} className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                      <option value="Unpaid">Unpaid</option>
                      <option value="Partially Paid">Partially Paid</option>
                      <option value="Fully Paid">Fully Paid</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingStudent(null)} className="px-3 py-1 rounded-lg border border-slate-200 bg-white font-bold">Cancel</button>
                    <button type="submit" disabled={savingStudent} className="px-3.5 py-1 rounded-lg bg-purple-600 text-white font-bold">
                      {savingStudent ? 'Saving...' : 'Save Student'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
