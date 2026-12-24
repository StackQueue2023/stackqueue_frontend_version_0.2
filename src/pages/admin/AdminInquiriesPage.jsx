import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import {
  Mail,
  Search,
  Trash2,
  Send,
  CheckCircle2,
  Clock,
  Phone,
  MessageSquare,
  Globe,
  Monitor,
  Smartphone,
  RefreshCw,
  Users,
  History,
  AlertCircle
} from 'lucide-react';
import { useNotification } from '../../context/NotificationContext';

export default function AdminInquiriesPage() {
  const { showConfirm, toast } = useNotification();
  const [activeTab, setActiveTab] = useState('enquiries'); // 'enquiries' | 'visitors'
  const [messages, setMessages] = useState([]);
  const [counts, setCounts] = useState({ total: 0, unread: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMessage, setActiveMessage] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState('success');

  // Live Visitors state
  const [visitorData, setVisitorData] = useState({ onlineNow: 0, todayVisitors: 0, totalVisitors: 0, visitors: [] });
  const [loadingVisitors, setLoadingVisitors] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);

  const loadVisitors = async (allMode = showAllHistory) => {
    setLoadingVisitors(true);
    try {
      const res = await api.get(`/contact/admin/visitors?mode=${allMode ? 'all' : 'latest'}`);
      if (res.data?.success && res.data.data) {
        setVisitorData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load visitors:', err);
    } finally {
      setLoadingVisitors(false);
    }
  };

  const loadMessages = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/contact/admin/messages?status=${statusFilter}`);
      if (res.data.success) {
        setMessages(res.data.data);
        setCounts(res.data.counts || { total: res.data.data.length, unread: 0 });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();
  }, [statusFilter]);

  useEffect(() => {
    loadVisitors(showAllHistory);
    if (activeTab !== 'visitors') return;
    const timer = setInterval(() => loadVisitors(showAllHistory), 15000);
    return () => clearInterval(timer);
  }, [activeTab, showAllHistory]);

  const handleSelectMessage = async (msg) => {
    setActiveMessage(msg);
    setReplyText(msg.adminReply || '');
    if (msg.adminReply && msg.replyEmailSent === false && msg.replyEmailError) {
      setFeedbackType('error');
      setFeedback(`Previous email delivery failed: ${msg.replyEmailError}`);
    } else {
      setFeedback('');
    }

    // If unread, mark as read
    if (msg.status === 'UNREAD') {
      try {
        await api.patch(`/contact/admin/messages/${msg._id}`, { status: 'READ' });
        msg.status = 'READ';
        loadMessages();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const submitReply = async (textToSend) => {
    if (!activeMessage || !String(textToSend || '').trim()) return;

    setReplying(true);
    setFeedback('');
    try {
      const res = await api.patch(`/contact/admin/messages/${activeMessage._id}`, {
        adminReply: String(textToSend).trim()
      });
      if (res.data?.success && res.data?.emailSent) {
        setFeedbackType('success');
        setFeedback(res.data.message || 'Reply saved and email sent successfully.');
        if (res.data.data) setActiveMessage(res.data.data);
        loadMessages();
      } else {
        setFeedbackType('error');
        setFeedback(res.data?.message || 'Reply saved, but email delivery could not be confirmed.');
        if (res.data?.data) setActiveMessage(res.data.data);
        loadMessages();
      }
    } catch (err) {
      const errData = err?.response?.data;
      setFeedbackType('error');
      setFeedback(errData?.message || errData?.error || err.message || 'Failed to send reply email.');
      if (errData?.data) {
        setActiveMessage(errData.data);
        loadMessages();
      }
    } finally {
      setReplying(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    await submitReply(replyText);
  };

  const handleDelete = async (id) => {
    const confirmed = await showConfirm({
      title: 'Delete Enquiry Message',
      message: 'Are you sure you want to delete this message? This action cannot be undone.',
      confirmText: 'Delete Message',
      cancelText: 'Cancel',
      type: 'danger'
    });
    if (!confirmed) return;
    try {
      await api.delete(`/contact/admin/messages/${id}`);
      if (activeMessage?._id === id) setActiveMessage(null);
      toast.success('Message Deleted', 'Enquiry message removed successfully.');
      loadMessages();
    } catch (err) {
      console.error(err);
      toast.error('Delete Failed', err.response?.data?.message || 'Failed to delete message.');
    }
  };

  const filtered = messages.filter((m) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-purple-700 bg-white px-2.5 py-0.5 rounded-full border border-purple-200 mb-1">
            <Mail className="w-3.5 h-3.5" />
            <span>Admissions & Contact CRM</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Student & Public Inquiries</h1>
          <p className="text-xs text-slate-500">
            Review questions submitted by prospective students, parents, and college partners.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm text-center">
            <span className="text-xs text-slate-500 block">Enquiries</span>
            <span className="text-sm font-bold text-slate-900">{counts.total}</span>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl border border-amber-200 shadow-sm text-center">
            <span className="text-xs text-amber-700 block">Unread</span>
            <span className="text-sm font-bold text-amber-800">{counts.unread}</span>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl border border-emerald-200 shadow-sm text-center">
            <span className="text-xs text-emerald-700 block">Online Now</span>
            <span className="text-sm font-bold text-emerald-700">{visitorData.onlineNow}</span>
          </div>
        </div>
      </div>

      {/* Main Switch Tabs: Student Enquiries vs Live Site Visitors */}
      <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 w-fit shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab('enquiries')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'enquiries' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Student Enquiries ({counts.total})</span>
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('visitors'); loadVisitors(); }}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
            activeTab === 'visitors' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Live Site Visitors ({visitorData.onlineNow} Online)</span>
        </button>
      </div>

      {activeTab === 'visitors' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase text-emerald-700">Live Visitors (Last 5 Min)</p>
                <p className="text-2xl font-black text-slate-900 mt-0.5">{visitorData.onlineNow}</p>
              </div>
              <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <div className="bg-white p-4 rounded-2xl border border-purple-200 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase text-purple-700">Today&apos;s Visitors</p>
                <p className="text-2xl font-black text-slate-900 mt-0.5">{visitorData.todayVisitors}</p>
              </div>
              <Users className="w-6 h-6 text-purple-600" />
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Total Tracked Sessions</p>
                <p className="text-2xl font-black text-slate-900 mt-0.5">{visitorData.totalVisitors}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !showAllHistory;
                    setShowAllHistory(next);
                    loadVisitors(next);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                    showAllHistory
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white text-purple-700 border-purple-200 hover:bg-purple-50'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>{showAllHistory ? 'Last 3 Months' : 'History (3M)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => loadVisitors(showAllHistory)}
                  disabled={loadingVisitors}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingVisitors ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-black">
                  <tr>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Visitor</th>
                    <th className="px-4 py-3">IP &amp; Location</th>
                    <th className="px-4 py-3">Device / Browser</th>
                    <th className="px-4 py-3">Current Page &amp; Views</th>
                    <th className="px-4 py-3">Last Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(visitorData.visitors || []).length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-10 text-slate-400 font-semibold">
                        No site visitors recorded yet.
                      </td>
                    </tr>
                  ) : (
                    (visitorData.visitors || []).map((v) => (
                      <tr key={v._id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 whitespace-nowrap">
                          {v.isOnline ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              ONLINE
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                              RECENT
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{v.userName || 'Guest Visitor'}</div>
                          <div className="text-[11px] text-slate-500">{v.userEmail || v.userRole || 'guest'}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono text-[11px] text-slate-800">{v.ipAddress}</div>
                          <div className="text-[11px] text-slate-500">{[v.city, v.country].filter(Boolean).join(', ') || 'Location N/A'}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                            {v.deviceType === 'Mobile' ? <Smartphone className="w-3.5 h-3.5 text-purple-600" /> : <Monitor className="w-3.5 h-3.5 text-purple-600" />}
                            <span>{v.deviceType} · {v.browser}</span>
                          </div>
                          <div className="text-[11px] text-slate-500">{v.os}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono text-[11px] text-purple-700 font-semibold">{v.pagePath || '/'}</div>
                          <div className="text-[11px] text-slate-500">{v.pageViews || 1} page view(s)</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                          {v.lastActiveAt ? new Date(v.lastActiveAt).toLocaleString('en-IN') : '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          {['ALL', 'UNREAD', 'READ', 'REPLIED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${ statusFilter === st ? 'bg-white text-sq-gradient shadow-xs border border-[#9333EA]' : 'bg-white text-slate-600 hover:bg-white' }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search inquiries..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:bg-white"
          />
        </div>
      </div>

      {/* Messages Grid: List (5 cols) & Detail Viewer (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Inquiries List */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 divide-y divide-slate-100 overflow-y-auto max-h-[650px]">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading inquiries...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No inquiries found matching this filter.</div>
          ) : (
            filtered.map((msg) => (
              <div
                key={msg._id}
                onClick={() => handleSelectMessage(msg)}
                className={`p-3.5 rounded-xl cursor-pointer transition-all ${ activeMessage?._id === msg._id ? 'bg-white border border-purple-200' : 'hover:bg-white' }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="font-bold text-xs text-slate-900 truncate">{msg.name}</p>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${ msg.status === 'UNREAD' ? 'bg-white text-amber-800' : msg.status === 'REPLIED' ? 'bg-white text-emerald-800' : 'bg-white text-slate-700' }`}
                  >
                    {msg.status}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-700 truncate mb-1">{msg.subject}</p>
                <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">{msg.message}</p>
                <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                  <span>{new Date(msg.createdAt).toLocaleDateString()}</span>
                  <span>{msg.email}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Inquiry Detail & Reply Panel */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          {activeMessage ? (
            <div className="space-y-6">
              <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{activeMessage.subject}</h2>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                    <span className="font-bold text-slate-800">{activeMessage.name}</span>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1">
                      <Mail className="w-3 h-3" /> {activeMessage.email}
                    </span>
                    {activeMessage.phone && (
                      <>
                        <span>&bull;</span>
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {activeMessage.phone}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleDelete(activeMessage._id)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-white rounded-lg transition"
                  title="Delete message"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Inquiry Message Box */}
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Message Content</p>
                <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">{activeMessage.message}</p>
                <p className="text-[10px] text-slate-400 mt-3 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Received on {new Date(activeMessage.createdAt).toLocaleString()}
                </p>
              </div>

              {/* Reply Section */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-purple-600" />
                    <span>Academic Team Reply / Notes</span>
                  </h3>
                  {activeMessage.repliedAt && (
                    <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Replied on {new Date(activeMessage.repliedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>

                {feedback && (
                  <div className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                    feedbackType === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-white border-emerald-200 text-emerald-800'
                  }`}>
                    <div className="flex items-center gap-2">
                      {feedbackType === 'error' ? (
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      <span>{feedback}</span>
                    </div>
                    {feedbackType === 'error' && replyText.trim() && (
                      <button
                        type="button"
                        disabled={replying}
                        onClick={() => submitReply(replyText)}
                        className="px-3 py-1 rounded-lg bg-white border border-rose-300 text-rose-700 font-bold hover:bg-rose-100 transition shrink-0 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3 h-3 ${replying ? 'animate-spin' : ''}`} />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}

                <form onSubmit={handleSendReply} className="space-y-3">
                  <textarea
                    rows={4}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write your email reply or internal academic counselor notes..."
                    className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:bg-white resize-none"
                  />
                  <button
                    type="submit"
                    disabled={replying || !replyText.trim()}
                    className="bg-white px-6 py-2.5 text-sq-gradient font-bold rounded-xl text-xs shadow-lg shadow-purple-500/25 transition flex items-center gap-2 disabled:opacity-50 cursor-pointer border border-[#9333EA]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{replying ? 'Saving...' : 'Save Reply & Mark Handled'}</span>
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-center space-y-2">
              <Mail className="w-10 h-10 text-slate-300" />
              <p className="text-xs font-semibold">Select an inquiry from the left to view details and respond.</p>
            </div>
          )}
        </div>
      </div>
      </>
      )}
    </div>
  );
}
