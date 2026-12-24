import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import MarkdownRenderer from '../common/MarkdownRenderer';
import ExpectedOutputPreview from './ExpectedOutputPreview';
import { useAuth } from '../../context/AuthContext';
import confetti from 'canvas-confetti';
import {
  X, CheckCircle2, XCircle,
  Clock, Zap, Terminal, BookOpen,
  ChevronLeft, ChevronRight, ArrowRight, Play
} from 'lucide-react';
import InterviewCodeEditor from '../interview-game/InterviewCodeEditor';
import { MINIMAL_TEMPLATES, getStudentAllowedLanguages, DOMAIN_TO_LANG } from '../../utils/studentLanguages';
import { normalizeErrorText, normalizeRunResult } from '../../utils/formatRunError';
import { useNotification } from '../../context/NotificationContext';

export default function QuestionWorkspaceModal({
  task,
  moduleTitle,
  domain = 'java',
  isCompletedCourse = false,
  onClose = () => {},
  onSuccess = () => {},
  onNextTask = null,
  hasNextTask = false,
  onPrevTask = null,
  hasPrevTask = false,
  currentIndex = 0,
  totalTasks = 1
}) {
  const { applyXpUpdate } = useAuth();
  const { showConfirm } = useNotification();
  const navigate = useNavigate();
  const taskDomain = (task?.domain || domain || 'java').toLowerCase();
  const isUnsupportedWorkspace = (
    task?.executionType === 'UNSUPPORTED' ||
    task?.workspaceType === 'UNSUPPORTED_WORKSPACE' ||
    task?.compiler === 'UNSUPPORTED'
  );
  const isDesignWorkspace = (
    task?.executionType === 'DESIGN_WORKSPACE' ||
    String(task?.technology || '').toUpperCase() === 'FIGMA' ||
    task?.compiler === 'DESIGN_WORKSPACE' ||
    taskDomain.includes('figma') ||
    taskDomain.includes('uiux')
  );
  const isNonCodingExec = [
    'DESIGN_WORKSPACE', 'SPREADSHEET_EDITOR', 'PRESENTATION_EDITOR', 'DIAGRAM_BUILDER',
    'CAMPAIGN_WORKSPACE', 'QA_WORKSPACE', 'CLOUD_SANDBOX', 'DEVOPS_PIPELINE', 'TEXT_EDITOR', 'UNSUPPORTED'
  ].includes(task?.executionType);
  const questionCategory = (isDesignWorkspace || isNonCodingExec)
    ? 'NON_CODING'
    : (task?.questionCategory || (
      task?.evaluationMethod === 'conceptual' ? 'NON_CODING' :
      (task?.evaluationMethod === 'database_query' || task?.executionType === 'QUERY_PLAYGROUND' || task?.compiler === 'mongodb' || taskDomain === 'mongodb' || taskDomain === 'nosql') ? 'DATABASE_QUERY' :
      'CODING'
    ));
  const compilerHint = String(task?.compiler || '').toLowerCase();
  const targetLang = questionCategory === 'DATABASE_QUERY'
    ? (compilerHint === 'sql' ? 'sql' : 'mongodb')
    : (['python', 'java', 'cpp', 'c', 'javascript', 'sql'].includes(compilerHint)
      ? compilerHint
      : (DOMAIN_TO_LANG[taskDomain] || (['python', 'java', 'cpp', 'c', 'javascript', 'sql'].includes(taskDomain) ? taskDomain : 'java')));

  const [availableLanguages, setAvailableLanguages] = useState([targetLang]);
  const [selectedLanguage, setSelectedLanguage] = useState(targetLang);
  
  const initialCode = task.submittedCode || MINIMAL_TEMPLATES[targetLang] || MINIMAL_TEMPLATES.java;
  const [code, setCode] = useState(initialCode);
  const [codeMap, setCodeMap] = useState({ [targetLang]: initialCode });
  const [textAnswer, setTextAnswer] = useState(task?.submittedTextAnswer || '');
  const [figmaUrl, setFigmaUrl] = useState(task?.submittedFigmaUrl || '');
  const [screenshotData, setScreenshotData] = useState(task?.submittedScreenshot || '');

  const [isRunning, setIsRunning] = useState(false);
  const [isCustomRunning, setIsCustomRunning] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [runResults, setRunResults] = useState(null);
  const [lastExecutedCode, setLastExecutedCode] = useState(null);
  const [lastExecutedLang, setLastExecutedLang] = useState(null);
  const [lastExecutedTaskId, setLastExecutedTaskId] = useState(null);
  const [submissionFeedback, setSubmissionFeedback] = useState(null);
  const [activeTab, setActiveTab] = useState('problem'); // 'problem' | 'results'
  const [selectedTestCaseIdx, setSelectedTestCaseIdx] = useState(0);
  const autoAdvanceTimerRef = useRef(null);

  const isLocked = task.status === 'locked';
  const isCompleted = task.status === 'completed' || isCompletedCourse;

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  // Determine if current exact editor contents have executed cleanly without compile/runtime/service errors
  const failedStatuses = [
    'COMPILE_ERROR',
    'COMPILATION_ERROR',
    'SYNTAX_ERROR',
    'RUNTIME_ERROR',
    'TIME_LIMIT_EXCEEDED',
    'TIMEOUT',
    'SECURITY_VIOLATION',
    'ERROR'
  ];
  const runStatusUpper = String(runResults?.status || '').toUpperCase();
  const hasRunCurrentCode = Boolean(
    runResults &&
    !failedStatuses.includes(runStatusUpper) &&
    !runResults.error &&
    !(Array.isArray(runResults.testResults) &&
      runResults.testResults.some(
        (tr) => tr?.error && /compile|syntax|runtime|timeout|security|exception/i.test(String(tr.error))
      )) &&
    lastExecutedCode === code &&
    lastExecutedLang === selectedLanguage &&
    lastExecutedTaskId === task?._id
  );

  // Eligible to submit only when current code has executed cleanly (or challenge is already completed)
  const canSubmit = !isLocked && (hasRunCurrentCode || isCompleted);

  // Lock background scrolling while modal is open, and add Escape listener
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting && !isRunning) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, isSubmitting, isRunning]);

  // Ensure language is strictly locked to task's course domain
  useEffect(() => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setActiveTab('problem');
    setSelectedTestCaseIdx(0);
    setSelectedLanguage(targetLang);
    setAvailableLanguages([targetLang]);
    const langCode = task.submittedCode || MINIMAL_TEMPLATES[targetLang] || MINIMAL_TEMPLATES.java;
    setCode(langCode);
    setCodeMap({ [targetLang]: langCode });
    setTextAnswer(task?.submittedTextAnswer || '');
    setFigmaUrl(task?.submittedFigmaUrl || '');
    setScreenshotData(task?.submittedScreenshot || '');
    setLastExecutedCode(null);
    setLastExecutedLang(null);
    setLastExecutedTaskId(null);
    setRunResults(null);
    setSubmissionFeedback(null);
    setCustomInput('');
  }, [task, domain, targetLang]);

  const handleCodeChange = (newCode) => {
    setCode(newCode);
    setCodeMap(prev => ({ ...prev, [selectedLanguage]: newCode }));
    // If user modifies previously tested code, invalidate current execution verification
    if (lastExecutedCode !== null && newCode !== lastExecutedCode) {
      setLastExecutedCode(null);
    }
  };

  const handleLanguageChange = (newLang) => {
    setSelectedLanguage(newLang);
    const existingCode = codeMap[newLang] || MINIMAL_TEMPLATES[newLang] || '';
    setCode(existingCode);
    setLastExecutedCode(null);
    setLastExecutedLang(null);
    setLastExecutedTaskId(null);
  };

  const handleRun = async () => {
    setIsRunning(true);
    setSubmissionFeedback(null);
    try {
      const runUrl = task.isModuleQuestion
        ? `/domain/questions/${task._id}/run`
        : `/domain/tasks/${task._id}/run`;
      const res = await api.post(runUrl, {
        code,
        language: selectedLanguage
      });
      const dataPayload = res.data?.data || res.data;
      if (res.data.success && dataPayload) {
        const normalized = normalizeRunResult(dataPayload);
        setRunResults(normalized);
        setActiveTab('results');
        setSelectedTestCaseIdx(0);

        if (normalized.allPassed) {
          setLastExecutedCode(code);
          setLastExecutedLang(selectedLanguage);
          setLastExecutedTaskId(task._id);
        } else {
          setLastExecutedCode(null);
          setLastExecutedLang(null);
          setLastExecutedTaskId(null);
        }
      } else {
        setRunResults({
          allPassed: false,
          compilationError: normalizeErrorText(res.data?.message || res.data?.error) || 'Execution failed',
          testResults: []
        });
        setActiveTab('results');
        setLastExecutedCode(null);
        setLastExecutedLang(null);
        setLastExecutedTaskId(null);
      }
    } catch (err) {
      const errMsg = normalizeErrorText(err.response?.data?.message || err.response?.data?.error || err.message) || 'Execution error';
      setRunResults({
        allPassed: false,
        compilationError: errMsg,
        testResults: []
      });
      setActiveTab('results');
      setLastExecutedCode(null);
      setLastExecutedLang(null);
      setLastExecutedTaskId(null);
    } finally {
      setIsRunning(false);
    }
  };

  const handleRunCustom = async () => {
    if (!customInput.trim()) return;
    setIsCustomRunning(true);
    setSubmissionFeedback(null);
    try {
      const runUrl = task.isModuleQuestion
        ? `/domain/questions/${task._id}/run`
        : `/domain/tasks/${task._id}/run`;
      const res = await api.post(runUrl, {
        code,
        language: selectedLanguage,
        customInput
      });
      const dataPayload = res.data?.data || res.data;
      if (res.data.success && dataPayload) {
        setRunResults(normalizeRunResult(dataPayload));
      } else {
        const errMsg = normalizeErrorText(res.data?.message || res.data?.error) || 'Custom execution failed';
        setRunResults({
          allPassed: false,
          compilationError: errMsg,
          testResults: [{ caseNumber: 1, passed: false, error: errMsg }]
        });
      }
    } catch (err) {
      const errMsg = normalizeErrorText(err.response?.data?.message || err.response?.data?.error || err.message) || 'Custom execution error';
      setRunResults({
        allPassed: false,
        compilationError: errMsg,
        testResults: [{ caseNumber: 1, passed: false, error: errMsg }]
      });
    } finally {
      setIsCustomRunning(false);
    }
  };

  const handleSubmitNonCoding = async (studioPayload = null) => {
    const ans = (studioPayload?.textAnswer ?? textAnswer ?? '').trim();
    const link = (studioPayload?.figmaUrl ?? figmaUrl ?? '').trim();
    const shot = (studioPayload?.fileUrl ?? screenshotData ?? '').trim();
    const studioDocument = studioPayload?.studioDocument || null;
    const elemCount = Array.isArray(studioDocument?.pages)
      ? studioDocument.pages.reduce((sum, p) => sum + (Array.isArray(p.elements) ? p.elements.length : 0), 0)
      : 0;

    if (ans.length < 10 && !link && !shot && elemCount < 1) {
      setSubmissionFeedback({
        type: 'error',
        allPassed: false,
        finalStatus: 'Needs Input',
        message: 'Please add elements in SQ Creative Studio, write a rationale (10+ characters), or attach a link/file.'
      });
      return;
    }
    setIsSubmitting(true);
    setSubmissionFeedback(null);
    try {
      const submitUrl = task.isModuleQuestion
        ? `/domain/questions/${task._id}/submit`
        : `/domain/tasks/${task._id}/submit`;
      const res = await api.post(submitUrl, {
        textAnswer: ans,
        figmaUrl: link,
        fileUrl: shot,
        studioDocument
      });
      if (res.data?.success) {
        const evalData = res.data.data?.evaluation;
        if (evalData) setRunResults(evalData);
        setActiveTab('results');
        if (res.data.data?.allPassed) {
          confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
          if (res.data.data?.xp?.totalXp !== undefined) applyXpUpdate(res.data.data.xp);
          setSubmissionFeedback({
            type: 'success',
            ...(evalData || {}),
            allPassed: true,
            message: `${evalData?.feedback || 'Deliverable accepted!'} Earned +${res.data.data?.pointsEarned || task.points || 10} XP.`
          });
          onSuccess();
        } else {
          setSubmissionFeedback({
            type: 'error',
            ...(evalData || {}),
            allPassed: false,
            message: evalData?.feedback || 'Please refine your deliverable to meet the rubric criteria.'
          });
        }
      }
    } catch (err) {
      setSubmissionFeedback({
        type: 'error',
        allPassed: false,
        message: err.response?.data?.message || err.message || 'Failed to evaluate deliverable.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!canSubmit && !isCompleted) {
      setSubmissionFeedback({
        type: 'error',
        message: '⚠️ You must run your code and pass all test cases before submitting.'
      });
      setActiveTab('results');
      return;
    }

    setIsSubmitting(true);
    setSubmissionFeedback(null);
    try {
      const submitUrl = task.isModuleQuestion
        ? `/domain/questions/${task._id}/submit`
        : `/domain/tasks/${task._id}/submit`;
      const res = await api.post(submitUrl, {
        code,
        language: selectedLanguage
      });

      if (res.data.success) {
        if (res.data.data?.evaluation) {
          setRunResults(res.data.data.evaluation);
        }
        setActiveTab('results');

        if (res.data.data?.allPassed) {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
          });

          const awardedAmt = res.data.xpAwarded ?? res.data.data?.xpAwarded ?? 0;
          const isAlready = Boolean(res.data.alreadyCompleted ?? res.data.data?.alreadyCompleted);
          applyXpUpdate({
            totalXp: res.data.totalXp ?? res.data.data?.totalXp,
            xpAwarded: awardedAmt,
            level: res.data.level ?? res.data.data?.level,
            feature: task.isModuleQuestion ? 'MODULE_QUESTIONS' : 'DOMAIN_TASK'
          });
          const xpText = isAlready || awardedAmt <= 0
            ? 'Already completed — solution verified!'
            : `+${awardedAmt} XP awarded.`;

          if (hasNextTask && onNextTask) {
            setSubmissionFeedback({
              type: 'success',
              message: `🎉 Perfect! All test cases passed! ${xpText} Moving to next question in 2 seconds...`,
              hasNext: true
            });

            if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
            autoAdvanceTimerRef.current = setTimeout(() => {
              if (onNextTask) onNextTask();
            }, 1800);
          } else {
            setSubmissionFeedback({
              type: 'success',
              message: `🎉 Perfect! All test cases passed! ${xpText} You have completed all questions in this module! 🎉`,
              hasNext: false
            });
          }

          onSuccess();
        } else {
          setSubmissionFeedback({
            type: 'error',
            message: res.data.message || 'Some test cases failed. Review test outputs below and refine your code.'
          });
        }
      } else {
        setSubmissionFeedback({
          type: 'error',
          message: res.data.message || 'Submission failed. Please try again.'
        });
      }
    } catch (err) {
      setSubmissionFeedback({
        type: 'error',
        message: err.response?.data?.message || err.message || 'Submission failed. Please try again.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = async () => {
    const confirmed = await showConfirm({
      title: 'Reset Code Editor',
      message: 'Reset code to the minimal starter template? Your current editor changes will be cleared.',
      confirmText: 'Reset Code',
      cancelText: 'Keep Code',
      type: 'warning'
    });
    if (confirmed) {
      const resetTpl = MINIMAL_TEMPLATES[selectedLanguage] || '';
      setCode(resetTpl);
      setCodeMap(prev => ({ ...prev, [selectedLanguage]: resetTpl }));
      setRunResults(null);
      setSubmissionFeedback(null);
      setLastExecutedCode(null);
      setLastExecutedLang(null);
      setLastExecutedTaskId(null);
    }
  };

  const difficultyColors = {
    Easy: 'bg-white text-emerald-700 border-emerald-200',
    Medium: 'bg-white text-amber-700 border-amber-200',
    Hard: 'bg-white text-rose-700 border-rose-200'
  };

  const effectiveTestCases = (Array.isArray(task?.testCases) && task.testCases.length > 0)
    ? task.testCases
    : [{
        input: task?.sampleInput || '',
        expectedOutput: task?.sampleOutput || task?.expectedOutput || '',
        isHidden: false
      }];

  const modalJSX = (
    <div
      className="fixed inset-0 w-screen h-[100dvh] z-[99999] bg-black/60 backdrop-blur-[5px] flex items-center justify-center p-2 sm:p-4"
      style={{
        position: 'fixed',
        inset: 0,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100dvh',
        backgroundColor: 'rgba(0, 0, 0, 0.60)',
        backdropFilter: 'blur(5px)',
        WebkitBackdropFilter: 'blur(5px)',
        zIndex: 99999
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting && !isRunning) {
          onClose();
        }
      }}
    >
      <div 
        className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[94vh] flex flex-col overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* ── HEADER BAR ── */}
        <div className="px-5 py-3.5 bg-white border-b border-blue-200 text-slate-900 flex items-center justify-between shrink-0 shadow-2xs">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="bg-blue-50 w-8 h-8 rounded-xl text-blue-800 flex items-center justify-center font-black text-xs shrink-0 shadow-xs border border-[#9333EA]">
              Q{task.order}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-mono font-extrabold tracking-wider text-blue-800 bg-white px-2 py-0.5 rounded border border-blue-200">
                  {moduleTitle}
                </span>
                <span className={`px-2 py-0.2 rounded border text-[10px] font-bold ${difficultyColors[task.difficulty] || difficultyColors.Easy}`}>
                  {task.difficulty || 'Easy'}
                </span>
                <span className="text-amber-800 bg-white px-2.5 py-0.5 rounded-full border border-amber-200 font-mono font-bold text-xs flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {task.points} pts
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black truncate text-slate-900 mt-0.5">
                {task.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {totalTasks > 1 && (
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-blue-200">
                <button
                  type="button"
                  onClick={onPrevTask}
                  disabled={!hasPrevTask}
                  className="p-1 rounded-lg hover:bg-white text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                  title="Previous Question"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono font-bold px-1.5 text-slate-700 select-none">
                  {(currentIndex !== undefined && currentIndex >= 0) ? currentIndex + 1 : (task.order || 1)} / {totalTasks}
                </span>
                <button
                  type="button"
                  onClick={onNextTask}
                  disabled={!hasNextTask}
                  className="p-1 rounded-lg hover:bg-white text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                  title="Next Question"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {isCompleted && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-emerald-700 border border-emerald-300 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Completed</span>
              </span>
            )}
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white rounded-xl text-slate-400 hover:text-slate-700 transition cursor-pointer border border-blue-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── WORKSPACE BODY: 2-COLUMN ON DESKTOP ── */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          
          {/* LEFT COLUMN: Problem Details & Test Case Specs */}
          <div className="lg:w-1/2 flex flex-col border-b lg:border-b-0 lg:border-r border-blue-200 overflow-hidden bg-white">
            
            {/* Tab navigation on mobile/left pane */}
            <div className="flex items-center border-b border-blue-200 bg-white px-4">
              <button
                onClick={() => setActiveTab('problem')}
                className={`py-3 px-3 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${ activeTab === 'problem' ? 'border-purple-600 text-blue-800' : 'border-transparent text-slate-500 hover:text-slate-800' }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Problem Description</span>
              </button>
              {questionCategory !== 'NON_CODING' && (
              <button
                onClick={() => setActiveTab('results')}
                className={`py-3 px-3 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${ activeTab === 'results' ? 'border-purple-600 text-blue-800' : 'border-transparent text-slate-500 hover:text-slate-800' }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Execution Results</span>
                {runResults && (
                  <span className={`w-2 h-2 rounded-full ${runResults.allPassed ? 'bg-white' : 'bg-white'}`} />
                )}
              </button>
              )}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {activeTab === 'problem' ? (
                <>
                  {/* Problem Description */}
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      Problem Statement
                    </h3>
                    <MarkdownRenderer content={task.problemStatement || task.description} />
                  </div>

                  {/* Examples / Sample Input & Output (Coding & Database tasks only) */}
                  {questionCategory !== 'NON_CODING' && (() => {
                    const firstTc = Array.isArray(task.testCases) && task.testCases.length > 0 ? task.testCases[0] : null;
                    const secondTc = Array.isArray(task.testCases) && task.testCases.length > 1 ? task.testCases[1] : null;

                    const sampleInput1 = task.sampleInput || firstTc?.input || 'None';
                    const sampleOutput1 = task.sampleOutput || firstTc?.expectedOutput || task.expectedOutput || 'Output verified via test cases';

                    const sampleInput2 = task.sampleInput2 || secondTc?.input || 'None';
                    const sampleOutput2 = task.sampleOutput2 || secondTc?.expectedOutput || task.expectedOutput || 'Output verified via test cases';

                    const explanation1 = task.explanation || firstTc?.explanation || 'Sample execution test case 1.';
                    const explanation2 = secondTc?.explanation || 'Secondary execution branch verification.';

                    return (
                      <div className="space-y-3 pt-2">
                        {/* Example 1 */}
                        <div className="p-3.5 bg-white border border-blue-200/80 rounded-xl space-y-2">
                          <span className="text-[11px] font-bold text-purple-900 uppercase tracking-wider block">
                            Example 1
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold text-slate-500 uppercase">Input:</span>
                              <pre className="bg-white p-2.5 text-slate-900 rounded-lg overflow-x-auto whitespace-pre-wrap border border-blue-200">
                                {sampleInput1}
                              </pre>
                            </div>
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold text-slate-500 uppercase">Output:</span>
                              <pre className="bg-white p-2.5 text-emerald-700 rounded-lg overflow-x-auto whitespace-pre-wrap border border-emerald-200">
                                {sampleOutput1}
                              </pre>
                            </div>
                          </div>
                          {explanation1 && (
                            <p className="text-[11px] text-slate-600 font-sans pt-1">
                              <strong>Explanation: </strong>{explanation1}
                            </p>
                          )}
                        </div>

                        {/* Example 2 */}
                        <div className="p-3.5 bg-white border border-blue-200/80 rounded-xl space-y-2">
                          <span className="text-[11px] font-bold text-purple-900 uppercase tracking-wider block">
                            Example 2
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold text-slate-500 uppercase">Input:</span>
                              <pre className="bg-white p-2.5 text-slate-900 rounded-lg overflow-x-auto whitespace-pre-wrap border border-blue-200">
                                {sampleInput2}
                              </pre>
                            </div>
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold text-slate-500 uppercase">Output:</span>
                              <pre className="bg-white p-2.5 text-emerald-700 rounded-lg overflow-x-auto whitespace-pre-wrap border border-emerald-200">
                                {sampleOutput2}
                              </pre>
                            </div>
                          </div>
                          {explanation2 && (
                            <p className="text-[11px] text-slate-600 font-sans pt-1">
                              <strong>Explanation: </strong>{explanation2}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })()}


                  {/* Test Cases Count Info (Coding & Database tasks only) */}
                  {questionCategory !== 'NON_CODING' && (
                  <div className="p-3 bg-white border border-blue-200 rounded-xl flex items-center justify-between text-xs text-purple-900 font-medium">
                    <span>Configured Test Cases: <strong>{task.testCases?.length || 2} Cases</strong></span>
                    <span className="font-mono">Time Limit: {task.timeLimit || 2000}ms</span>
                  </div>
                  )}
                </>
              ) : (
                /* RESULTS TAB */
                <div className="space-y-4">
                  {submissionFeedback && (
                    <div className={`p-4 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${ submissionFeedback.type === 'success' ? 'bg-white border-emerald-300 text-emerald-800' : 'bg-white border-rose-200 text-rose-800' }`}>
                      <div className="flex items-center gap-2">
                        {submissionFeedback.type === 'success' ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                        )}
                        <span className="leading-relaxed">{submissionFeedback.message}</span>
                      </div>

                      {submissionFeedback.type === 'success' && hasNextTask && onNextTask && (
                        <button
                          type="button"
                          onClick={() => {
                            if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
                            onNextTask();
                          }}
                          className="bg-white px-3.5 py-1.5 text-emerald-700 rounded-lg text-xs font-black shrink-0 flex items-center gap-1.5 shadow-sm transition cursor-pointer border border-emerald-600"
                        >
                          <span>Next Question</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {!runResults ? (
                    <div className="py-12 text-center text-slate-400 text-xs font-semibold space-y-2">
                      <Terminal className="w-8 h-8 text-slate-300 mx-auto" />
                      <p>Click "Run Code" to evaluate your solution against test cases.</p>
                      <p className="text-[11px] text-amber-600 font-medium">Note: You must run your code and pass all tests before submitting.</p>
                    </div>
                  ) : runResults.compilationError ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-rose-600 font-black text-xs uppercase tracking-wider">
                        <XCircle className="w-4 h-4" />
                        <span>Compilation / Runtime Error</span>
                      </div>
                      <pre className="bg-white p-4 text-rose-700 rounded-xl text-xs font-mono overflow-x-auto whitespace-pre-wrap border border-rose-200">
                        {normalizeErrorText(runResults.compilationError)}
                      </pre>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${ runResults.allPassed ? 'bg-white text-emerald-700 border-emerald-200' : 'bg-white text-rose-700 border-rose-200' }`}>
                            {runResults.allPassed ? '✓ All Tests Passed' : '✗ Tests Failed'}
                          </span>
                          <span className="text-xs text-slate-500 font-mono">
                            Passed: {runResults.passedTests} / {runResults.totalTests}
                          </span>
                        </div>
                        {runResults.executionTimeMs !== undefined && (
                          <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {runResults.executionTimeMs}ms
                          </span>
                        )}
                      </div>

                      {/* Test Case Selection Pills */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(runResults.testResults || []).map((tr, idx) => (
                          <button
                            key={idx}
                            onClick={() => setSelectedTestCaseIdx(idx)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition flex items-center gap-1.5 cursor-pointer ${ selectedTestCaseIdx === idx ? 'bg-white text-blue-800 shadow-xs border border-[#9333EA]' : tr.passed ? 'bg-white text-emerald-700 border border-emerald-200 hover:bg-white' : 'bg-white text-rose-700 border border-rose-200 hover:bg-white' }`}
                          >
                            <span>Case {idx + 1}</span>
                            {tr.passed ? <CheckCircle2 className="w-3 h-3 text-emerald-500" /> : <XCircle className="w-3 h-3 text-rose-500" />}
                          </button>
                        ))}
                      </div>

                      {/* Selected Test Case Details */}
                      {runResults.testResults && runResults.testResults[selectedTestCaseIdx] && (
                        <div className="bg-white border border-blue-200 rounded-xl p-4 space-y-3 shadow-2xs">
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Input:</span>
                            <pre className="p-2.5 bg-white text-slate-800 rounded-lg text-xs font-mono whitespace-pre-wrap border border-blue-200">
                              {runResults.testResults[selectedTestCaseIdx].input || '(No input)'}
                            </pre>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Expected Output:</span>
                            <pre className="p-2.5 bg-white text-emerald-800 rounded-lg text-xs font-mono whitespace-pre-wrap border border-emerald-200">
                              {runResults.testResults[selectedTestCaseIdx].expected}
                            </pre>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Your Output:</span>
                            <pre className={`p-2.5 rounded-lg text-xs font-mono whitespace-pre-wrap border ${ runResults.testResults[selectedTestCaseIdx].passed ? 'bg-white text-emerald-900 border-emerald-200' : 'bg-white text-rose-900 border-rose-200' }`}>
                              {runResults.testResults[selectedTestCaseIdx].actual || '(Empty output)'}
                            </pre>
                          </div>

                          {runResults.testResults[selectedTestCaseIdx].error && (
                            <div className="space-y-1 pt-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500">Error Details:</span>
                              <pre className="p-2.5 bg-white text-rose-800 rounded-lg text-xs font-mono whitespace-pre-wrap border border-rose-200">
                                {runResults.testResults[selectedTestCaseIdx].error}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Adaptive Workspace (NON_CODING / DATABASE_QUERY / CODING) */}
          <div className="lg:w-1/2 flex flex-col h-full bg-white overflow-hidden">
            {questionCategory === 'NON_CODING' ? (
              <div className="flex flex-col h-full p-5 sm:p-6 justify-between gap-4 overflow-y-auto bg-white">
                <ExpectedOutputPreview task={task} />

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-[11px] text-slate-500">
                    Opens full-screen <strong className="text-slate-800">SQ Creative Studio</strong> with autosave & rubric evaluation.
                  </div>
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => {
                      onClose();
                      navigate(`/student/workspace/${task._id}`);
                    }}
                    className="bg-[linear-gradient(110deg,#EC4899,#9333EA)] text-white px-7 py-3 rounded-2xl text-xs sm:text-sm font-black shadow-lg shadow-purple-500/25 hover:opacity-95 disabled:opacity-50 cursor-pointer shrink-0 flex items-center gap-2"
                  >
                    <Play className="w-4 h-4" />
                    <span>{task.creativeDraft ? 'RESUME ASSIGNMENT' : 'START ASSIGNMENT'}</span>
                  </button>
                </div>
              </div>
            ) : questionCategory === 'DATABASE_QUERY' ? (
              <div className="flex flex-col h-full p-5 sm:p-6 space-y-4 overflow-y-auto">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-sm font-black text-slate-900">MongoDB Query Playground</h4>
                    <p className="text-[11px] text-slate-500">
                      Isolated MQL Sandbox · Collection: <code className="font-mono text-emerald-700 font-bold">{task.practiceDatabase?.collectionName || 'collection'}</code>
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                    MONGODB MQL
                  </span>
                </div>

                {Array.isArray(task.practiceDatabase?.initialDocuments) && task.practiceDatabase.initialDocuments.length > 0 && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Sample Documents ({task.practiceDatabase.collectionName})
                    </span>
                    <pre className="text-[11px] font-mono text-slate-700 max-h-32 overflow-y-auto whitespace-pre-wrap">
                      {JSON.stringify(task.practiceDatabase.initialDocuments, null, 2)}
                    </pre>
                  </div>
                )}

                <textarea
                  value={code}
                  onChange={(e) => handleCodeChange(e.target.value)}
                  disabled={isLocked}
                  spellCheck={false}
                  placeholder={`db.${task.practiceDatabase?.collectionName || 'items'}.find({})`}
                  className="flex-1 min-h-[180px] w-full p-4 rounded-2xl border border-slate-200 bg-slate-950 text-emerald-300 font-mono text-xs leading-relaxed focus:border-emerald-500 outline-none resize-none"
                />

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={isLocked || isRunning}
                    onClick={handleRun}
                    className="px-4 py-2 rounded-xl border border-emerald-600 text-emerald-700 bg-white hover:bg-emerald-50 font-bold text-xs cursor-pointer disabled:opacity-50"
                  >
                    {isRunning ? 'Executing...' : 'Run Query'}
                  </button>
                  <button
                    type="button"
                    disabled={isLocked || isSubmitting || !canSubmit}
                    onClick={handleSubmit}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Query'}
                  </button>
                </div>
              </div>
            ) : (
              <InterviewCodeEditor
                code={code}
                onChange={handleCodeChange}
                onReset={handleReset}
                onRun={handleRun}
                onSubmit={handleSubmit}
                language={selectedLanguage}
                onLanguageChange={handleLanguageChange}
                isRunning={isRunning || isCustomRunning}
                isSubmitting={isSubmitting}
                canSubmit={canSubmit}
                customInput={customInput}
                onCustomInputChange={setCustomInput}
                onRunCustom={handleRunCustom}
                runResult={
                  runResults
                    ? {
                        ...runResults,
                        allPassed: hasRunCurrentCode
                      }
                    : null
                }
                testCases={effectiveTestCases}
                readOnly={isLocked}
                availableLanguages={availableLanguages}
                onNext={onNextTask}
                hasNext={hasNextTask}
              />
            )}
          </div>
        </div>

      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalJSX, document.body)
    : modalJSX;
}
