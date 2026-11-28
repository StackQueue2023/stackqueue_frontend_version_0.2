import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RefreshCw, AlertCircle, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const SQCreativeStudio = lazy(() => import('../../components/student/SQCreativeStudio'));
const SQDesignStudio = lazy(() => import('../../components/student/SQDesignStudio'));
const SQMcqQuizWorkspace = lazy(() => import('../../components/student/workspaces/SQMcqQuizWorkspace'));
const SQAnalyticsStudio = lazy(() => import('../../components/student/workspaces/SQAnalyticsStudio'));
const SQTopologyStudio = lazy(() => import('../../components/student/workspaces/SQTopologyStudio'));
const SQTestAndMarketingStudio = lazy(() => import('../../components/student/workspaces/SQTestAndMarketingStudio'));
const SQRpaAndCadStudio = lazy(() => import('../../components/student/workspaces/SQRpaAndCadStudio'));

export default function CreativeWorkspacePage() {
  const { questionId } = useParams();
  const navigate = useNavigate();
  const { applyXpUpdate } = useAuth();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionFeedback, setSubmissionFeedback] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/domain/tasks/${questionId}`);
        if (cancelled) return;
        if (res.data?.success && res.data?.data) {
          setTask(res.data.data);
        } else {
          setError('Assignment not found.');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to load assignment workspace.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [questionId]);

  const handleSubmitEvaluation = async (studioPayload) => {
    if (!task?._id) return;
    setIsSubmitting(true);
    setSubmissionFeedback(null);
    try {
      const res = await api.post(`/domain/tasks/${task._id}/submit`, {
        textAnswer: studioPayload?.textAnswer || '',
        fileUrl: studioPayload?.fileUrl || '',
        studioDocument: studioPayload?.studioDocument || null
      });
      if (res.data?.success) {
        const evalData = res.data.data?.evaluation;
        if (res.data.data?.allPassed) {
          confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
          if (res.data.data?.xp?.totalXp !== undefined) applyXpUpdate(res.data.data.xp);
        }
        setSubmissionFeedback({
          type: res.data.data?.allPassed ? 'success' : 'error',
          ...(evalData || {}),
          allPassed: Boolean(res.data.data?.allPassed)
        });
      }
    } catch (err) {
      setSubmissionFeedback({
        type: 'error',
        allPassed: false,
        finalStatus: 'Submission Error',
        improvementSuggestions: [err.response?.data?.message || err.message || 'Failed to evaluate deliverable.']
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 space-y-3">
        <RefreshCw className="w-8 h-8 text-purple-600 animate-spin" />
        <p className="text-xs font-bold text-slate-600">Loading SQ Creative Studio...</p>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white rounded-3xl border border-rose-200 p-8 max-w-md w-full text-center space-y-4 shadow-sm">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-black text-slate-900">Unable to Open Workspace</h2>
          <p className="text-xs text-slate-600">{error || 'Invalid assignment ID.'}</p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 rounded-xl bg-white border border-purple-200 text-purple-800 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Assignment</span>
          </button>
        </div>
      </div>
    );
  }

  const combined = `${task.workspaceType || ''} ${task.executionType || ''} ${task.technology || ''} ${task.domain || ''} ${task.title || ''}`.toLowerCase();
  const commonProps = {
    task,
    isLocked: Boolean(task.isLocked),
    isSubmitting,
    submissionFeedback,
    onSubmitEvaluation: handleSubmitEvaluation,
    onBack: () => navigate(-1)
  };

  // Strict 3-Track Course Separation:
  // 1. Editing Tool course (UI/UX Design / Figma / Design Workspace) -> Keep SQDesignStudio
  // 2. All remaining Non-Coding courses -> 4-option MCQ Workspace
  const isEditingToolCourse =
    task.executionType === 'DESIGN_WORKSPACE' ||
    task.workspaceType === 'FIGMA_DESIGN_WORKSPACE' ||
    String(task.technology || '').toUpperCase() === 'FIGMA' ||
    /ui\s*\/?\s*ux|figma|graphic\s*design|uiux_figma/i.test(combined);

  const studioElement = isEditingToolCourse
    ? <SQDesignStudio {...commonProps} />
    : <SQMcqQuizWorkspace {...commonProps} />;

  return (
    <Suspense fallback={<div className="fixed inset-0 bg-white flex items-center justify-center text-xs font-semibold text-[#64748B]">Loading STACK QUEUE Workspace...</div>}>
      {studioElement}
    </Suspense>
  );
}
