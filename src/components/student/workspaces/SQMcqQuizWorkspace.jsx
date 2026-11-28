import React, { useState } from 'react';
import {
  ArrowLeft, CheckCircle2, XCircle, Send, Sparkles, HelpCircle, Award
} from 'lucide-react';

export default function SQMcqQuizWorkspace({
  task,
  isLocked = false,
  isSubmitting = false,
  submissionFeedback = null,
  onSubmitEvaluation,
  onBack
}) {
  const previousOption = task?.submission?.textAnswer || '';
  const [selectedOption, setSelectedOption] = useState(
    ['A', 'B', 'C', 'D'].includes(previousOption) ? previousOption : ''
  );
  const [errorMsg, setErrorMsg] = useState('');

  const options = Array.isArray(task?.options) && task.options.length === 4
    ? task.options
    : [
        { key: 'A', text: task?.sampleInput || 'Option A' },
        { key: 'B', text: task?.sampleOutput || 'Option B' },
        { key: 'C', text: task?.expectedOutput || 'Option C' },
        { key: 'D', text: 'None of the above' }
      ];

  const handleSubmit = async () => {
    if (!selectedOption) {
      setErrorMsg('Please select one option (A, B, C, or D) before submitting.');
      return;
    }
    setErrorMsg('');
    await onSubmitEvaluation?.({
      selectedOption,
      textAnswer: selectedOption
    });
  };

  const isEvaluated = Boolean(submissionFeedback);
  const isCorrect = Boolean(submissionFeedback?.isCorrect || submissionFeedback?.allPassed);
  const correctKey = isCorrect ? (submissionFeedback?.correctOption || selectedOption) : '';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#F8FAFC] text-[#1E293B] overflow-y-auto">
      {/* Top White Bar */}
      <header className="h-14 shrink-0 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-pink-500 to-violet-600 flex items-center justify-center">
              <HelpCircle className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E293B]">STACK QUEUE Concept Assessment (MCQ)</div>
              <div className="text-[10px] text-[#64748B] capitalize">
                {task?.domain || 'Course'} • {task?.difficulty || 'Easy'} • +{task?.points || 10} pts
              </div>
            </div>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-[11px] font-bold text-violet-700">
          Multiple Choice
        </span>
      </header>

      {/* Main Question Card */}
      <main className="flex-1 flex items-start justify-center p-4 sm:p-8">
        <div className="w-full max-w-3xl bg-white border border-[#E2E8F0] rounded-3xl shadow-sm p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              {task?.topic && (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  Topic: {task.topic}
                </span>
              )}
              <span className={`px-2.5 py-0.5 rounded-full border ${
                task?.difficulty === 'Hard'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : task?.difficulty === 'Medium'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}>
                {task?.difficulty || 'Easy'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                <Award className="w-3 h-3" /> +{task?.points || 10} pts
              </span>
            </div>

            <h1 className="text-lg sm:text-xl font-black text-[#1E293B] leading-snug pt-1">
              {task?.title}
            </h1>
            {task?.description && task.description !== task.title && (
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                {task.description}
              </p>
            )}
          </div>

          {/* 4 Clickable Options (A, B, C, D) */}
          <div className="space-y-3">
            {options.map((opt) => {
              const isSelected = selectedOption === opt.key;
              const isCorrectOption = isEvaluated && correctKey === opt.key;
              const isWrongSelected = isEvaluated && isSelected && !isCorrect;

              let cardCls = 'bg-white border-[#E2E8F0] hover:border-violet-400 hover:bg-violet-50/30';
              if (isCorrectOption) {
                cardCls = 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200';
              } else if (isWrongSelected) {
                cardCls = 'bg-rose-50 border-rose-500 ring-2 ring-rose-200';
              } else if (isSelected) {
                cardCls = 'bg-violet-50/70 border-violet-600 ring-2 ring-violet-200';
              }

              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={isLocked || isEvaluated || isSubmitting}
                  onClick={() => {
                    setSelectedOption(opt.key);
                    setErrorMsg('');
                  }}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition flex items-center gap-3.5 cursor-pointer disabled:cursor-default ${cardCls}`}
                >
                  <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                    isCorrectOption
                      ? 'bg-emerald-600 text-white'
                      : isWrongSelected
                      ? 'bg-rose-600 text-white'
                      : isSelected
                      ? 'bg-gradient-to-br from-pink-500 to-violet-600 text-white'
                      : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B]'
                  }`}>
                    {opt.key}
                  </span>
                  <span className="text-sm font-semibold text-[#1E293B] flex-1">{opt.text}</span>
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Submit Action */}
          <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
            <span className="text-xs text-[#64748B]">
              {selectedOption ? `Selected Option: ${selectedOption}` : 'Select one option to submit'}
            </span>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || isLocked || isEvaluated || !selectedOption}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 hover:opacity-95 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Validating...' : (isLocked || isEvaluated) ? 'Submitted' : 'Submit Answer'}</span>
            </button>
          </div>

          {/* Feedback & Explanation */}
          {isEvaluated && (
            <div className={`p-4 rounded-2xl border space-y-2 ${
              isCorrect ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-black text-sm">
                  {isCorrect ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <XCircle className="w-5 h-5 text-rose-600" />}
                  <span>{isCorrect ? 'Correct Answer!' : 'Incorrect Answer'}</span>
                </div>
                <span className="text-xs font-mono font-bold">
                  Score: {submissionFeedback.marksObtained ?? (isCorrect ? 100 : 0)}/{submissionFeedback.maxMarks ?? 100} ({submissionFeedback.percentage ?? (isCorrect ? 100 : 0)}%)
                </span>
              </div>
              {isCorrect && submissionFeedback.explanation && (
                <div className="text-xs leading-relaxed pt-1 border-t border-black/10">
                  <strong>Explanation:</strong> {submissionFeedback.explanation}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
