import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { FileText, Send, Clock, CheckCircle2, XCircle, AlertCircle, Sparkles } from 'lucide-react';

function getTodayIST() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

export default function StudentLeavePage() {
  const { user } = useAuth();
  const isTempTrainingStudent =
    user?.studentCategory === 'TRAINING_TEMPORARY' || user?.studentType === 'TRAINING_TEMPORARY';
  const [minDate, setMinDate] = useState(() => getTodayIST());
  const [leaveDate, setLeaveDate] = useState(() => getTodayIST());
  const [dateError, setDateError] = useState(null);
  const [leaveType, setLeaveType] = useState('Full Day');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [leaveHistory, setLeaveHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    if (!isTempTrainingStudent) {
      loadMyLeaves();
    }
  }, [isTempTrainingStudent]);

  useEffect(() => {
    const syncToday = () => {
      const today = getTodayIST();
      setMinDate(today);
      setLeaveDate((prev) => (prev && prev < today ? today : prev));
    };
    const interval = setInterval(syncToday, 60000);
    window.addEventListener('focus', syncToday);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', syncToday);
    };
  }, []);

  if (isTempTrainingStudent) {
    return <Navigate to="/student/training" replace />;
  }

  const loadMyLeaves = async () => {
    setLoadingHistory(true);
    try {
      const res = await api.get('/attendance/my-leaves');
      if (res.data.success) {
        setLeaveHistory(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load leave history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    const today = getTodayIST();
    setMinDate(today);
    setDateError(null);

    if (!leaveDate || leaveDate < today) {
      setDateError('Previous dates cannot be selected. Please choose today or a future date.');
      return;
    }
    if (!reason || !reason.trim()) {
      alert('Please provide a reason for your leave request.');
      return;
    }

    setSubmitting(true);
    setSuccessMsg(null);
    try {
      const res = await api.post('/attendance/student-leave', {
        leaveDate,
        leaveType,
        reason: reason.trim()
      });

      if (res.data.success) {
        setSuccessMsg('✓ Leave request submitted successfully! Pending tutor review.');
        setReason('');
        loadMyLeaves();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting leave request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16 max-w-5xl mx-auto px-4">
      {/* Pink-to-Violet Header Banner */}
      <div className="rounded-3xl bg-white border border-blue-200 p-6 md:p-8 shadow-sm relative overflow-hidden">
        <div className="bg-white absolute -right-10 -bottom-10 w-72 h-72 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-2.5">
          <div className="bg-white inline-flex items-center space-x-2 border border-pink-200/80 px-3.5 py-1 rounded-full text-xs font-mono font-bold tracking-wider uppercase shadow-2xs">
            <FileText className="w-4 h-4 text-pink-600" />
            <span className="bg-gradient-to-r from-pink-600 via-fuchsia-600 to-violet-600 bg-clip-text text-transparent font-extrabold">
              Student Leave System
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight bg-gradient-to-r from-pink-500 via-fuchsia-600 to-violet-600 bg-clip-text text-transparent">
            Submit Leave Request
          </h1>
          <p className="text-xs md:text-sm text-slate-600 max-w-2xl leading-relaxed font-medium">
            Submit a leave request when you are unable to attend scheduled sessions. Your tutor will review and provide approval status with remarks.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Leave Form */}
        <div className="md:col-span-1 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5 h-fit">
          <h2 className="text-base font-black text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-3">
            <Send className="w-4 h-4 text-pink-600" />
            <span>New Leave Form</span>
          </h2>

          <form onSubmit={handleSubmitLeave} className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 uppercase tracking-wider block">Leave Date *</label>
              <input
                type="date"
                required
                min={minDate}
                value={leaveDate}
                onFocus={() => setMinDate(getTodayIST())}
                onChange={(e) => {
                  const val = e.target.value;
                  const today = getTodayIST();
                  setMinDate(today);
                  if (val && val < today) {
                    setDateError('Previous dates cannot be selected. Please choose today or a future date.');
                    setLeaveDate(today);
                  } else {
                    setDateError(null);
                    setLeaveDate(val);
                  }
                }}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-pink-500 font-mono shadow-xs"
              />
              {dateError && (
                <p className="text-[11px] text-rose-600 font-semibold">{dateError}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 uppercase tracking-wider block">Leave Type *</label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-pink-500 bg-white"
              >
                <option value="Full Day">Full Day</option>
                <option value="Half Day">Half Day</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 uppercase tracking-wider block">Reason *</label>
              <textarea
                rows={4}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="State your reason for leave (e.g. Medical emergency, college event...)"
                className="w-full p-3 border border-slate-300 rounded-2xl text-xs text-slate-900 focus:outline-none focus:border-pink-500 font-medium"
              />
            </div>

            {successMsg && (
              <div className="p-3 bg-white border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="bg-white w-full py-3 text-blue-800 font-bold text-xs rounded-2xl shadow-md transition cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-2 border border-[#9333EA]"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Leave Request'}</span>
            </button>
          </form>
        </div>

        {/* Leave History Table */}
        <div className="md:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <Clock className="w-4 h-4 text-pink-600" />
              <span>My Leave History ({leaveHistory.length})</span>
            </h2>
          </div>

          {loadingHistory ? (
            <div className="flex justify-center p-12">
              <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : leaveHistory.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-2 shadow-sm">
              <FileText className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No Leave History</h3>
              <p className="text-xs text-slate-500">Your submitted leave requests will be listed here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {leaveHistory.map(item => (
                <div key={item._id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-black text-slate-900 text-sm">{item.leaveDate}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono uppercase bg-white text-slate-700 border border-blue-200">
                          {item.leaveType}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 font-medium">{item.reason}</p>
                    </div>

                    <span className={`px-3 py-1 rounded-full text-xs font-bold font-mono uppercase ${ item.status === 'Approved' ? 'bg-white text-emerald-800 border border-emerald-300' : item.status === 'Rejected' ? 'bg-white text-rose-800 border border-rose-300' : 'bg-white text-amber-800 border border-amber-300' }`}>
                      {item.status}
                    </span>
                  </div>

                  {item.approvalReason && (
                    <div className="bg-white p-3 rounded-xl border border-blue-200 text-xs space-y-1">
                      <span className="text-[10px] font-bold text-blue-800 uppercase block">
                        Tutor Response {item.approvedBy?.name ? `(${item.approvedBy.name})` : ''}:
                      </span>
                      <p className="text-slate-800 font-semibold">"{item.approvalReason}"</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
