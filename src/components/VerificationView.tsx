import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  RefreshCw,
  ShieldCheck,
  ShieldQuestion,
  XCircle,
} from 'lucide-react';
import { ItemReport, MatchRecord } from '../types';
import { ConfidenceRing } from './ConfidenceRing';
import { ErrorRetryBanner, SkeletonLoader } from './SkeletonLoader';
import { ItemMediaFrame, ReportTypeBadge, StatusBadge } from './StatusBadge';

interface VerificationViewProps {
  match: MatchRecord;
  lostItem: ItemReport;
  foundItem: ItemReport;
  onBack: () => void;
  onGenerateQuestions: (match: MatchRecord) => Promise<void>;
  onEvaluateAnswers: (
    match: MatchRecord,
    answers: Record<string, string>
  ) => Promise<void>;
  onProceedToHandover: (itemId: string) => void;
}

export function VerificationView({
  match,
  lostItem,
  foundItem,
  onBack,
  onGenerateQuestions,
  onEvaluateAnswers,
  onProceedToHandover,
}: VerificationViewProps) {
  const [answers, setAnswers] = useState<Record<string, string>>(
    () => match.verification?.answers ?? {}
  );
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setAnswers(match.verification?.answers ?? {});
    setActiveQuestionIdx(0);
  }, [match.id, match.verification?.createdAt]);

  const questions = match.verification?.questions ?? [];
  const totalQuestions = questions.length;
  const answeredCount = questions.filter((q) => (answers[q.id] ?? '').trim().length > 0).length;
  const evaluation = match.verification?.evaluation;
  const isVerified = evaluation?.verdict === 'verified' || lostItem.status === 'Recovered';

  function goToQuestion(nextIdx: number) {
    setDirection(nextIdx >= activeQuestionIdx ? 1 : -1);
    setActiveQuestionIdx(nextIdx);
  }

  async function handleGenerate() {
    setGenerating(true);
    setErrorMsg(null);
    try {
      await onGenerateQuestions(match);
      setAnswers({});
      setActiveQuestionIdx(0);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to generate verification questions.'
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (answeredCount === 0) {
      setErrorMsg('Please answer at least one verification question before submitting.');
      return;
    }
    setEvaluating(true);
    setErrorMsg(null);
    try {
      await onEvaluateAnswers(match, answers);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Verification evaluation could not be completed.'
      );
    } finally {
      setEvaluating(false);
    }
  }

  const currentQuestion = questions[activeQuestionIdx];
  const currentAnswerLen = currentQuestion
    ? (answers[currentQuestion.id] ?? '').trim().length
    : 0;
  const answerSpecificity =
    currentAnswerLen === 0
      ? { label: 'Not answered yet', color: 'text-[#A89CBD]' }
      : currentAnswerLen < 16
      ? { label: 'Brief — add distinguishing specifics if known', color: 'text-amber-300' }
      : { label: 'Good specificity', color: 'text-emerald-300' };

  const progressPercent =
    totalQuestions > 0 ? Math.round(((activeQuestionIdx + 1) / totalQuestions) * 100) : 0;

  return (
    <div className="space-y-7 max-w-4xl mx-auto">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#B8ADC7] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2.5">
          <span className="font-mono tabular-nums text-xs text-[#A89CBD]">{match.id}</span>
          <StatusBadge status={lostItem.status} size="xs" />
        </div>
      </div>

      {/* Page Title */}
      <div className="space-y-1.5">
        <p className="section-kicker">Agentic Ownership Verification</p>
        <h1 className="font-display-italic text-3xl sm:text-4xl text-[#F7F4FB]">
          Verify True <span className="gradient-text">Ownership</span>
        </h1>
        <p className="text-sm text-[#B8ADC7]">
          Gemini crafts owner-only prompts from sealed custody records. Correct answers are never disclosed to claimants.
        </p>
      </div>

      {/* Matched Pair Compact Summary */}
      <section className="detective-card p-5 flex flex-col md:flex-row items-center justify-between gap-5">
        <div className="flex items-center gap-3.5 min-w-0 w-full md:w-auto flex-1">
          <div className="w-14 h-14 rounded-xl overflow-hidden border border-white/[0.08] shrink-0">
            <ItemMediaFrame
              photoUrl={foundItem.photoUrl || lostItem.photoUrl}
              title={lostItem.title}
              category={lostItem.category}
              type="found"
              aspectClass="w-full h-full"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <ReportTypeBadge type="lost" />
              <span className="font-mono text-[11px] text-[#A89CBD]">{lostItem.id}</span>
              <span className="text-[#A89CBD]">↔</span>
              <ReportTypeBadge type="found" />
              <span className="font-mono text-[11px] text-[#A89CBD]">{foundItem.id}</span>
            </div>
            <h2 className="text-base font-bold text-[#F7F4FB] truncate">{lostItem.title}</h2>
            <p className="text-xs text-[#9C90AD] truncate">{foundItem.location}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-[#0F0A17] border border-white/[0.07] text-[11px] text-[#B8ADC7]">
            <Lock className="w-3.5 h-3.5 text-[#FFC107]" aria-hidden="true" />
            <span>Custody notes sealed</span>
          </div>
          <ConfidenceRing score={match.overallConfidence} size={74} strokeWidth={6} />
        </div>
      </section>

      {errorMsg && (
        <ErrorRetryBanner
          message={errorMsg}
          onRetry={totalQuestions === 0 ? handleGenerate : () => handleSubmit()}
        />
      )}

      {/* Animated Result Banner (Verified / Needs More Info / Rejected) */}
      <AnimatePresence>
        {evaluation && (
          <motion.section
            initial={{ opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className={`rounded-2xl border p-5 sm:p-6 space-y-3 ${
              evaluation.verdict === 'verified'
                ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-100 shadow-[0_0_32px_-12px_rgba(52,211,153,0.45)]'
                : evaluation.verdict === 'needs_more_info'
                ? 'bg-amber-500/12 border-amber-400/35 text-amber-100'
                : 'bg-rose-500/12 border-rose-400/35 text-rose-100'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {evaluation.verdict === 'verified' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                ) : evaluation.verdict === 'needs_more_info' ? (
                  <ShieldQuestion className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
                )}
                <h3 className="text-base font-bold">
                  {evaluation.verdict === 'verified'
                    ? 'Ownership Verified — Claim Approved'
                    : evaluation.verdict === 'needs_more_info'
                    ? 'Needs More Information'
                    : 'Ownership Claim Rejected'}
                </h3>
              </div>
              <span className="font-mono tabular-nums text-xs font-semibold px-3 py-1 rounded-full bg-black/25">
                {evaluation.confidenceScore}% certainty
              </span>
            </div>

            <p className="text-sm opacity-90 leading-relaxed">{evaluation.reasoning}</p>

            {evaluation.followUpQuestion && evaluation.verdict === 'needs_more_info' && (
              <div className="p-3.5 rounded-xl bg-black/25 border border-amber-400/25 text-xs">
                <span className="font-bold uppercase tracking-wider text-amber-300 block mb-1">
                  Follow-Up Prompt
                </span>
                <p className="text-amber-100 leading-relaxed">{evaluation.followUpQuestion}</p>
              </div>
            )}

            {evaluation.verdict === 'verified' && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onProceedToHandover(lostItem.id)}
                  className="gradient-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs"
                >
                  <span>Proceed to Safe Handover &amp; Case Timeline</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Question Generation or Interactive Question Cards */}
      {generating ? (
        <SkeletonLoader
          statusMessage="Generating 4 owner-only verification questions from sealed custody record..."
          lines={4}
        />
      ) : totalQuestions === 0 ? (
        <div className="detective-card p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FF5E7E]/12 border border-[#FF5E7E]/25 text-[#FF8CA3] flex items-center justify-center mx-auto">
            <ShieldQuestion className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-[#F7F4FB]">
              Ready to Start Ownership Challenge
            </h2>
            <p className="text-xs sm:text-sm text-[#9C90AD] leading-relaxed">
              Gemini will analyze both reports and the sealed custody notes to generate 3–5 specific questions only the true owner can answer.
            </p>
          </div>
          <button
            type="button"
            onClick={handleGenerate}
            className="gradient-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Generate Verification Questions</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Progress Indicator (e.g., 1 of 4) */}
          <div className="detective-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="section-kicker">
                Question {activeQuestionIdx + 1} of {totalQuestions}
              </span>
              <span className="font-mono tabular-nums text-xs text-[#B8ADC7]">
                {answeredCount} of {totalQuestions} answered
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-white/[0.07] overflow-hidden">
              <motion.div
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full"
                style={{ background: 'var(--accent-gradient)' }}
              />
            </div>

            {/* Question Stepper Pills */}
            <div className="flex flex-wrap gap-2 pt-1">
              {questions.map((q, idx) => {
                const filled = (answers[q.id] ?? '').trim().length > 0;
                const active = idx === activeQuestionIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    aria-current={active ? 'step' : undefined}
                    onClick={() => goToQuestion(idx)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono tabular-nums font-semibold border transition-all ${
                      active
                        ? 'bg-[#FF5E7E]/18 border-[#FF5E7E]/50 text-[#F7F4FB] shadow-[0_0_16px_-6px_rgba(255,94,126,0.5)]'
                        : filled
                        ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-300'
                        : 'bg-[#0F0A17] border-white/[0.08] text-[#A89CBD] hover:text-white'
                    }`}
                  >
                    Q{idx + 1} {filled ? '✓' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animated Active Question Card */}
          <div className="overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              {currentQuestion && (
                <motion.div
                  key={currentQuestion.id}
                  initial={{ opacity: 0, x: direction * 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction * -20 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="detective-card p-6 sm:p-7 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="section-kicker text-[#FFC107]">
                      Focus Area · {currentQuestion.focusArea}
                    </span>
                    <span className="font-mono tabular-nums text-xs text-[#A89CBD]">
                      {activeQuestionIdx + 1} / {totalQuestions}
                    </span>
                  </div>

                  <label
                    htmlFor={`q-input-${currentQuestion.id}`}
                    className="block text-base sm:text-lg font-bold text-[#F7F4FB] leading-snug"
                  >
                    {currentQuestion.prompt}
                  </label>

                  <div className="space-y-1.5">
                    <textarea
                      id={`q-input-${currentQuestion.id}`}
                      rows={4}
                      disabled={isVerified || evaluating}
                      value={answers[currentQuestion.id] ?? ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: e.target.value,
                        }))
                      }
                      placeholder="Type your specific, detailed answer here..."
                      className="w-full px-4 py-3 rounded-xl bg-[#0F0A17] border border-white/[0.12] text-sm text-[#F7F4FB] placeholder:text-[#9E91B5] focus:border-[#FF5E7E]/60 disabled:opacity-60 resize-none"
                    />
                    <div className="flex items-center justify-between text-[11px]" aria-live="polite">
                      <span className={answerSpecificity.color}>{answerSpecificity.label}</span>
                      <span className="font-mono tabular-nums text-[#A89CBD]">
                        {currentAnswerLen} chars
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      disabled={activeQuestionIdx === 0}
                      onClick={() => goToQuestion(Math.max(0, activeQuestionIdx - 1))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-[#D6CCE4] disabled:opacity-35 transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Previous</span>
                    </button>

                    {activeQuestionIdx < totalQuestions - 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          goToQuestion(Math.min(totalQuestions - 1, activeQuestionIdx + 1))
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.09] hover:bg-white/[0.14] border border-white/[0.14] text-xs font-semibold text-[#F7F4FB] transition-colors"
                      >
                        <span>Next Question</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="text-xs text-[#9C90AD]">
                        Final question reached — submit below for AI review
                      </span>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {evaluating && (
            <SkeletonLoader
              statusMessage="Evaluating claimant answers against sealed custody record..."
              lines={3}
            />
          )}

          {/* Submit Footer */}
          {!isVerified && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={evaluating || generating}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9C90AD] hover:text-white transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Regenerate Questions</span>
              </button>

              <button
                type="submit"
                disabled={evaluating || answeredCount === 0}
                className="gradient-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>
                  {evaluating
                    ? 'Evaluating Responses...'
                    : `Submit ${answeredCount}/${totalQuestions} Answers for AI Review`}
                </span>
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
