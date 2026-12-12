import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import {
  BookOpen,
  Briefcase,
  Search,
  Download,
  RefreshCw,
  Users,
  IndianRupee,
  AlertCircle
} from 'lucide-react';

function exportToCsv(filename, headers, rows) {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(','))
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function OutstandingPaymentsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Course section filters
  const [courseSearch, setCourseSearch] = useState('');
  const [courseStatus, setCourseStatus] = useState('ALL');

  // Internship section filters
  const [intSearch, setIntSearch] = useState('');
  const [intStatus, setIntStatus] = useState('ALL');

  const fetchOutstanding = useCallback(async () => {
    try {
      const res = await api.get('/payments/outstanding');
      if (res?.data?.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load outstanding payments:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOutstanding();
  }, [fetchOutstanding]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchOutstanding();
  };

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center space-y-3">
        <div className="w-9 h-9 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-500">Loading Outstanding Payments...</p>
      </div>
    );
  }

  // Strictly enforce pendingAmount > 0 and totalPaid === 0 for Course Outstanding (exclude Partially Paid & Paid)
  const rawCourse = (data?.courseOutstanding || []).filter(
    (r) => Number(r.pendingAmount || 0) > 0 && Number(r.totalPaid || 0) === 0
  );
  const rawInternship = (data?.internshipOutstanding || []).filter((r) => Number(r.pendingAmount || 0) > 0);

  const filteredCourse = rawCourse.filter((r) => {
    if (courseStatus !== 'ALL' && r.paymentStatus !== courseStatus) return false;
    if (!courseSearch.trim()) return true;
    const q = courseSearch.toLowerCase();
    return (
      (r.studentName || '').toLowerCase().includes(q) ||
      (r.studentId || '').toLowerCase().includes(q) ||
      (r.courseName || '').toLowerCase().includes(q) ||
      (r.domain || '').toLowerCase().includes(q) ||
      (r.batchName || '').toLowerCase().includes(q)
    );
  });

  const filteredInternship = rawInternship.filter((r) => {
    if (intStatus !== 'ALL' && r.paymentStatus !== intStatus) return false;
    if (!intSearch.trim()) return true;
    const q = intSearch.toLowerCase();
    return (
      (r.studentName || '').toLowerCase().includes(q) ||
      (r.studentId || '').toLowerCase().includes(q) ||
      (r.collegeName || '').toLowerCase().includes(q) ||
      (r.courseName || '').toLowerCase().includes(q) ||
      (r.internshipDomain || '').toLowerCase().includes(q) ||
      (r.batchName || '').toLowerCase().includes(q)
    );
  });

  const totalCourseOutstanding = rawCourse.reduce((s, r) => s + r.pendingAmount, 0);
  const totalInternshipOutstanding = rawInternship.reduce((s, r) => s + r.pendingAmount, 0);
  const overallOutstandingAmount = totalCourseOutstanding + totalInternshipOutstanding;
  const totalStudentsWithOutstanding = rawCourse.length + rawInternship.length;

  const filteredCoursePendingSum = filteredCourse.reduce((s, r) => s + r.pendingAmount, 0);
  const filteredIntPendingSum = filteredInternship.reduce((s, r) => s + r.pendingAmount, 0);

  return (
    <div className="space-y-6">
      {/* Combined Top Summary Cards */}
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs text-slate-500 font-medium">
          Showing only unpaid (Total Paid = ₹0) course records with pending balance greater than ₹0. Partially paid &amp; discontinued students are excluded.
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-purple-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-purple-700 font-mono">
            <span>Total Course Outstanding</span>
            <BookOpen className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-slate-900 font-mono mt-1.5">
            ₹{totalCourseOutstanding.toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-slate-500">{rawCourse.length} course student(s)</span>
        </div>

        <div className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-700 font-mono">
            <span>Total Internship Outstanding</span>
            <Briefcase className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-slate-900 font-mono mt-1.5">
            ₹{totalInternshipOutstanding.toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-slate-500">{rawInternship.length} internship student(s)</span>
        </div>

        <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-700 font-mono">
            <span>Overall Outstanding Amount</span>
            <IndianRupee className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-amber-700 font-mono mt-1.5">
            ₹{overallOutstandingAmount.toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-slate-500">Course + Internship pending</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-600 font-mono">
            <span>Total Students with Outstanding</span>
            <Users className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-slate-900 font-mono mt-1.5">
            {totalStudentsWithOutstanding}
          </p>
          <span className="text-[11px] text-slate-500">Pending balance &gt; ₹0</span>
        </div>
      </div>

      {/* SECTION 1: COURSE OUTSTANDING */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <span>COURSE OUTSTANDING</span>
                <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                  {filteredCourse.length} Students • ₹{filteredCoursePendingSum.toLocaleString('en-IN')}
                </span>
              </h3>
              <p className="text-xs text-slate-500">Course Management students with unpaid/pending fees (Total Paid = ₹0)</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="Search course student..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-purple-400"
              />
            </div>
            <select
              value={courseStatus}
              onChange={(e) => setCourseStatus(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white font-semibold focus:outline-none"
            >
              <option value="ALL">All Unpaid</option>
              <option value="Unpaid">Unpaid</option>
            </select>
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  `course_outstanding_payments_${new Date().toISOString().slice(0, 10)}.csv`,
                  ['Student Name', 'Student ID', 'Course Name', 'Domain', 'Batch Name', 'Total Fee', 'Total Paid', 'Pending Amount', 'Due Date', 'Days Pending', 'Payment Status'],
                  filteredCourse.map((r) => [
                    r.studentName,
                    r.studentId,
                    r.courseName,
                    r.domain,
                    r.batchName,
                    r.totalFee,
                    r.totalPaid,
                    r.pendingAmount,
                    r.dueDate,
                    r.daysPending,
                    r.paymentStatus
                  ])
                )
              }
              disabled={filteredCourse.length === 0}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <th className="py-3 px-3">Student Name</th>
                <th className="py-3 px-3">Student ID</th>
                <th className="py-3 px-3">Course Name</th>
                <th className="py-3 px-3">Domain</th>
                <th className="py-3 px-3">Batch Name</th>
                <th className="py-3 px-3 text-right">Total Fee</th>
                <th className="py-3 px-3 text-right">Total Paid</th>
                <th className="py-3 px-3 text-right">Pending Amount</th>
                <th className="py-3 px-3">Due Date</th>
                <th className="py-3 px-3 text-right">Days Pending</th>
                <th className="py-3 px-3">Payment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredCourse.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-slate-400 font-medium">
                    <div className="inline-flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-slate-300" />
                      <span>No Outstanding Payments Found</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCourse.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-bold text-slate-900">
                      <div>{r.studentName}</div>
                      <div className="text-[10px] font-normal text-slate-400">{r.email}</div>
                      {r.collegeName && (
                        <div className="text-[10px] font-semibold text-purple-700">🏫 {r.collegeName}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600">{r.studentId}</td>
                    <td className="py-3 px-3 font-semibold text-slate-800">{r.courseName}</td>
                    <td className="py-3 px-3 text-slate-600">{r.domain}</td>
                    <td className="py-3 px-3 font-medium text-purple-700">{r.batchName}</td>
                    <td className="py-3 px-3 text-right font-mono font-semibold">₹{r.totalFee.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 text-right font-mono text-emerald-700 font-semibold">₹{r.totalPaid.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 text-right font-mono text-amber-700 font-black">₹{r.pendingAmount.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 font-mono text-slate-500">{r.dueDate}</td>
                    <td className="py-3 px-3 text-right font-mono text-slate-600">{r.daysPending} days</td>
                    <td className="py-3 px-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        r.paymentStatus === 'Partially Paid'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}>
                        {r.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: INTERNSHIP OUTSTANDING */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <span>INTERNSHIP OUTSTANDING</span>
                <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {filteredInternship.length} Students • ₹{filteredIntPendingSum.toLocaleString('en-IN')}
                </span>
              </h3>
              <p className="text-xs text-slate-500">Internship Management students with unpaid or partially paid fees</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={intSearch}
                onChange={(e) => setIntSearch(e.target.value)}
                placeholder="Search internship student..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-emerald-400"
              />
            </div>
            <select
              value={intStatus}
              onChange={(e) => setIntStatus(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white font-semibold focus:outline-none"
            >
              <option value="ALL">All Unpaid</option>
              <option value="Unpaid">Unpaid</option>
            </select>
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  `internship_outstanding_payments_${new Date().toISOString().slice(0, 10)}.csv`,
                  ['Student Name', 'Student ID', 'College Name', 'Internship Course Name', 'Internship Domain', 'Internship Batch Name', 'Total Internship Fee', 'Total Paid', 'Pending Amount', 'Due Date', 'Days Pending', 'Payment Status'],
                  filteredInternship.map((r) => [
                    r.studentName,
                    r.studentId,
                    r.collegeName,
                    r.courseName,
                    r.internshipDomain,
                    r.batchName,
                    r.totalFee,
                    r.totalPaid,
                    r.pendingAmount,
                    r.dueDate,
                    r.daysPending,
                    r.paymentStatus
                  ])
                )
              }
              disabled={filteredInternship.length === 0}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <th className="py-3 px-3">Student Name</th>
                <th className="py-3 px-3">Student ID</th>
                <th className="py-3 px-3">College Name</th>
                <th className="py-3 px-3">Internship Course Name</th>
                <th className="py-3 px-3">Internship Domain</th>
                <th className="py-3 px-3">Internship Batch Name</th>
                <th className="py-3 px-3 text-right">Total Internship Fee</th>
                <th className="py-3 px-3 text-right">Total Paid</th>
                <th className="py-3 px-3 text-right">Pending Amount</th>
                <th className="py-3 px-3">Due Date</th>
                <th className="py-3 px-3 text-right">Days Pending</th>
                <th className="py-3 px-3">Payment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredInternship.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-slate-400 font-medium">
                    <div className="inline-flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-slate-300" />
                      <span>No Outstanding Payments Found</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredInternship.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-bold text-slate-900">
                      <div>{r.studentName}</div>
                      <div className="text-[10px] font-normal text-slate-400">{r.email}</div>
                      {r.collegeName && (
                        <div className="text-[10px] font-semibold text-purple-700">🏫 {r.collegeName}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600">{r.studentId}</td>
                    <td className="py-3 px-3 text-slate-700">{r.collegeName}</td>
                    <td className="py-3 px-3 font-semibold text-slate-800">{r.courseName}</td>
                    <td className="py-3 px-3 text-slate-600">{r.internshipDomain}</td>
                    <td className="py-3 px-3 font-medium text-emerald-700">{r.batchName}</td>
                    <td className="py-3 px-3 text-right font-mono font-semibold">₹{r.totalFee.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 text-right font-mono text-emerald-700 font-semibold">₹{r.totalPaid.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 text-right font-mono text-amber-700 font-black">₹{r.pendingAmount.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 font-mono text-slate-500">{r.dueDate}</td>
                    <td className="py-3 px-3 text-right font-mono text-slate-600">{r.daysPending} days</td>
                    <td className="py-3 px-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        r.paymentStatus === 'Partially Paid'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}>
                        {r.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
