import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileSpreadsheet, CheckCircle2, X, ExternalLink } from 'lucide-react';
import api from '../../api/client';
import InternshipBatchSummarySection from '../../components/admin/internship/InternshipBatchSummarySection';
import InternshipStudentsAddModal from '../../components/admin/internship/InternshipStudentsAddModal';
import TrackingAnalyticsAndHistory from '../../components/admin/internship/TrackingAnalyticsAndHistory';

export default function AdminInternshipRecordsPage() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [previewPdfSessionId, setPreviewPdfSessionId] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [registrationNotice, setRegistrationNotice] = useState(null);
  const [sheetImports, setSheetImports] = useState([]);

  useEffect(() => {
    let active = true;
    api.get('/api/internship/sheet-imports')
      .then((res) => {
        if (active && res.data?.success) {
          setSheetImports(res.data.imports || []);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [refreshTrigger]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header matching AdminDomainManagementPage design */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5 mb-2">
            <Link
              to="/admin/command-center"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-purple-700 bg-white border border-slate-200 hover:border-purple-200 px-3 py-1 rounded-full shadow-2xs transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </Link>
            <div className="bg-white inline-flex items-center space-x-2 text-emerald-700 font-mono text-xs uppercase tracking-widest font-bold px-3.5 py-1 rounded-full border border-emerald-200/80 shadow-2xs">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>INTERNSHIP BATCHES &amp; ANALYTICS</span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Internship Record
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl font-medium">
            View course-wise and college-wise internship batches, student payment records, tracking sessions, consolidated PDF reports, and live database analytics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 self-start lg:self-center">
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-2xl shadow-lg shadow-emerald-600/20 hover:shadow-xl transition flex items-center gap-2 cursor-pointer border border-emerald-500"
          >
            <FileSpreadsheet className="w-4 h-4 stroke-[2.5]" />
            <span>Internship Students Add</span>
          </button>
        </div>
      </div>

      {/* Success Notification Toast / Banner */}
      {registrationNotice && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 shadow-sm flex items-start justify-between gap-4 animate-in fade-in duration-200">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="space-y-1.5 text-xs flex-1 min-w-0">
              <div className="font-black text-emerald-950 text-sm">Internship batches created successfully.</div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-emerald-900">
                <span><strong>Sheet Name:</strong> {registrationNotice.sheetName || registrationNotice.batchName}</span>
                <span><strong>Batches Created:</strong> {registrationNotice.batchesCreatedCount || 1}</span>
                <span><strong>Students Imported:</strong> {registrationNotice.studentsCount}</span>
                <span><strong>Total Fee Amount:</strong> ₹{Number(registrationNotice.totalFeeAmount || 0).toLocaleString('en-IN')}</span>
              </div>
              {registrationNotice.googleSheetUrl && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="font-mono text-[11px] text-emerald-800 break-all">{registrationNotice.googleSheetUrl}</span>
                  <a
                    href={registrationNotice.googleSheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Open Google Sheet</span>
                  </a>
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRegistrationNotice(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Persisted Google Sheet Imports & Links */}
      {sheetImports.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900">Saved Google Sheet Imports</h2>
              <p className="text-[11px] text-slate-500">Persisted Google Sheet links and batch creation history</p>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              {sheetImports.filter(i => i.importStatus === 'Completed').length} Completed
            </span>
          </div>
          <div className="space-y-2">
            {sheetImports.slice(0, 5).map((imp) => (
              <div key={imp._id || imp.importId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-slate-700">{imp.importId}</span>
                    <span className="font-black text-slate-900">{imp.sheetName}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${imp.importStatus === 'Completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                      {imp.importStatus}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-3">
                    <span>Batches: <strong>{imp.batchesCreatedCount}</strong></span>
                    <span>Students: <strong>{imp.studentsImportedCount}</strong></span>
                    <span>Created: {new Date(imp.createdAt).toLocaleString()}</span>
                  </div>
                  {imp.generatedSheetUrl && (
                    <div className="text-[10px] font-mono text-slate-400 truncate max-w-xl">{imp.generatedSheetUrl}</div>
                  )}
                </div>
                {imp.generatedSheetUrl && (
                  <a
                    href={imp.generatedSheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shrink-0 self-start sm:self-center"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Google Sheet</span>
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Course-Wise Batch Summary (7-Column Table) + Start/End Tracking */}
      <InternshipBatchSummarySection
        refreshTrigger={refreshTrigger}
        onTrackingChanged={() => setRefreshTrigger((t) => t + 1)}
        onRequestPreviewPdf={(sid) => setPreviewPdfSessionId(sid)}
      />

      {/* Tracking History Section */}
      <TrackingAnalyticsAndHistory
        refreshTrigger={refreshTrigger}
        externalPreviewSessionId={previewPdfSessionId}
        onClearExternalPreview={() => setPreviewPdfSessionId(null)}
        showAnalytics={false}
        showHistory={true}
      />

      {/* Internship Students Add Modal */}
      <InternshipStudentsAddModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={(data) => {
          setRefreshTrigger((t) => t + 1);
          if (data?.batch || data?.batches?.length) {
            setRegistrationNotice({
              sheetName: data.sheetName || data.batch?.batchName || 'Internship Batches Sheet',
              googleSheetUrl: data.googleSheetUrl || data.batch?.googleSheetUrl || '',
              batchesCreatedCount: data.batchesCreatedCount ?? data.batches?.length ?? 1,
              courseName: data.batch?.courseName || '—',
              batchName: data.batch?.batchName || data.batch?.batchCode || '—',
              collegeName: data.batch?.collegeName || '—',
              studentsCount: data.studentsImportedCount ?? data.registeredCount ?? data.batch?.totalStudents ?? 0,
              totalFeeAmount: data.totalFeeAmount ?? data.batch?.totalExpectedFees ?? 0
            });
          }
        }}
      />
    </div>
  );
}
