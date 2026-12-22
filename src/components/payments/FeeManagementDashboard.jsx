import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  DollarSign,
  Users,
  Search,
  Filter,
  RefreshCw,
  Send,
  Calendar,
  Layers,
  ArrowRight,
  Eye,
  PlusCircle,
  FileSpreadsheet
} from 'lucide-react';
import paymentApi from '../../api/paymentApi';
import RecordPaymentModal from './RecordPaymentModal';
import StudentFeeHistoryModal from './StudentFeeHistoryModal';

export default function FeeManagementDashboard({ showHeader = true }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'Paid' | 'Pending' | 'Partially Paid'
  const [discontinuedSearch, setDiscontinuedSearch] = useState('');
  const [discontinuedCourseFilter, setDiscontinuedCourseFilter] = useState('ALL');
  const [triggeringReminders, setTriggeringReminders] = useState(false);
  const [notificationMsg, setNotificationMsg] = useState(null);

  // Modals state
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [selectedStudentForPayment, setSelectedStudentForPayment] = useState(null);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedHistoryTarget, setSelectedHistoryTarget] = useState(null);

  const fetchFeeDashboard = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await paymentApi.getAdminFeeDashboard();
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching admin fee dashboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFeeDashboard();
  }, []);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchFeeDashboard(false);
  };

  const handleTriggerReminders = async () => {
    setTriggeringReminders(true);
    try {
      const res = await paymentApi.triggerFeeReminders();
      if (res.data?.success) {
        setNotificationMsg({
          type: 'success',
          text: res.data.message || 'Fee reminder cycle evaluated and dispatched.'
        });
        fetchFeeDashboard(true);
      }
    } catch (err) {
      setNotificationMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to trigger reminders.'
      });
    } finally {
      setTriggeringReminders(false);
      setTimeout(() => setNotificationMsg(null), 5000);
    }
  };

  const summary = data?.summary || {
    totalExpectedFees: 0,
    totalFeesCollected: 0,
    totalPendingFees: 0,
    paidStudentsCount: 0,
    pendingStudentsCount: 0,
    totalStudentsCount: 0
  };

  const students = data?.students || [];
  const discontinuedStudents = data?.discontinuedStudents || [];
  const monthlyReports = data?.monthlyCollectionReport || [];

  const discontinuedCourses = Array.from(
    new Set(discontinuedStudents.map(d => d.courseName).filter(Boolean))
  );

  const filteredDiscontinued = discontinuedStudents.filter(d => {
    if (discontinuedCourseFilter !== 'ALL' && d.courseName !== discontinuedCourseFilter) return false;
    const q = discontinuedSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      (d.studentName || '').toLowerCase().includes(q) ||
      (d.studentId || '').toLowerCase().includes(q) ||
      (d.courseName || '').toLowerCase().includes(q) ||
      (d.domain || '').toLowerCase().includes(q) ||
      (d.batchName || '').toLowerCase().includes(q)
    );
  });

  const filteredStudents = students.filter(st => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q ||
      (st.name || '').toLowerCase().includes(q) ||
      (st.studentId || '').toLowerCase().includes(q) ||
      (st.courseTitle || '').toLowerCase().includes(q) ||
      (st.email || '').toLowerCase().includes(q);

    const matchesStatus = statusFilter === 'ALL' ||
      st.paymentStatus === statusFilter ||
      (statusFilter === 'Pending' && (st.paymentStatus === 'Partially Paid' || (st.pendingAmount || 0) > 0));
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Optional Top Section Header */}
      {showHeader && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-blue-200 pb-4">
          <div>
            <div className="inline-flex items-center space-x-2 text-blue-800 font-mono text-xs uppercase tracking-widest font-bold bg-white px-3 py-1 rounded-full border border-blue-200">
              <CreditCard className="w-3.5 h-3.5 text-blue-800" />
              <span>Institutional Fee Operations</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight mt-1.5 flex items-center gap-2">
              <span>Student Fee Management & Collections</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage student fees, monthly collections, pending payments and billing reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleTriggerReminders}
              disabled={triggeringReminders}
              className="bg-white px-3.5 py-2 hover:opacity-95 text-blue-700 text-xs font-bold rounded-xl transition shadow-xs flex items-center space-x-1.5 cursor-pointer disabled:opacity-50 border border-blue-600"
              title="Run 3-day pre-due, due-date, and overdue reminder checks across active students"
            >
              <Send className={`w-3.5 h-3.5 ${triggeringReminders ? 'animate-pulse' : ''}`} />
              <span>{triggeringReminders ? 'Checking Reminders...' : 'Run Automatic Reminders'}</span>
            </button>
            <button
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="px-3 py-2 bg-white hover:bg-white text-slate-700 border border-blue-200 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-2xs cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-blue-800 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      )}

      {/* Notification Banner */}
      {notificationMsg && (
        <div className={`p-4 rounded-2xl text-xs font-bold border shadow-xs flex items-center space-x-2 ${ notificationMsg.type === 'success' ? 'bg-white text-emerald-800 border-emerald-200' : 'bg-white text-red-800 border-red-200' }`}>
          {notificationMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{notificationMsg.text}</span>
        </div>
      )}

      {/* 1. Five KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total Expected */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
              Total Expected Fees
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-800 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
              ₹{(summary.totalExpectedFees || 0).toLocaleString('en-IN')}
            </span>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {summary.totalStudentsCount || 0} active LMS students • ₹2,000/mo base
            </p>
          </div>
        </div>

        {/* Total Collected */}
        <div className="bg-white border border-emerald-100 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 font-mono">
              Total Fees Collected
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-xl sm:text-2xl font-black text-emerald-600 font-mono">
              ₹{(summary.totalFeesCollected || 0).toLocaleString('en-IN')}
            </span>
            <p className="text-[10px] text-emerald-700 font-bold mt-0.5">Verified bank/UPI/cash</p>
          </div>
        </div>

        {/* Total Pending */}
        <div className="bg-white border border-amber-100 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 font-mono">
              Total Pending Fees
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-xl sm:text-2xl font-black text-amber-600 font-mono">
              ₹{(summary.totalPendingFees || 0).toLocaleString('en-IN')}
            </span>
            <p className="text-[10px] text-amber-700 font-bold mt-0.5">Outstanding current dues</p>
          </div>
        </div>

        {/* Paid Students */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
              Paid Students
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-emerald-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
              {summary.paidStudentsCount || 0}
            </span>
            <p className="text-[10px] text-emerald-600 font-bold mt-0.5">Up-to-date with fee payment</p>
          </div>
        </div>

        {/* Pending Students */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
              Pending Students
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
              {summary.pendingStudentsCount || 0}
            </span>
            <p className="text-[10px] text-amber-600 font-bold mt-0.5">Awaiting fee collection</p>
          </div>
        </div>
      </div>

      {/* 3. Student Fee Ledger & Collections Table */}
      <div className="bg-white border border-slate-200/90 shadow-xs rounded-3xl p-5 space-y-4">
        {/* Table Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
              <span>Enrolled Students Fee Ledger</span>
              <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-white text-blue-800 border border-blue-200 font-bold">
                {filteredStudents.length} Students
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              Click <strong className="text-blue-800 font-semibold">Collect Fee</strong> to record student payments or <strong className="text-blue-800 font-semibold">View History</strong> for complete fee ledger.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name, ID, or course..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-white border border-blue-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-purple-500 focus:outline-none w-56"
              />
            </div>

            {/* Status Filter */}
            <div className="flex items-center space-x-1 bg-white p-1 rounded-xl border border-blue-200">
              {['ALL', 'Paid', 'Pending'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${ statusFilter === st ? 'bg-white text-blue-800 shadow-xs border border-[#9333EA]' : 'text-slate-600 hover:text-slate-900' }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="overflow-x-auto rounded-2xl border border-blue-200">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-white text-slate-700 font-bold border-b border-blue-200">
              <tr>
                <th className="py-2.5 px-3">Student Info</th>
                <th className="py-2.5 px-3">Course / Domain</th>
                <th className="py-2.5 px-3">Monthly Fee</th>
                <th className="py-2.5 px-3">Total Paid</th>
                <th className="py-2.5 px-3">Current Pending</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Due Date</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {filteredStudents.map((st) => (
                <tr key={st.userId} className="hover:bg-white transition">
                  <td className="py-3 px-3">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-blue-800 text-xs bg-white px-1.5 py-0.5 rounded border border-blue-200">
                        {st.studentId}
                      </span>
                      <span className="font-extrabold text-slate-900">{st.name}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      <span className="font-mono text-blue-800/80">@{st.username}</span> • {st.email}
                    </div>
                    {st.collegeName && (
                      <div className="text-[10px] text-purple-700 font-semibold mt-0.5">
                        🏫 {st.collegeName}
                      </div>
                    )}
                  </td>

                  <td className="py-3 px-3">
                    <span className="font-bold text-slate-800 block">{st.courseTitle}</span>
                    <span className="text-[10px] text-slate-500 font-medium">Domain: {st.domain || 'Technical'}</span>
                  </td>

                  <td className="py-3 px-3 font-mono font-black text-slate-900 text-xs">
                    ₹{(st.monthlyFee || 2000).toLocaleString('en-IN')}/mo
                  </td>

                  <td className="py-3 px-3 font-mono font-bold text-emerald-600">
                    ₹{(st.amountPaid || 0).toLocaleString('en-IN')}
                  </td>

                  <td className="py-3 px-3 font-mono font-bold text-amber-600">
                    ₹{(st.pendingAmount || 0).toLocaleString('en-IN')}
                  </td>

                  <td className="py-3 px-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${ st.paymentStatus === 'Paid' ? 'bg-white text-emerald-700 border-emerald-200' : st.paymentStatus === 'Partially Paid' ? 'bg-white text-blue-700 border-blue-200' : 'bg-white text-amber-700 border-amber-200' }`}>
                      {st.paymentStatus}
                    </span>
                  </td>

                  <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                    {st.dueDate ? new Date(st.dueDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    }) : '—'}
                  </td>

                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end space-x-1.5">
                      <button
                        onClick={() => {
                          setSelectedStudentForPayment(st);
                          setRecordModalOpen(true);
                        }}
                        className="bg-white px-2.5 py-1 text-xs font-bold text-blue-800 hover:opacity-90 rounded-lg shadow-2xs transition flex items-center space-x-1 cursor-pointer border border-[#9333EA]"
                        title="Collect & Record Student Fee"
                      >
                        <CreditCard className="w-3 h-3" />
                        <span>Collect Fee</span>
                      </button>

                      <button
                        onClick={() => {
                          setSelectedHistoryTarget({
                            studentId: st.userId || st.studentId,
                            feePlanId: st.feePlanId || null,
                            courseId: st.courseId || null,
                            studentCode: st.studentId || null
                          });
                          setHistoryModalOpen(true);
                        }}
                        className="px-2.5 py-1 text-xs font-bold text-blue-800 bg-white hover:bg-white border border-blue-200 rounded-lg transition flex items-center space-x-1 cursor-pointer"
                        title="View Complete Fee History"
                      >
                        <Eye className="w-3 h-3" />
                        <span>History</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <CreditCard className="w-8 h-8 text-purple-300 stroke-[1.5]" />
                      <p className="font-bold text-xs text-slate-600">No student fee records found</p>
                      <p className="text-[11px] text-slate-400">
                        {searchQuery ? 'Try clearing your search query or status filter.' : 'All enrolled students will appear here automatically.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Discontinued Students Section */}
      <div className="bg-white rounded-2xl border border-rose-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-rose-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-rose-50/40">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>Discontinued Students</span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                {filteredDiscontinued.length} Student(s)
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Course enrollments marked Discontinued. Historical payments and module progress are preserved.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search discontinued student..."
                value={discontinuedSearch}
                onChange={(e) => setDiscontinuedSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-rose-400"
              />
            </div>
            <select
              value={discontinuedCourseFilter}
              onChange={(e) => setDiscontinuedCourseFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl font-semibold focus:outline-none"
            >
              <option value="ALL">All Courses</option>
              {discontinuedCourses.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Student ID</th>
                <th className="py-3 px-4">Course Name</th>
                <th className="py-3 px-4">Domain</th>
                <th className="py-3 px-4">Batch Name</th>
                <th className="py-3 px-4 text-right">Total Course Fee</th>
                <th className="py-3 px-4 text-right">Total Paid</th>
                <th className="py-3 px-4 text-right">Remaining Balance</th>
                <th className="py-3 px-4">Discontinued Date</th>
                <th className="py-3 px-4 text-center">Enrollment Status</th>
                <th className="py-3 px-4 text-right">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredDiscontinued.length === 0 ? (
                <tr>
                  <td colSpan="11" className="py-8 text-center text-slate-400 font-medium">
                    No discontinued course enrollments found.
                  </td>
                </tr>
              ) : (
                filteredDiscontinued.map((d, idx) => (
                  <tr key={`${d.userId}-${d.courseId || idx}`} className="hover:bg-rose-50/30 transition">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      <div>{d.studentName}</div>
                      <div className="text-[10px] text-slate-400 font-normal">{d.email}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{d.studentId}</td>
                    <td className="py-3 px-4 font-semibold">{d.courseName}</td>
                    <td className="py-3 px-4 text-slate-600">{d.domain}</td>
                    <td className="py-3 px-4 text-slate-600">{d.batchName}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold">₹{Number(d.totalCourseFee || 0).toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">₹{Number(d.totalPaid || 0).toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-amber-700">₹{Number(d.remainingBalance || 0).toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {d.discontinuedDate ? new Date(d.discontinuedDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                        {d.enrollmentStatus || 'Discontinued'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedHistoryTarget({
                            studentId: d.userId || d.studentId,
                            feePlanId: d.feePlanId || null,
                            courseId: d.courseId || null,
                            studentCode: d.studentId || null
                          });
                          setHistoryModalOpen(true);
                        }}
                        className="px-2.5 py-1 text-xs font-bold text-blue-800 bg-white hover:bg-slate-50 border border-blue-200 rounded-lg inline-flex items-center space-x-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>History</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      <RecordPaymentModal
        isOpen={recordModalOpen}
        onClose={() => {
          setRecordModalOpen(false);
          setSelectedStudentForPayment(null);
        }}
        onSuccess={() => {
          fetchFeeDashboard(true);
        }}
        student={selectedStudentForPayment}
        installment={selectedStudentForPayment ? {
          _id: selectedStudentForPayment.installmentId,
          installmentNumber: selectedStudentForPayment.installmentNumber,
          principalAmount: selectedStudentForPayment.monthlyFee || 2000,
          studentName: selectedStudentForPayment.name,
          studentCode: selectedStudentForPayment.studentId,
          programName: selectedStudentForPayment.courseTitle
        } : null}
      />

      {/* Student Fee Payment History Modal */}
      <StudentFeeHistoryModal
        isOpen={historyModalOpen}
        onClose={() => {
          setHistoryModalOpen(false);
          setSelectedHistoryTarget(null);
        }}
        studentId={selectedHistoryTarget?.studentId}
        feePlanId={selectedHistoryTarget?.feePlanId}
        courseId={selectedHistoryTarget?.courseId}
        studentCode={selectedHistoryTarget?.studentCode}
        onPaymentRecorded={() => {
          fetchFeeDashboard(true);
        }}
      />
    </div>
  );
}
