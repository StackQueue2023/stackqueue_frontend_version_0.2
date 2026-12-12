import React, { useState } from 'react';
import api from '../../../api/client';
import {
  FileSpreadsheet, CheckCircle2, AlertTriangle, AlertCircle,
  X, ArrowRight, Loader2, Users, Database, ShieldCheck,
  Check, RefreshCw, Upload, FileText, ExternalLink
} from 'lucide-react';

export default function InternshipStudentsAddModal({ isOpen, onClose, onSuccess }) {
  const [sheetUrl, setSheetUrl] = useState('');
  const [courseOverride, setCourseOverride] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [previewError, setPreviewError] = useState(null);

  const [importing, setImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState(null);
  const [reportTitle, setReportTitle] = useState('Internship Batch Student Report');
  const [reportDateRange, setReportDateRange] = useState('25.11.2026 - 10.12.2026');
  const [showReportPreview, setShowReportPreview] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Per-row individual editing state (keyed by row index)
  const [editingRowIdx, setEditingRowIdx] = useState(null);
  const [editRowForm, setEditRowForm] = useState(null);
  const [savingRow, setSavingRow] = useState(false);

  // PDF Syllabus Upload after batch creation
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfSuccess, setPdfSuccess] = useState(null);

  if (!isOpen) return null;

  const handleFetchPreview = async (e) => {
    e?.preventDefault();
    const trimmedUrl = sheetUrl.trim();
    if (!trimmedUrl) {
      setPreviewError('Please enter a valid Google Sheet URL.');
      return;
    }

    setLoadingPreview(true);
    setPreviewError(null);
    setPreviewData(null);
    setImportSuccess(null);

    try {
      const res = await api.post('/api/internship/preview-sheet', {
        googleSheetUrl: trimmedUrl,
        sheetUrl: trimmedUrl,
        courseOverride: courseOverride.trim() || undefined
      });

      if (res.data?.success) {
        setPreviewData(res.data);
        const safeCourse = res.data.detectedCourse && res.data.detectedCourse !== 'Not Assigned' ? res.data.detectedCourse : 'Internship';
        setReportTitle(`${safeCourse} — Student & Fee Report`);
        if (res.data.detectedDuration) {
          setReportDateRange(res.data.detectedDuration);
        }
      } else {
        setPreviewError(res.data?.message || 'Failed to read Google Sheet.');
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || 'Could not connect to Google Sheet.';
      setPreviewError(errMsg);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleStartEditRow = (idx, st) => {
    setEditingRowIdx(idx);
    const currentStatus =
      st.displayPaymentStatus ||
      (st.paymentStatus === 'Fully Paid' ? 'Paid' : st.paymentStatus || 'Unpaid');
    setEditRowForm({
      studentName: st.studentName || '',
      email: st.email || '',
      collegeName: st.collegeName || st.college || '',
      courseName: st.courseName || previewData?.detectedCourse || '',
      batchName: st.batchName || previewData?.detectedBatchName || '',
      fee: String(st.fee ?? 0),
      paymentStatus: currentStatus
    });
  };

  const handleCancelEditRow = () => {
    setEditingRowIdx(null);
    setEditRowForm(null);
  };

  const handleSaveEditRow = async (idx) => {
    if (!editRowForm || !previewData?.students?.[idx]) return;
    if (!editRowForm.studentName.trim() || !editRowForm.email.trim()) {
      setPreviewError('Student Name and Email are required.');
      return;
    }
    const target = previewData.students[idx];
    const feeNum = Number(editRowForm.fee) || 0;
    setSavingRow(true);
    setPreviewError(null);
    try {
      if (target.studentId) {
        await api.put(`/api/internship/students/${target.studentId}`, {
          studentName: editRowForm.studentName.trim(),
          email: editRowForm.email.trim(),
          collegeName: editRowForm.collegeName.trim(),
          courseName: editRowForm.courseName.trim(),
          batchName: editRowForm.batchName.trim(),
          fee: feeNum,
          paymentStatus: editRowForm.paymentStatus
        });
      }
      setPreviewData((prev) => ({
        ...prev,
        students: prev.students.map((s, i) =>
          i === idx
            ? {
                ...s,
                studentName: editRowForm.studentName.trim(),
                email: editRowForm.email.trim(),
                collegeName: editRowForm.collegeName.trim(),
                college: editRowForm.collegeName.trim(),
                courseName: editRowForm.courseName.trim(),
                batchName: editRowForm.batchName.trim(),
                fee: feeNum,
                displayPaymentStatus: editRowForm.paymentStatus,
                paymentStatus: editRowForm.paymentStatus === 'Paid' ? 'Fully Paid' : editRowForm.paymentStatus
              }
            : s
        )
      }));
      setEditingRowIdx(null);
      setEditRowForm(null);
    } catch (err) {
      setPreviewError(err.response?.data?.message || 'Failed to update student record.');
    } finally {
      setSavingRow(false);
    }
  };

  const handleExportReportPdf = async () => {
    if (!previewData?.students?.length) return;
    setExportingPdf(true);
    try {
      const students = previewData.students;
      const totalFee = students.reduce((s, st) => s + Number(st.fee || 0), 0);
      const uniqueColleges = Array.from(
        new Set(students.map(s => (s.collegeName || s.college || '').trim()).filter(Boolean))
      );
      const headerCollege = previewData.detectedCollegeName || uniqueColleges[0] || '';
      const dateRangeVal = reportDateRange || previewData.detectedDuration || '';

      const res = await api.post(
        '/api/internship/report-pdf',
        {
          reportTitle: reportTitle.trim() || 'STACK QUEUE Internship Report',
          subtitle: dateRangeVal ? `Internship Date Range: ${dateRangeVal}` : '',
          courseName: previewData.detectedCourse || '',
          batchName: previewData.detectedBatchName || '',
          batchCode: previewData.detectedBatchCode || '',
          collegeName: headerCollege,
          dateRange: dateRangeVal,
          filename: `internship_sheet_report_${new Date().toISOString().slice(0, 10)}`,
          summary: {
            'Course Name': previewData.detectedCourse || '—',
            'Batch Name': previewData.detectedBatchName || '—',
            'Total Students': students.length,
            'Total Fee Amount': `INR ${totalFee.toLocaleString('en-IN')}`,
            'Date Range': dateRangeVal || 'Current'
          },
          columns: [
            { key: 'idx', label: '#', weight: 0.35 },
            { key: 'studentName', label: 'Student Name', weight: 1.5 },
            { key: 'email', label: 'Email', weight: 1.9 },
            { key: 'collegeName', label: 'College Name', weight: 1.5 },
            { key: 'courseName', label: 'Course Name', weight: 1.2 },
            { key: 'batchName', label: 'Batch Name', weight: 1.5 },
            { key: 'fee', label: 'Fee', weight: 0.7 },
            { key: 'paymentStatus', label: 'Payment Status', weight: 0.9 }
          ],
          rows: students.map((st, idx) => ({
            idx: idx + 1,
            studentName: st.studentName || '—',
            email: st.email || '—',
            collegeName: st.collegeName || st.college || '—',
            courseName: st.courseName || previewData.detectedCourse || '—',
            batchName: st.batchName || previewData.detectedBatchName || '—',
            fee: `INR ${st.fee ?? 0}`,
            paymentStatus: st.displayPaymentStatus || (st.paymentStatus === 'Fully Paid' ? 'Paid' : st.paymentStatus || 'Unpaid')
          }))
        },
        { responseType: 'blob' }
      );

      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `internship_sheet_report_${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setPreviewError(err.response?.data?.message || 'Failed to export PDF report.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!previewData || !previewData.students || previewData.students.length === 0) return;
    const trimmedUrl = (previewData.sheetUrl || sheetUrl || '').trim();

    setImporting(true);
    try {
      const res = await api.post('/api/internship/import-batch', {
        googleSheetUrl: trimmedUrl,
        sheetUrl: trimmedUrl,
        sheetId: previewData.sheetId,
        courseName: courseOverride.trim() || previewData.detectedCourse,
        students: previewData.students
      });

      if (res.data?.success) {
        setImportSuccess(res.data);
        if (Array.isArray(res.data.students)) {
          const savedMap = new Map(res.data.students.map(s => [String(s.email || '').toLowerCase(), s]));
          setPreviewData(prev => prev ? ({
            ...prev,
            detectedBatchName: res.data.batch?.batchName || prev.detectedBatchName,
            detectedBatchCode: res.data.batch?.batchCode || prev.detectedBatchCode,
            students: prev.students.map(st => {
              const saved = savedMap.get(String(st.email || '').toLowerCase());
              return saved ? { ...st, ...saved } : st;
            })
          }) : prev);
        }
        if (onSuccess) onSuccess(res.data);
      } else {
        setPreviewError(`Internship Batch Registration Failed: ${res.data?.message || 'Failed to register internship batch.'}`);
      }
    } catch (err) {
      setPreviewError(`Internship Batch Registration Failed: ${err.response?.data?.message || err.message || 'Failed to import internship students.'}`);
    } finally {
      setImporting(false);
    }
  };

  const handleUploadSyllabusPdf = async (e) => {
    e?.preventDefault();
    if (!pdfFile || !importSuccess?.batch?._id) return;

    setUploadingPdf(true);
    try {
      const formData = new FormData();
      formData.append('pdf', pdfFile);

      const res = await api.post(`/api/internship/batches/${importSuccess.batch._id}/syllabus-pdf`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success) {
        setPdfSuccess(res.data);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to parse 15-day syllabus PDF');
    } finally {
      setUploadingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl my-auto max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner">
              <FileSpreadsheet className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black tracking-tight">Internship Students Add</h2>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-white/25 px-2 py-0.5 rounded-full">
                  1 Sheet = 1 Batch
                </span>
              </div>
              <p className="text-xs text-white/80 font-medium">
                Connect your Google Sheet to auto-create an internship batch and student accounts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* STEP 1: Google Sheet Input */}
          {!importSuccess && (
            <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 font-mono">
                  Google Sheet URL <span className="text-red-500 font-sans">*</span>
                </label>
                <div className="relative">
                  <input
                    type="url"
                    value={sheetUrl}
                    onChange={(e) => {
                      setSheetUrl(e.target.value);
                      if (previewError) setPreviewError(null);
                    }}
                    placeholder="https://docs.google.com/spreadsheets/d/1BxiMVs0XR.../edit#gid=0"
                    disabled={loadingPreview}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition pr-32 font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleFetchPreview}
                    disabled={loadingPreview || !sheetUrl.trim()}
                    className="absolute right-1.5 top-1.5 bottom-1.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    {loadingPreview ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Reading...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Fetch Sheet</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>The Google Sheet URL is the <strong>only required input</strong>. Make sure it is shared as "Anyone with link can view".</span>
                </p>
              </div>

              {/* Optional Course Override */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/60">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Course / Domain Name (Optional Override)
                  </label>
                  <input
                    type="text"
                    value={courseOverride}
                    onChange={(e) => setCourseOverride(e.target.value)}
                    placeholder="Auto-detected from sheet title or column"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div className="flex items-center text-xs text-slate-500 bg-white rounded-lg p-2.5 border border-slate-200">
                  <span>Each sheet automatically creates or updates <strong>1 dedicated Internship Batch</strong> with sequential usernames.</span>
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {previewError && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold">Google Sheet Read Error:</span>
                <p>{previewError}</p>
                <p className="text-[11px] text-red-600 font-medium pt-1">
                  Tip: In Google Sheets, click "Share" → change General access to "Anyone with the link" as Viewer.
                </p>
              </div>
            </div>
          )}

          {/* STEP 2: Preview Results */}
          {previewData && !importSuccess && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Batch & Summary KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-emerald-50 rounded-2xl p-3 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 tracking-wider font-mono">Detected Course</span>
                  <p className="text-base font-black text-emerald-950 mt-0.5 truncate">{previewData.detectedCourse}</p>
                  <p className="text-[10px] text-emerald-700">{previewData.sheetTitle || 'Google Sheet'}</p>
                </div>
                <div className="bg-blue-50 rounded-2xl p-3 border border-blue-200">
                  <span className="text-[10px] font-bold uppercase text-blue-700 tracking-wider font-mono">Total Rows</span>
                  <p className="text-base font-black text-blue-950 mt-0.5">{previewData.totalRows}</p>
                  <p className="text-[10px] text-blue-700">{previewData.validCount} valid students</p>
                </div>
                <div className="bg-purple-50 rounded-2xl p-3 border border-purple-200">
                  <span className="text-[10px] font-bold uppercase text-purple-700 tracking-wider font-mono">Existing in DB</span>
                  <p className="text-base font-black text-purple-950 mt-0.5">{previewData.duplicateCount || 0}</p>
                  <p className="text-[10px] text-purple-700">Will be linked to batch</p>
                </div>
                <div className="bg-amber-50 rounded-2xl p-3 border border-amber-200">
                  <span className="text-[10px] font-bold uppercase text-amber-700 tracking-wider font-mono">Missing Fields</span>
                  <p className="text-base font-black text-amber-950 mt-0.5">{previewData.missingCount || 0}</p>
                  <p className="text-[10px] text-amber-700">Flagged in preview</p>
                </div>
              </div>

              {/* Column Mapping Badge Row */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-700 text-[11px]">Mapped Columns:</span>
                {Object.entries(previewData.columnMapping || {}).map(([key, col]) => (
                  <span key={key} className="bg-white px-2 py-0.5 rounded-md border border-slate-200 text-[11px] font-mono text-slate-700">
                    <strong>{key}:</strong> {col}
                  </span>
                ))}
              </div>

              {/* Student Table Preview */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <div className="p-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 font-mono flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Student Records Preview ({previewData.students?.length || 0})</span>
                  </h3>
                  <span className="text-[10px] text-slate-500 font-medium">
                    Course: <strong>{previewData.detectedCourse}</strong> • Batch: <strong>{previewData.detectedBatchName}</strong>
                  </span>
                </div>

                <div className="max-h-80 overflow-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold sticky top-0 z-10">
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Student Name</th>
                        <th className="py-2.5 px-3">Email</th>
                        <th className="py-2.5 px-3">College Name</th>
                        <th className="py-2.5 px-3">Course Name</th>
                        <th className="py-2.5 px-3">Batch Name</th>
                        <th className="py-2.5 px-3">Fee</th>
                        <th className="py-2.5 px-3">Payment Status</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {previewData.students.map((st, idx) => {
                        const isEditing = editingRowIdx === idx;
                        const rowCollege = st.collegeName || st.college || '—';
                        const rowCourse = st.courseName || previewData.detectedCourse || 'Not Assigned';
                        const rowBatch = st.batchName || previewData.detectedBatchName || 'Not Assigned';
                        const rowStatus =
                          st.displayPaymentStatus ||
                          (st.paymentStatus === 'Fully Paid' ? 'Paid' : st.paymentStatus || 'Unpaid');
                        return (
                          <tr key={st.studentId || idx} className="hover:bg-slate-50/70 transition">
                            <td className="py-2 px-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                            <td className="py-2 px-3 font-semibold text-slate-900">
                              {isEditing ? (
                                <input
                                  value={editRowForm.studentName}
                                  onChange={(e) => setEditRowForm({ ...editRowForm, studentName: e.target.value })}
                                  className="w-full min-w-[120px] px-2 py-1 rounded border border-emerald-400 bg-white text-xs"
                                />
                              ) : (
                                st.studentName || '—'
                              )}
                            </td>
                            <td className="py-2 px-3 text-slate-600 font-mono text-[11px]">
                              {isEditing ? (
                                <input
                                  type="email"
                                  value={editRowForm.email}
                                  onChange={(e) => setEditRowForm({ ...editRowForm, email: e.target.value })}
                                  className="w-full min-w-[150px] px-2 py-1 rounded border border-emerald-400 bg-white text-xs font-mono"
                                />
                              ) : (
                                st.email || '—'
                              )}
                            </td>
                            <td className="py-2 px-3 text-slate-700">
                              {isEditing ? (
                                <input
                                  value={editRowForm.collegeName}
                                  onChange={(e) => setEditRowForm({ ...editRowForm, collegeName: e.target.value })}
                                  className="w-full min-w-[130px] px-2 py-1 rounded border border-emerald-400 bg-white text-xs"
                                />
                              ) : (
                                rowCollege
                              )}
                            </td>
                            <td className="py-2 px-3 text-slate-800 font-medium">
                              {isEditing ? (
                                <input
                                  value={editRowForm.courseName}
                                  onChange={(e) => setEditRowForm({ ...editRowForm, courseName: e.target.value })}
                                  className="w-full min-w-[110px] px-2 py-1 rounded border border-emerald-400 bg-white text-xs"
                                />
                              ) : (
                                rowCourse
                              )}
                            </td>
                            <td className="py-2 px-3 text-slate-700 font-medium">
                              {isEditing ? (
                                <input
                                  value={editRowForm.batchName}
                                  onChange={(e) => setEditRowForm({ ...editRowForm, batchName: e.target.value })}
                                  className="w-full min-w-[140px] px-2 py-1 rounded border border-emerald-400 bg-white text-xs"
                                />
                              ) : (
                                rowBatch
                              )}
                            </td>
                            <td className="py-2 px-3 text-[11px] font-mono font-semibold text-slate-800">
                              {isEditing ? (
                                <input
                                  type="number"
                                  min={0}
                                  value={editRowForm.fee}
                                  onChange={(e) => setEditRowForm({ ...editRowForm, fee: e.target.value })}
                                  className="w-20 px-2 py-1 rounded border border-emerald-400 bg-white text-xs font-mono"
                                />
                              ) : (
                                `₹${st.fee ?? 0}`
                              )}
                            </td>
                            <td className="py-2 px-3">
                              {isEditing ? (
                                <select
                                  value={editRowForm.paymentStatus}
                                  onChange={(e) => setEditRowForm({ ...editRowForm, paymentStatus: e.target.value })}
                                  className="px-2 py-1 rounded border border-emerald-400 bg-white text-xs font-semibold"
                                >
                                  <option value="Paid">Paid</option>
                                  <option value="Unpaid">Unpaid</option>
                                  <option value="Partially Paid">Partially Paid</option>
                                </select>
                              ) : (
                                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  rowStatus === 'Paid' || rowStatus === 'Fully Paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : rowStatus === 'Partially Paid'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-700'
                                }`}>
                                  {rowStatus === 'Fully Paid' ? 'Paid' : rowStatus}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3 text-right whitespace-nowrap">
                              {isEditing ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={savingRow}
                                    onClick={() => handleSaveEditRow(idx)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    {savingRow ? 'Saving...' : 'Save'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleCancelEditRow}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleStartEditRow(idx, st)}
                                  className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-[11px] font-bold transition cursor-pointer"
                                >
                                  Edit
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Custom Report Builder & Export PDF */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Custom Report & PDF Export</h4>
                    <p className="text-[11px] text-slate-500">Preview & export a formatted multi-page PDF from the fetched Google Sheet data.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReportPreview((v) => !v)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {showReportPreview ? 'Hide Report Preview' : 'Preview Report'}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportReportPdf}
                      disabled={exportingPdf}
                      className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                      <span>{exportingPdf ? 'Generating PDF...' : 'Export PDF'}</span>
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    placeholder="Custom Report Title"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                  />
                  <input
                    type="text"
                    value={reportDateRange}
                    onChange={(e) => setReportDateRange(e.target.value)}
                    placeholder="Report Date Range (e.g. 25.11.2026 - 10.12.2026)"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                  />
                </div>
                {showReportPreview && (
                  <div className="bg-white border border-slate-200 rounded-xl p-3 text-xs space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div>
                        <div className="font-black text-slate-900">{reportTitle}</div>
                        <div className="text-[11px] text-slate-500">
                          Course: <strong>{previewData.detectedCourse}</strong> | Batch: <strong>{previewData.detectedBatchName}</strong>
                          {previewData.detectedCollegeName ? <> | College: <strong>{previewData.detectedCollegeName}</strong></> : null}
                          {' '}| Date Range: <strong>{reportDateRange}</strong>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-600 font-mono">
                        Students: <strong>{previewData.students.length}</strong> | Total Fee: <strong>₹{previewData.students.reduce((s, st) => s + Number(st.fee || 0), 0).toLocaleString('en-IN')}</strong>
                      </span>
                    </div>
                    <div className="max-h-48 overflow-auto border border-slate-100 rounded-lg">
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold">
                            <th className="py-1.5 px-2">Student Name</th>
                            <th className="py-1.5 px-2">Email</th>
                            <th className="py-1.5 px-2">College Name</th>
                            <th className="py-1.5 px-2">Course Name</th>
                            <th className="py-1.5 px-2">Batch Name</th>
                            <th className="py-1.5 px-2">Fee</th>
                            <th className="py-1.5 px-2">Payment Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {previewData.students.map((st, i) => {
                            const statusTxt =
                              st.displayPaymentStatus ||
                              (st.paymentStatus === 'Fully Paid' ? 'Paid' : st.paymentStatus || 'Unpaid');
                            return (
                              <tr key={i}>
                                <td className="py-1.5 px-2 font-semibold">{st.studentName || '—'}</td>
                                <td className="py-1.5 px-2 font-mono">{st.email || '—'}</td>
                                <td className="py-1.5 px-2">{st.collegeName || st.college || '—'}</td>
                                <td className="py-1.5 px-2">{st.courseName || previewData.detectedCourse || '—'}</td>
                                <td className="py-1.5 px-2">{st.batchName || previewData.detectedBatchName || '—'}</td>
                                <td className="py-1.5 px-2 font-mono">₹{st.fee ?? 0}</td>
                                <td className="py-1.5 px-2">
                                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                    statusTxt === 'Paid'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : statusTxt === 'Partially Paid'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}>
                                    {statusTxt}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Import Action Card */}
              {previewError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{previewError}</span>
                </div>
              )}
              {Array.isArray(previewData.batchGroups) && previewData.batchGroups.length > 0 && (
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2">
                  <div className="text-xs font-black text-slate-800">
                    Detected Batch Groups (College + Course): {previewData.batchGroups.length}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {previewData.batchGroups.map((g) => (
                      <span key={g.groupKey} className="text-[11px] font-semibold bg-white border border-slate-200 px-3 py-1 rounded-xl text-slate-700">
                        {g.collegeName} • <strong>{g.courseName}</strong> ({g.studentCount} students)
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-emerald-900 space-y-0.5 text-center sm:text-left">
                  <p className="font-bold">
                    Ready to import {previewData.validCount} student(s) into {previewData.batchGroups?.length || 1} College + Course batch(es)?
                  </p>
                  <p className="text-emerald-700 text-[11px]">
                    Students are grouped by normalized College Name + Course Name with duplicate prevention.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={importing}
                  className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  {importing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating Batch & Accounts...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm & Register Batch</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Success Screen & 15-Day Syllabus PDF Upload */}
          {importSuccess && (
            <div className="space-y-5 animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-emerald-600 text-white rounded-3xl p-6 space-y-4 shadow-lg">
                <div className="text-center space-y-2">
                  <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mx-auto backdrop-blur-sm shadow-inner">
                    <Check className="w-8 h-8 text-white stroke-[3]" />
                  </div>
                  <h3 className="text-xl font-black">Internship batches created successfully.</h3>
                  <p className="text-xs text-white/90">
                    {importSuccess.alreadyImported
                      ? 'Existing import matched — duplicate batches prevented.'
                      : 'All student records grouped by College Name + Course Name and persisted to MongoDB.'}
                  </p>
                </div>

                <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-xs space-y-2 border border-white/20">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <span className="text-white/75 block text-[10px] uppercase font-bold">Google Sheet Name</span>
                      <span className="font-bold">{importSuccess.sheetName || importSuccess.batch?.batchName || 'Internship Batches Sheet'}</span>
                    </div>
                    <div>
                      <span className="text-white/75 block text-[10px] uppercase font-bold">Batches Created</span>
                      <span className="font-black text-base">{importSuccess.batchesCreatedCount || importSuccess.batches?.length || 1}</span>
                    </div>
                    <div>
                      <span className="text-white/75 block text-[10px] uppercase font-bold">Students Imported</span>
                      <span className="font-black text-base">{importSuccess.studentsImportedCount ?? importSuccess.registeredCount ?? 0}</span>
                    </div>
                  </div>

                  {importSuccess.googleSheetUrl && (
                    <div className="pt-2 border-t border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="text-white/75 block text-[10px] uppercase font-bold">Google Sheet URL</span>
                        <span className="font-mono text-[11px] break-all">{importSuccess.googleSheetUrl}</span>
                      </div>
                      <a
                        href={importSuccess.googleSheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-emerald-700 hover:bg-emerald-50 font-black text-xs rounded-xl shadow-sm shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Google Sheet</span>
                      </a>
                    </div>
                  )}

                  {Array.isArray(importSuccess.groupsSummary) && importSuccess.groupsSummary.length > 0 && (
                    <div className="pt-2 border-t border-white/20 flex flex-wrap gap-1.5">
                      {importSuccess.groupsSummary.map((g, i) => (
                        <span key={i} className="bg-white/20 px-2.5 py-1 rounded-lg text-[11px] font-semibold">
                          {g.collegeName} • {g.courseName} ({g.studentCount})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 15-Day Syllabus PDF Upload Card */}
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center text-purple-700 shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900">Upload 15-Day Syllabus PDF</h4>
                    <p className="text-xs text-slate-500">
                      Extract exact Day 1 to Day 15 day-wise modules and questions for this internship batch.
                    </p>
                  </div>
                </div>

                {!pdfSuccess ? (
                  <form onSubmit={handleUploadSyllabusPdf} className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => setPdfFile(e.target.files[0])}
                      className="text-xs file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-purple-100 file:text-purple-700 hover:file:bg-purple-200 flex-1 border border-slate-300 rounded-xl p-2 bg-white"
                    />
                    <button
                      type="submit"
                      disabled={uploadingPdf || !pdfFile}
                      className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-sm shrink-0"
                    >
                      {uploadingPdf ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Generating Day 1-15...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Extract 15-Day Modules</span>
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-purple-900 text-xs flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-purple-600" />
                    <span>{pdfSuccess.message} (Modules & Day-wise questions ready!)</span>
                  </div>
                )}
              </div>

              {/* Close / Done Action */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
                >
                  Done & View Batches
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
