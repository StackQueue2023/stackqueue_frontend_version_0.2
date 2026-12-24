import React, { useState, useEffect, Suspense } from 'react';
import { lazyWithRetry } from '../../utils/lazyWithRetry';
import { useParams, useNavigate } from 'react-router-dom';
import { RefreshCw, AlertCircle, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const SQCreativeStudio = lazyWithRetry(() => import('../../components/student/SQCreativeStudio'));
const SQDesignStudio = lazyWithRetry(() => import('../../components/student/SQDesignStudio'));
const SQMcqQuizWorkspace = lazyWithRetry(() => import('../../components/student/workspaces/SQMcqQuizWorkspace'));
const SQAnalyticsStudio = lazyWithRetry(() => import('../../components/student/workspaces/SQAnalyticsStudio'));
const SQTopologyStudio = lazyWithRetry(() => import('../../components/student/workspaces/SQTopologyStudio'));
const SQTestAndMarketingStudio = lazyWithRetry(() => import('../../components/student/workspaces/SQTestAndMarketingStudio'));
const SQRpaAndCadStudio = lazyWithRetry(() => import('../../components/student/workspaces/SQRpaAndCadStudio'));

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

  // Strict Platform-Specific Workspace Routing:
  // 1. Editing Tool course (UI/UX Design / Figma / Design Workspace) -> Keep SQDesignStudio
  const isEditingToolCourse =
    task.executionType === 'DESIGN_WORKSPACE' ||
    task.workspaceType === 'FIGMA_DESIGN_WORKSPACE' ||
    String(task.technology || '').toUpperCase() === 'FIGMA' ||
    /ui\s*\/?\s*ux|figma|graphic\s*design|uiux_figma|design\s*system|ux\s*research|interaction\s*design|product\s*design/i.test(combined);

  // 2. RPA & CAD Studio (UiPath, Power Automate, Automation Anywhere, Blue Prism, IPA, CAD)
  const isRpaOrCad =
    /uipath|power\s*automate|automation\s*anywhere|blue\s*prism|\brpa\b|\bipa\b|intelligent\s*process|cad|catia|solidworks|autocad/i.test(combined);

  // 3. Topology / Cloud / DevOps / Networking / Security / IoT Studio
  const isTopologyOrCloud =
    /aws|azure|gcp|google\s*cloud|cloud|docker|kubernetes|terraform|jenkins|ci\/cd|devsecops|devops|ccna|ccnp|linux|windows\s*server|network|cyber|ethical\s*hacking|soc\s*analyst|siem|\biot\b|internet\s*of\s*things|edge\s*computing|robotics|digital\s*twin|blockchain/i.test(combined);

  // 4. Analytics / BI / Data Engineering / ERP / Database Studio
  const isAnalyticsOrErp =
    /power\s*bi|tableau|business\s*analytics|predictive\s*analytics|databricks|snowflake|spark|kafka|data\s*engineering|sap\b|salesforce|servicenow|dynamics\s*365|oracle\s*erp|postgresql|mongodb|mysql|oracle\s*database|pl\/sql|sql\s*server|excel|spreadsheet/i.test(combined);

  // 5. Testing & Operations Studio (Playwright, Selenium, Postman, Cypress, JMeter, ITIL, Agile)
  const isTestingOrOps =
    /playwright|selenium|postman|cypress|jmeter|api\s*testing|performance\s*testing|software\s*testing|marketing|\bitil\b|agile|scrum|project\s*management|business\s*analysis|enterprise\s*architecture/i.test(combined);

  let studioElement;
  if (isEditingToolCourse) {
    studioElement = <SQDesignStudio {...commonProps} />;
  } else if (isRpaOrCad) {
    studioElement = <SQRpaAndCadStudio {...commonProps} />;
  } else if (isTopologyOrCloud) {
    studioElement = <SQTopologyStudio {...commonProps} />;
  } else if (isAnalyticsOrErp) {
    studioElement = <SQAnalyticsStudio {...commonProps} />;
  } else if (isTestingOrOps) {
    studioElement = <SQTestAndMarketingStudio {...commonProps} />;
  } else if (task.executionType === 'MCQ_QUIZ' || task.workspaceType === 'MCQ_QUIZ') {
    studioElement = <SQMcqQuizWorkspace {...commonProps} />;
  } else {
    studioElement = <SQCreativeStudio {...commonProps} />;
  }

  return (
    <Suspense fallback={<div className="fixed inset-0 bg-white flex items-center justify-center text-xs font-semibold text-[#64748B]">Loading STACK QUEUE Workspace...</div>}>
      {studioElement}
    </Suspense>
  );
}
