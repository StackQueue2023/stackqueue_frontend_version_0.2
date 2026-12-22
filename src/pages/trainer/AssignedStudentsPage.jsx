import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import {
  Users, CheckCircle2, BookOpen, Lock, Unlock, X, AlertCircle,
  Layers, GraduationCap, Sparkles, ChevronRight, User, ShieldCheck,
  Search, RefreshCw, ArrowLeft
} from 'lucide-react';

export default function AssignedStudentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState([]);
  const selectedCourseId = searchParams.get('courseId') || null;
  const setSelectedCourseId = (cid) => {
    if (cid) setSearchParams({ courseId: cid });
    else setSearchParams({});
  };
  const [batches, setBatches] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  // Batch Shared Syllabus Modal state
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [batchModules, setBatchModules] = useState([]);
  const [batchModalLoading, setBatchModalLoading] = useState(false);
  const [updatingBatchModuleId, setUpdatingBatchModuleId] = useState(null);
  const [batchStatusMessage, setBatchStatusMessage] = useState(null);

  // Individual Student Module Modal state
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentModules, setStudentModules] = useState([]);
  const [studentModalLoading, setStudentModalLoading] = useState(false);
  const [updatingStudentModuleId, setUpdatingStudentModuleId] = useState(null);
  const [studentStatusMessage, setStudentStatusMessage] = useState(null);
  const [confirmingCourseCompletion, setConfirmingCourseCompletion] = useState(false);
  const [submittingCourseCompletion, setSubmittingCourseCompletion] = useState(false);

  const loadData = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/trainer/students', { params: { _t: Date.now() } });
      if (res.data.success) {
        const rawData = res.data;
        const studentsList = Array.isArray(rawData.data) ? rawData.data : [];
        let coursesList = Array.isArray(rawData.courses) ? rawData.courses : [];

        // Fallback: if backend hasn't been restarted yet, derive course boxes from studentsList
        if (coursesList.length === 0 && studentsList.length > 0) {
          const map = new Map();
          studentsList.forEach((st) => {
            const cObj = st.enrolledCourseId;
            const cid = String(cObj?._id || cObj || st.courseTitle || 'general');
            const cname = cObj?.title || st.courseTitle || 'Assigned Course';
            if (!map.has(cid)) {
              map.set(cid, {
                courseId: cid,
                courseName: cname,
                category: cObj?.category || '',
                status: 'Active',
                students: []
              });
            }
            const totalMod = st.progress?.totalModules || 0;
            const compMod = st.progress?.completedModules || 0;
            const pct = st.progress?.progressPercent || 0;
            map.get(cid).students.push({
              _id: `${st._id}_${cid}`,
              profileId: st._id,
              userId: st.userId,
              studentName: st.userId?.name || 'Student',
              studentId: st.studentId || st.userId?.studentId || '—',
              username: st.userId?.username || '—',
              email: st.userId?.email || '—',
              collegeName: st.collegeName || st.studentCollegeId?.name || '—',
              batchName: st.actualBatchName || st.batchId?.name || 'Individual Assignment',
              hasBatch: Boolean(st.hasBatch || st.batchId?.name),
              courseId: cid,
              courseName: cname,
              courseProgress: pct,
              completedModules: compMod,
              pendingModules: Math.max(0, totalMod - compMod),
              totalModules: totalMod,
              attendancePercentage: st.attendancePercentage ?? 0,
              learningStatus: st.progress?.learningStatus || (compMod > 0 ? 'In Progress' : 'Not Started'),
              progress: st.progress
            });
          });
          coursesList = Array.from(map.values()).map(c => ({
            ...c,
            assignedStudentCount: c.students.length
          }));
        }

        setAllStudents(studentsList);
        setCourses(coursesList);

        if (Array.isArray(rawData.batches) && rawData.batches.length > 0) {
          setBatches(rawData.batches);
        } else {
          setBatches([]);
        }
      }
    } catch (err) {
      console.error('Failed to load assigned students and batches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ════════════════════════════════════════════════════════════════
  // BATCH SHARED SYLLABUS MODAL HANDLERS
  // ════════════════════════════════════════════════════════════════
  const openBatchModal = async (batch) => {
    setSelectedBatch(batch);
    setBatchModalLoading(true);
    setBatchStatusMessage(null);
    try {
      const res = await api.get(`/tutor/domain/batch-modules/${batch._id}`);
      if (res.data.success) {
        setBatchModules(res.data.data.modules || []);
      }
    } catch (err) {
      console.error('Failed to load batch modules:', err);
      setBatchStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load batch syllabus modules.'
      });
    } finally {
      setBatchModalLoading(false);
    }
  };

  const handleUpdateBatchModuleStatus = async (moduleId, newStatus) => {
    if (!selectedBatch) return;
    setUpdatingBatchModuleId(moduleId);
    setBatchStatusMessage(null);
    try {
      const res = await api.post(`/tutor/domain/batch-modules/${selectedBatch._id}/${moduleId}/status`, {
        status: newStatus
      });
      if (res.data.success) {
        setBatchModules(prev =>
          prev.map(m => m._id === moduleId ? { ...m, status: newStatus, isLocked: newStatus === 'not_started' } : m)
        );
        setBatchStatusMessage({
          type: 'success',
          text: `Module updated to "${newStatus.replace('_', ' ').toUpperCase()}" for all batch students!`
        });
        setTimeout(() => setBatchStatusMessage(null), 4000);
        // Refresh cohort data
        loadData();
      }
    } catch (err) {
      console.error('Failed to update batch module status:', err);
      setBatchStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update batch module status.'
      });
    } finally {
      setUpdatingBatchModuleId(null);
    }
  };

  // ════════════════════════════════════════════════════════════════
  // INDIVIDUAL STUDENT MODULE MODAL HANDLERS
  // ════════════════════════════════════════════════════════════════
  const openStudentModal = async (student) => {
    setSelectedStudent(student);
    setConfirmingCourseCompletion(false);
    setStudentModalLoading(true);
    setStudentStatusMessage(null);
    try {
      const studentUserId = student.userId?._id || student.userId;
      const courseQuery = student.courseId ? `?courseId=${encodeURIComponent(student.courseId)}` : '';
      const res = await api.get(`/tutor/domain/student-modules/${studentUserId}${courseQuery}`);
      if (res.data.success) {
        setStudentModules(res.data.data.modules || []);
      }
    } catch (err) {
      console.error('Failed to load student modules:', err);
      setStudentStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to load student modules.'
      });
    } finally {
      setStudentModalLoading(false);
    }
  };

  const handleUpdateStudentModuleStatus = async (moduleId, newStatus) => {
    if (!selectedStudent) return;
    const studentUserId = selectedStudent.userId?._id || selectedStudent.userId;
    setUpdatingStudentModuleId(moduleId);
    setStudentStatusMessage(null);
    try {
      const res = await api.post(`/tutor/domain/student-modules/${studentUserId}/${moduleId}/status`, {
        status: newStatus
      });
      if (res.data.success) {
        const updatedModules = studentModules.map(m =>
          m._id === moduleId ? { ...m, status: newStatus, isLocked: newStatus === 'not_started' } : m
        );
        setStudentModules(updatedModules);

        const newCompletedCount = updatedModules.filter(m => m.status === 'completed').length;
        const newTotalCount = updatedModules.length;
        const newPendingCount = Math.max(0, newTotalCount - newCompletedCount);
        const newProgressPct = newTotalCount > 0 ? Math.round((newCompletedCount / newTotalCount) * 100) : 0;
        const targetCourseId = String(selectedStudent.courseId || '');

        setCourses(prevCourses =>
          prevCourses.map(c => {
            if (targetCourseId && String(c.courseId) !== targetCourseId) return c;
            return {
              ...c,
              students: (c.students || []).map(st => {
                const stUid = String(st.userId?._id || st.userId || '');
                if (stUid !== String(studentUserId)) return st;
                return {
                  ...st,
                  completedModules: newCompletedCount,
                  pendingModules: newPendingCount,
                  totalModules: newTotalCount,
                  courseProgress: newProgressPct,
                  allModulesCompleted: newTotalCount > 0 && newCompletedCount >= newTotalCount
                };
              })
            };
          })
        );

        setStudentStatusMessage({
          type: 'success',
          text: `Module updated to "${newStatus.replace('_', ' ').toUpperCase()}" for this student.`
        });
        setTimeout(() => setStudentStatusMessage(null), 4000);
        await loadData({ silent: true });
      }
    } catch (err) {
      console.error('Failed to update student module status:', err);
      setStudentStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update module status.'
      });
    } finally {
      setUpdatingStudentModuleId(null);
    }
  };

  const handleConfirmCourseCompletion = async () => {
    if (!selectedStudent) return;
    const studentUserId = selectedStudent.userId?._id || selectedStudent.userId;
    const courseId = selectedStudent.courseId || selectedStudent.enrolledCourseId?._id || selectedStudent.enrolledCourseId;
    if (!studentUserId || !courseId) return;

    setSubmittingCourseCompletion(true);
    setStudentStatusMessage(null);
    try {
      const res = await api.post('/tutor/domain/confirm-course-completion', {
        studentUserId,
        courseId
      });
      if (res.data?.success) {
        setSelectedStudent(prev => prev ? {
          ...prev,
          learningStatus: 'Completed',
          tutorConfirmedCompleted: true,
          completionDate: res.data.data?.completionDate || new Date().toISOString(),
          completedByTutorName: res.data.data?.completedByTutorName || ''
        } : null);
        setConfirmingCourseCompletion(false);
        setStudentStatusMessage({
          type: 'success',
          text: res.data.message || 'Course marked as Completed!'
        });
        loadData();
      }
    } catch (err) {
      setStudentStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to confirm course completion.'
      });
    } finally {
      setSubmittingCourseCompletion(false);
    }
  };

  const selectedCourse = selectedCourseId
    ? (courses.find(c => c.courseId === selectedCourseId) || null)
    : null;

  // Filter students based on search within the selected course
  const filterCourseStudent = (st) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (st.studentName || '').toLowerCase().includes(q) ||
      (st.studentId || '').toLowerCase().includes(q) ||
      (st.username || '').toLowerCase().includes(q) ||
      (st.email || '').toLowerCase().includes(q) ||
      (st.collegeName || '').toLowerCase().includes(q) ||
      (st.batchName || '').toLowerCase().includes(q)
    );
  };

  const selectedCourseStudents = (selectedCourse?.students || []).filter(filterCourseStudent);
  const uniqueTotalStudents = new Set(
    courses.flatMap(c => (c.students || []).map(s => String(s.userId?._id || s.userId)))
  ).size;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs font-bold text-slate-500">Loading Assigned Courses &amp; Students...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto px-2 sm:px-4">
      {/* HEADER BANNER */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2 text-blue-800 font-bold text-xs uppercase tracking-wider font-mono">
            <GraduationCap className="w-4 h-4 text-blue-800" />
            <span>Tutor Command Center &bull; Course-Wise Assigned Students</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Assigned Courses &amp; Students
          </h1>
          <p className="text-xs md:text-sm text-slate-600 max-w-2xl leading-relaxed">
            Select a course card below to view your assigned students, track course-specific module progress &amp; attendance, and update module completions.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="bg-white border border-slate-200/90 px-4 py-2.5 rounded-2xl text-center shadow-xs">
            <span className="text-[10px] text-slate-500 block uppercase font-mono font-bold">Courses</span>
            <span className="text-lg font-black text-purple-700">{courses.length}</span>
          </div>
          <div className="bg-white border border-slate-200/90 px-4 py-2.5 rounded-2xl text-center shadow-xs">
            <span className="text-[10px] text-slate-500 block uppercase font-mono font-bold">Unique Students</span>
            <span className="text-lg font-black text-slate-900">{uniqueTotalStudents || allStudents.length}</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl text-slate-700 cursor-pointer shadow-xs"
            title="Refresh Courses & Students"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* COURSE CARDS VIEW (shown only when no course is selected) */}
      {!selectedCourse && (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-purple-600" />
            <span>Your Assigned Courses ({courses.length})</span>
          </h2>
          <span className="text-[11px] text-slate-400 font-semibold">Click a course card to open its students</span>
        </div>

        {courses.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-2">
            <BookOpen className="w-9 h-9 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No Courses Assigned Yet</p>
            <p className="text-xs text-slate-500">Courses with students assigned to you by the admin will appear here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map((course) => {
              return (
                <button
                  key={course.courseId}
                  type="button"
                  onClick={() => setSelectedCourseId(course.courseId)}
                  className="text-left rounded-3xl p-5 border-2 transition-all cursor-pointer flex flex-col justify-between gap-4 shadow-xs bg-white border-slate-200 hover:border-purple-400 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 border border-purple-200 flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {course.status || 'Active'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-black text-slate-900 line-clamp-1">
                      {course.courseName}
                    </h3>
                    {course.category && (
                      <p className="text-[11px] font-semibold text-slate-500">{course.category}</p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-purple-600" />
                      <span>{course.assignedStudentCount} Student{course.assignedStudentCount === 1 ? '' : 's'}</span>
                    </span>
                    <span className="text-[11px] font-bold text-purple-700 flex items-center gap-1">
                      <span>View Students</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* SELECTED COURSE STUDENT LISTING (DEDICATED VIEW) */}
      {selectedCourse && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCourseId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-3 py-1.5 rounded-xl cursor-pointer transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to All Courses</span>
              </button>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  {selectedCourse.courseName} — Assigned Students
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
                  {selectedCourseStudents.length}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Click any student row to view and update their course-specific module progress.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Search student, ID, college, batch..."
                  className="pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-purple-500"
                />
              </div>

              {batches
                .filter(b => !b.course?._id || String(b.course._id) === String(selectedCourse.courseId))
                .map(b => (
                  <button
                    key={b._id}
                    type="button"
                    onClick={() => openBatchModal(b)}
                    className="px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 text-xs font-bold cursor-pointer"
                  >
                    Batch Syllabus: {b.name}
                  </button>
                ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <th className="py-3 px-3.5">Student Name</th>
                  <th className="py-3 px-3.5">Student ID</th>
                  <th className="py-3 px-3.5">Username</th>
                  <th className="py-3 px-3.5">Email</th>
                  <th className="py-3 px-3.5">College Name</th>
                  <th className="py-3 px-3.5">Batch Name</th>
                  <th className="py-3 px-3.5">Course Progress</th>
                  <th className="py-3 px-3.5 text-center">Completed Modules</th>
                  <th className="py-3 px-3.5 text-center">Pending Modules</th>
                  <th className="py-3 px-3.5 text-center">Attendance</th>
                  <th className="py-3 px-3.5 text-center">Learning Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {selectedCourseStudents.length === 0 ? (
                  <tr>
                    <td colSpan="11" className="py-10 text-center text-slate-400 font-medium">
                      No assigned students found for this course.
                    </td>
                  </tr>
                ) : (
                  selectedCourseStudents.map((st) => {
                    const statusColor =
                      st.learningStatus === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : st.learningStatus === 'In Progress'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : st.learningStatus === 'Discontinued'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200';
                    return (
                      <tr
                        key={st._id}
                        onClick={() => openStudentModal(st)}
                        className="hover:bg-purple-50/40 cursor-pointer transition"
                      >
                        <td className="py-3 px-3.5 font-bold text-slate-900">{st.studentName}</td>
                        <td className="py-3 px-3.5 font-mono font-bold text-blue-800">{st.studentId}</td>
                        <td className="py-3 px-3.5 font-mono text-slate-600">@{st.username}</td>
                        <td className="py-3 px-3.5 text-slate-600">{st.email}</td>
                        <td className="py-3 px-3.5 text-slate-700 font-medium">{st.collegeName || '—'}</td>
                        <td className="py-3 px-3.5 font-semibold text-purple-700">{st.batchName}</td>
                        <td className="py-3 px-3.5 min-w-[120px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="bg-sq-gradient h-full rounded-full"
                                style={{ width: `${st.courseProgress || 0}%` }}
                              />
                            </div>
                            <span className="font-mono font-bold text-slate-700">{st.courseProgress || 0}%</span>
                          </div>
                        </td>
                        <td className="py-3 px-3.5 text-center font-mono font-bold text-emerald-700">{st.completedModules}</td>
                        <td className="py-3 px-3.5 text-center font-mono font-bold text-amber-700">{st.pendingModules}</td>
                        <td className="py-3 px-3.5 text-center font-mono font-bold text-slate-700">{st.attendancePercentage ?? 0}%</td>
                        <td className="py-3 px-3.5 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusColor}`}>
                            {st.learningStatus}
                          </span>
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

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* MODAL 1: BATCH COMMON SYLLABUS & SHARED MODULES CONTROL        */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {selectedBatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 max-w-3xl w-full rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="bg-white p-6 border-b border-slate-100 flex items-start justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-white px-2.5 py-0.5 rounded text-blue-800 font-mono font-black text-xs uppercase border border-[#9333EA]">
                    {selectedBatch.code || 'BATCH'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-white text-purple-800 text-xs font-bold">
                    {selectedBatch.course?.title || 'Shared Course Syllabus'}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    &bull; {selectedBatch.studentCount || (selectedBatch.students?.length || 0)} Students in Batch
                  </span>
                </div>
                <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <span>Common Batch Syllabus:</span>
                  <span className="text-blue-800">{selectedBatch.name}</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Centrally manage the shared syllabus. Setting a module to ⚡ <strong>Processing</strong> immediately unlocks it for <strong>every student in this batch</strong>.
                </p>
              </div>

              <button
                onClick={() => setSelectedBatch(null)}
                className="p-1.5 rounded-full hover:bg-white text-slate-500 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Alert Message */}
            {batchStatusMessage && (
              <div className={`mx-6 mt-4 p-3 rounded-2xl text-xs font-semibold flex items-center space-x-2.5 ${ batchStatusMessage.type === 'success' ? 'bg-white border border-emerald-200 text-emerald-800' : 'bg-white border border-rose-200 text-rose-800' }`}>
                {batchStatusMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{batchStatusMessage.text}</span>
              </div>
            )}

            {/* Course Completion Confirmation Bar */}
            {!studentModalLoading && studentModules.length > 0 && (() => {
              const allModulesCompleted = studentModules.every((m) => m.status === 'completed');
              const isConfirmedCompleted = selectedStudent.learningStatus === 'Completed' || selectedStudent.tutorConfirmedCompleted;
              const isDiscontinued = selectedStudent.learningStatus === 'Discontinued';
              if (isConfirmedCompleted) {
                return (
                  <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        Course Confirmed as Completed
                        {selectedStudent.completedByTutorName ? ` by ${selectedStudent.completedByTutorName}` : ''}
                      </span>
                    </div>
                    {selectedStudent.completionDate && (
                      <span className="text-[11px] font-mono text-emerald-700 shrink-0">
                        {new Date(selectedStudent.completionDate).toLocaleDateString('en-IN')}
                      </span>
                    )}
                  </div>
                );
              }
              if (allModulesCompleted && !isDiscontinued) {
                return (
                  <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-blue-50 border border-blue-200 space-y-2.5 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="font-black text-blue-950">All {studentModules.length} modules completed — Status: In Progress</div>
                        <div className="text-[11px] text-blue-700">Tutor confirmation is required to mark this course as Completed.</div>
                      </div>
                      {!confirmingCourseCompletion && (
                        <button
                          type="button"
                          onClick={() => setConfirmingCourseCompletion(true)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition shrink-0 cursor-pointer flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Mark Course as Completed</span>
                        </button>
                      )}
                    </div>
                    {confirmingCourseCompletion && (
                      <div className="pt-2 border-t border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="font-bold text-slate-800">
                          Confirm completion for {selectedStudent.studentName || selectedStudent.userId?.name} ({selectedStudent.studentId}) — {selectedStudent.courseName || selectedStudent.courseTitle}?
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={submittingCourseCompletion}
                            onClick={() => setConfirmingCourseCompletion(false)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={submittingCourseCompletion}
                            onClick={handleConfirmCourseCompletion}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
                          >
                            {submittingCourseCompletion ? 'Confirming...' : 'Confirm Completion'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }
              return null;
            })()}

            {/* Modules List */}
            <div className="p-6 flex-1 overflow-y-auto space-y-3">
              {batchModalLoading ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-2">
                  <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-xs font-bold text-slate-500">Loading common modules for {selectedBatch.name}...</p>
                </div>
              ) : batchModules.length === 0 ? (
                <div className="text-center py-12 text-slate-400 font-semibold text-xs">
                  No syllabus modules found for this batch's assigned course.
                </div>
              ) : (
                batchModules.map((mod) => {
                  const isUpdating = updatingBatchModuleId === mod._id;
                  const status = mod.status || 'not_started';

                  return (
                    <div
                      key={mod._id}
                      className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${ status === 'processing' ? 'bg-white border-blue-200 shadow-2xs' : status === 'completed' ? 'bg-white border-emerald-200' : 'bg-white border-blue-200' }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-white border border-blue-200 text-slate-700 shadow-2xs">
                            Mod {mod.order}
                          </span>
                          <h4 className="font-black text-sm text-slate-900 truncate">
                            {mod.title}
                          </h4>
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono">
                          Batch Progress: <strong>{mod.studentsCompletedAllTasks || 0} / {mod.totalStudents || 0} Students Completed All Tasks</strong> &bull; {mod.totalTasks || 0} Domain Tasks Total
                        </p>
                      </div>

                      {/* 3 Status Selector Buttons for Batch */}
                      <div className="flex items-center gap-2 shrink-0">
                        {/* 1. Locked */}
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleUpdateBatchModuleStatus(mod._id, 'not_started')}
                          title="Lock module for all batch students"
                          style={
                            status === 'not_started'
                              ? { backgroundColor: '#E9D5FF', color: '#6B21A8', borderColor: '#9333EA' }
                              : { backgroundColor: '#FFFFFF', color: '#475569', borderColor: '#E2E8F0' }
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer border ${ status === 'not_started' ? 'shadow-xs ring-2 ring-purple-400/30' : 'hover:bg-slate-50' }`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Locked</span>
                        </button>

                        {/* 2. Processing (Unlocked) */}
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleUpdateBatchModuleStatus(mod._id, 'processing')}
                          title="Unlock module for all batch students"
                          style={
                            status === 'processing'
                              ? { backgroundColor: '#BFDBFE', color: '#1D4ED8', borderColor: '#3B82F6' }
                              : { backgroundColor: '#FFFFFF', color: '#475569', borderColor: '#E2E8F0' }
                          }
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer border ${ status === 'processing' ? 'shadow-xs ring-2 ring-blue-400/30' : 'hover:bg-slate-50' }`}
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Processing</span>
                        </button>

                        {/* 3. Completed */}
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleUpdateBatchModuleStatus(mod._id, 'completed')}
                          title="Mark module completed for batch"
                          style={
                            status === 'completed'
                              ? { backgroundColor: '#BBF7D0', color: '#166534', borderColor: '#16A34A' }
                              : { backgroundColor: '#FFFFFF', color: '#475569', borderColor: '#E2E8F0' }
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer border ${ status === 'completed' ? 'shadow-xs ring-2 ring-emerald-400/30' : 'hover:bg-slate-50' }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Completed</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-white flex items-center justify-between text-xs text-slate-500">
              <span className="text-[11px] text-slate-600 font-medium">
                Changes synchronize to all {selectedBatch.studentCount || (selectedBatch.students?.length || 0)} students in this cohort immediately.
              </span>
              <button
                type="button"
                onClick={() => setSelectedBatch(null)}
                className="px-5 py-2 bg-white hover:bg-white text-slate-800 border border-slate-300 font-bold rounded-xl transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* MODAL 2: INDIVIDUAL STUDENT MODULE CONTROL                     */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 max-w-2xl w-full rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-start justify-between bg-white">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded bg-white text-purple-800 text-[10px] font-mono font-black uppercase">
                    {selectedStudent.courseName || selectedStudent.courseTitle || selectedStudent.enrolledCourseId?.title || 'Syllabus'}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    ID: <strong>{selectedStudent.studentId || selectedStudent.userId?.studentId || 'N/A'}</strong>
                  </span>
                  {selectedStudent.hasBatch ? (
                    <span className="text-xs text-blue-800 font-bold font-mono">
                      &bull; Batch: {selectedStudent.batchName || selectedStudent.actualBatchName}
                    </span>
                  ) : (
                    <span className="text-xs text-violet-700 font-bold">
                      &bull; Individual Track
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <span>Module Lock & Availability:</span>
                  <span className="text-blue-800">{selectedStudent.userId?.name}</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Control module access for this student. Set to ⚡ <strong>Processing</strong> to unlock tasks.
                </p>
              </div>

              <button
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-full hover:bg-white text-slate-500 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Status Alert Message */}
            {studentStatusMessage && (
              <div className={`mx-6 mt-4 p-3 rounded-2xl text-xs font-semibold flex items-center space-x-2.5 ${ studentStatusMessage.type === 'success' ? 'bg-white border border-emerald-200 text-emerald-800' : 'bg-white border border-rose-200 text-rose-800' }`}>
                {studentStatusMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{studentStatusMessage.text}</span>
              </div>
            )}

            {/* Course Completion Confirmation Bar */}
            {!studentModalLoading && studentModules.length > 0 && (() => {
              const allModulesCompleted = studentModules.every((m) => m.status === 'completed');
              const isConfirmedCompleted = selectedStudent.learningStatus === 'Completed' || selectedStudent.tutorConfirmedCompleted;
              const isDiscontinued = selectedStudent.learningStatus === 'Discontinued';
              if (isConfirmedCompleted) {
                return (
                  <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        Course Confirmed as Completed
                        {selectedStudent.completedByTutorName ? ` by ${selectedStudent.completedByTutorName}` : ''}
                      </span>
                    </div>
                    {selectedStudent.completionDate && (
                      <span className="text-[11px] font-mono text-emerald-700 shrink-0">
                        {new Date(selectedStudent.completionDate).toLocaleDateString('en-IN')}
                      </span>
                    )}
                  </div>
                );
              }
              if (allModulesCompleted && !isDiscontinued) {
                return (
                  <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-blue-50 border border-blue-200 space-y-2.5 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="font-black text-blue-950">All {studentModules.length} modules completed — Status: In Progress</div>
                        <div className="text-[11px] text-blue-700">Tutor confirmation is required to mark this course as Completed.</div>
                      </div>
                      {!confirmingCourseCompletion && (
                        <button
                          type="button"
                          onClick={() => setConfirmingCourseCompletion(true)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition shrink-0 cursor-pointer flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Mark Course as Completed</span>
                        </button>
                      )}
                    </div>
                    {confirmingCourseCompletion && (
                      <div className="pt-2 border-t border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="font-bold text-slate-800">
                          Confirm completion for {selectedStudent.studentName || selectedStudent.userId?.name} ({selectedStudent.studentId}) — {selectedStudent.courseName || selectedStudent.courseTitle}?
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={submittingCourseCompletion}
                            onClick={() => setConfirmingCourseCompletion(false)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={submittingCourseCompletion}
                            onClick={handleConfirmCourseCompletion}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
                          >
                            {submittingCourseCompletion ? 'Confirming...' : 'Confirm Completion'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }
              return null;
            })()}

            {/* Modules List */}
            <div className="p-6 flex-1 overflow-y-auto space-y-3">
              {studentModalLoading ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-2">
                  <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-xs font-bold text-slate-500">Loading module status...</p>
                </div>
              ) : studentModules.length === 0 ? (
                <div className="text-center py-12 text-slate-400 font-semibold text-xs">
                  No syllabus modules found for this student.
                </div>
              ) : (
                studentModules.map((mod) => {
                  const isUpdating = updatingStudentModuleId === mod._id;
                  const status = mod.status || 'not_started';

                  return (
                    <div
                      key={mod._id}
                      className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${ status === 'processing' ? 'bg-white border-blue-200 shadow-2xs' : status === 'completed' ? 'bg-white border-emerald-200' : 'bg-white border-blue-200' }`}
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-white border border-blue-200 text-slate-700 shadow-2xs">
                            Mod {mod.order}
                          </span>
                          <h4 className="font-black text-sm text-slate-900 truncate">
                            {mod.title}
                          </h4>
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono">
                          Completed: <strong>{mod.completedTasks || 0} / {mod.totalTasks || 0} Tasks</strong>
                          {mod.inProgressTasks > 0 && ` (${mod.inProgressTasks} in progress)`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleUpdateStudentModuleStatus(mod._id, 'not_started')}
                          title="Lock module"
                          style={
                            status === 'not_started'
                              ? { backgroundColor: '#E9D5FF', color: '#6B21A8', borderColor: '#9333EA' }
                              : { backgroundColor: '#FFFFFF', color: '#475569', borderColor: '#E2E8F0' }
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer border ${ status === 'not_started' ? 'shadow-xs ring-2 ring-purple-400/30' : 'hover:bg-slate-50' }`}
                        >
                          <Lock className="w-3 h-3" />
                          <span>Locked</span>
                        </button>

                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleUpdateStudentModuleStatus(mod._id, 'processing')}
                          title="Unlock module"
                          style={
                            status === 'processing'
                              ? { backgroundColor: '#BFDBFE', color: '#1D4ED8', borderColor: '#3B82F6' }
                              : { backgroundColor: '#FFFFFF', color: '#475569', borderColor: '#E2E8F0' }
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer border ${ status === 'processing' ? 'shadow-xs ring-2 ring-blue-400/30' : 'hover:bg-slate-50' }`}
                        >
                          <Unlock className="w-3 h-3" />
                          <span>Processing</span>
                        </button>

                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleUpdateStudentModuleStatus(mod._id, 'completed')}
                          title="Mark completed"
                          style={
                            status === 'completed'
                              ? { backgroundColor: '#BBF7D0', color: '#166534', borderColor: '#16A34A' }
                              : { backgroundColor: '#FFFFFF', color: '#475569', borderColor: '#E2E8F0' }
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer border ${ status === 'completed' ? 'shadow-xs ring-2 ring-emerald-400/30' : 'hover:bg-slate-50' }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Completed</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-white flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="px-5 py-2 bg-white hover:bg-white text-slate-800 border border-slate-300 font-bold rounded-xl transition cursor-pointer text-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
