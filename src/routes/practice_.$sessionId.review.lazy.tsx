import * as React from 'react';
import { createLazyFileRoute, useNavigate } from "@tanstack/react-router";
import { usePracticeSession, useRequestMcqExplanation } from "../features/practice-session/hooks/usePractice";
import { useDocumentTitle } from "../shared/hooks/useDocumentTitle";
import { AppLayout } from "../shared/components/layout/AppLayout";
import { Skeleton } from "../shared/components/Skeleton";
import { ErrorState } from "../shared/components/ErrorState";
import { EmptyState } from "../shared/components/EmptyState";
import { Badge } from "../shared/components/Badge";
import { Button } from "../shared/components/Button";
import { Card } from "../shared/components/Card";
import { SegmentedControl } from "../shared/components/SegmentedControl";
import { useTopbar } from "../shared/hooks/useTopbar";
import { FormattedMathText } from "../shared/components/FormattedMathText";
import { DiagramViewer } from "../shared/components/DiagramViewer";
import {
  Trophy,
  ArrowRight,
  Sparkles,
  Loader2,
  ClockAlert,
  Timer,
  Target,
  TrendingUp,
  ShieldCheck,
  HelpCircle,
  AlertCircle,
  Award,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  Bot,
  Brain,
  RotateCcw,
  Home,
  History,
} from "lucide-react";
import type { Question } from "../types/question.types";
import { SocraticTutorDrawer } from "../features/practice-session/components/SocraticTutorDrawer";
import { CognitiveAutopsyModal } from "../features/practice-session/components/CognitiveAutopsyModal";
import { CohortCompetencyRadar } from "../features/analytics/components/CohortCompetencyRadar";
import { ExplainBetterWidget } from "../features/practice-session/components/ExplainBetterWidget";
import { TutorExplanationPanel } from "../features/practice-session/components/TutorExplanationPanel";
import { practiceApi } from "../features/practice-session/api/practice.api";
import { Compass } from "lucide-react";

export const Route = createLazyFileRoute("/practice_/$sessionId/review")({
  component: SessionReviewRoute,
});

function SessionReviewRoute() {
  useDocumentTitle("Session Review - EduAdapt");
  const { sessionId } = Route.useParams();
  const navigate = useNavigate();

  useTopbar({
    title: "Session Review",
    breadcrumbs: [
      { label: "Dashboard", to: "/dashboard" },
      { label: "History", to: "/practice/history" },
      { label: "Review" },
    ],
  });

  const [selectedPage, setSelectedPage] = React.useState<number | null>(null);
  const [filterMode, setFilterMode] = React.useState<'incorrect' | 'all'>('incorrect');
  const [isBreakdownOpen, setIsBreakdownOpen] = React.useState(false);
  const [isHelpOpen, setIsHelpOpen] = React.useState(false);
  const questionCardRef = React.useRef<HTMLDivElement>(null);
  const { data: responseData, isLoading, error, isFetching, refetch } = usePracticeSession(sessionId);
  const { mutate: requestExplanation } = useRequestMcqExplanation(sessionId);
  const [pendingExplanations, setPendingExplanations] = React.useState<Set<string>>(new Set());
  const [summaryData, setSummaryData] = React.useState<any>(null);

  React.useEffect(() => {
    let mounted = true;
    practiceApi.getSessionSummary(sessionId)
      .then((res: any) => {
        if (mounted && res?.data) {
          setSummaryData(res.data);
        }
      })
      .catch((err) => {
        console.warn('Could not fetch enhanced session summary:', err);
      });
    return () => { mounted = false; };
  }, [sessionId]);

  const rawQuestions = responseData?.session?.questionsServed;
  const questions: any[] = React.useMemo(() => rawQuestions ?? [], [rawQuestions]);

  const takeaway = React.useMemo(() => {
    if (!questions || questions.length === 0) return null;
    const missesByTopic: Record<string, number> = {};
    for (const ans of questions) {
      const isMiss = ans.correct === false || (!ans.correct && typeof ans.score === 'number' && ans.score < 0.7);
      if (isMiss) {
        const q = ans.questionId;
        const topicName =
          (typeof q?.topicId === 'object' && q?.topicId?.name)
            ? q.topicId.name
            : (typeof ans.topicId === 'object' && ans.topicId?.name)
              ? ans.topicId.name
              : typeof (q as any)?.topicName === 'string'
                ? (q as any).topicName
                : null;
        if (topicName && typeof topicName === 'string' && topicName.trim()) {
          const trimmed = topicName.trim();
          missesByTopic[trimmed] = (missesByTopic[trimmed] || 0) + 1;
        }
      }
    }
    let maxMisses = 0;
    let topTopic: string | null = null;
    for (const [topic, count] of Object.entries(missesByTopic)) {
      if (count > maxMisses) {
        maxMisses = count;
        topTopic = topic;
      }
    }
    if (topTopic && maxMisses > 0) {
      return `Most of your misses were in ${topTopic}`;
    }
    return null;
  }, [questions]);

  const incorrectIndices = React.useMemo(() => {
    return questions
      .map((ans, idx) => ({ ans, idx }))
      .filter(({ ans }) => {
        const isMiss = ans.correct === false || (!ans.correct && typeof ans.score === 'number' && ans.score < 0.7) || (!ans.selectedAnswer && !ans.writtenAnswer);
        return isMiss;
      })
      .map(({ idx }) => idx);
  }, [questions]);

  const filteredIndices = React.useMemo(() => {
    if (filterMode === 'incorrect') {
      return incorrectIndices;
    }
    return questions.map((_, idx) => idx);
  }, [filterMode, incorrectIndices, questions]);

  const currentPage = selectedPage !== null
    ? selectedPage
    : (filterMode === 'incorrect' && incorrectIndices.length > 0 ? incorrectIndices[0] : 0);

  // Interactive Socratic Tutor State
  const [tutorContext, setTutorContext] = React.useState<any | null>(null);
  const [isTutorOpen, setIsTutorOpen] = React.useState(false);

  const openTutorForQuestion = (q: any, ans: any) => {
    let studentAnswer = ans.writtenAnswer;
    if (!studentAnswer && ans.selectedAnswer && Array.isArray(q.options)) {
      const opt = q.options.find((o: any) => o.id === ans.selectedAnswer);
      studentAnswer = opt ? `${opt.id}: ${opt.text}` : ans.selectedAnswer;
    }
    if (!studentAnswer && Array.isArray(ans.subPartAnswers) && ans.subPartAnswers.length > 0) {
      studentAnswer = ans.subPartAnswers
        .map((sp: any) => `${sp.label || 'Part'}: ${sp.writtenAnswer || 'No response'}`)
        .join('\n');
    }

    setTutorContext({
      questionText: q.questionText ? q.questionText.replace(/\s*\[Variant\s+\d+\]\s*$/i, '').trim() : '',
      type: q.type,
      studentAnswer,
      correctAnswer: q.correctAnswer,
      modelAnswer: q.modelAnswer,
      marksAwarded: ans.score !== null && ans.score !== undefined ? Math.round(ans.score * (q.maxMarks || 1) * 10) / 10 : undefined,
      maxMarks: q.maxMarks || 1,
      feedback: ans.feedback,
    });
    setIsTutorOpen(true);
  };

  // Option C: AI Cognitive Autopsy State
  const [autopsyContext, setAutopsyContext] = React.useState<any | null>(null);
  const [isAutopsyOpen, setIsAutopsyOpen] = React.useState(false);

  const openAutopsyForQuestion = (q: any, ans: any, subPart?: any) => {
    let studentAnswer = ans.writtenAnswer;
    if (!studentAnswer && ans.selectedAnswer && Array.isArray(q.options)) {
      const opt = q.options.find((o: any) => o.id === ans.selectedAnswer);
      studentAnswer = opt ? `${opt.id}: ${opt.text}` : ans.selectedAnswer;
    }
    if (subPart) {
      studentAnswer = subPart.writtenAnswer || 'No response';
    }

    setAutopsyContext({
      questionText: subPart?.prompt || (q.questionText ? q.questionText.replace(/\s*\[Variant\s+\d+\]\s*$/i, '').trim() : ''),
      options: q.options,
      correctAnswer: q.correctAnswer,
      studentAnswer: studentAnswer || 'Unanswered',
      modelAnswer: subPart?.modelAnswer || q.modelAnswer,
      subPartLabel: subPart?.label,
      explanation: ans.aiExplanation || subPart?.feedback || ans.theoryFeedback,
    });
    setIsAutopsyOpen(true);
  };

  const handleRequestExplanation = (answerId: string) => {
    setPendingExplanations(prev => new Set(prev).add(answerId));
    requestExplanation(answerId, {
      onError: () => {
        setPendingExplanations(prev => {
          const next = new Set(prev);
          next.delete(answerId);
          return next;
        });
      }
    });
  };

  const goToPage = (idx: number) => {
    setSelectedPage(idx);
    setIsHelpOpen(false);
    questionCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="w-full py-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </AppLayout>
    );
  }

  if (error || !responseData) {
    return (
      <AppLayout>
        <div className="w-full py-16 text-center">
          <Card className="max-w-md mx-auto p-8 space-y-4">
            <ErrorState
              message="We could not load your session review. Please verify your connection."
              onRetry={() => window.location.reload()}
            />
            <Button variant="outline" onClick={() => navigate({ to: '/dashboard' })}>
              Return to Dashboard
            </Button>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const sessionData = responseData.session;

  if (sessionData?.status === 'PENDING_GRADING') {
    return (
      <AppLayout>
        <div className="w-full min-h-[70vh] flex items-center justify-center p-4 sm:p-6">
          <Card className="max-w-lg w-full p-6 sm:p-8 text-center space-y-6 rounded-3xl border border-border shadow-xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/10 text-primary flex items-center justify-center ring-8 ring-primary/5">
              <Loader2 className="animate-spin text-primary" size={32} />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">
                Calculating Your Results...
              </h2>
              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                Your answers have been securely received. We are evaluating your responses, updating your mastery progress, and preparing your personalized review.
              </p>
            </div>

            {/* Live Multi-Stage Progress Stepper */}
            <div className="p-4 rounded-2xl bg-surface-1 border border-border text-left space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
                  <CheckCircle2 size={14} />
                </div>
                <div className="text-xs">
                  <strong className="text-text-primary block">1. Answers Recorded</strong>
                  <span className="text-text-tertiary">All submissions safely saved</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                  <Loader2 size={13} className="animate-spin text-primary" />
                </div>
                <div className="text-xs">
                  <strong className="text-primary block">2. Scoring & Analysis</strong>
                  <span className="text-text-tertiary">Calculating your topic performance and accuracy</span>
                </div>
              </div>

              <div className="flex items-center gap-3 opacity-60">
                <div className="w-6 h-6 rounded-full bg-surface-2 text-text-tertiary flex items-center justify-center font-bold text-xs shrink-0">
                  3
                </div>
                <div className="text-xs">
                  <strong className="text-text-secondary block">3. Personal Recommendations</strong>
                  <span className="text-text-tertiary">Preparing targeted review and tips</span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 text-left flex items-start gap-2.5">
              <ClockAlert size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>No need to wait:</strong> This page will automatically update once scoring finishes. You can also safely check your score later from your <strong>Dashboard</strong> or <strong>Practice History</strong>!
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <Button
                variant="primary"
                onClick={() => navigate({ to: '/dashboard' as any })}
                className="w-full flex items-center justify-center gap-2 text-xs font-bold py-2.5"
              >
                <Home size={15} />
                <span>Go to Dashboard</span>
              </Button>

              <Button
                variant="outline"
                onClick={() => navigate({ to: '/practice/history' as any })}
                className="w-full flex items-center justify-center gap-2 text-xs font-semibold py-2.5"
              >
                <History size={15} />
                <span>View History</span>
              </Button>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="text-xs text-text-tertiary hover:text-text-primary transition-colors inline-flex items-center gap-1.5 font-medium cursor-pointer"
              >
                <RotateCcw size={12} className={isFetching ? 'animate-spin' : ''} />
                <span>{isFetching ? 'Checking status...' : 'Refresh Score Now'}</span>
              </button>
            </div>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const finalScore = sessionData?.score ?? 0;
  const questionsSummary = responseData.questionsSummary ?? [];
  const correctCount = sessionData.correctAnswers ?? (questionsSummary.filter((q: any) => q.correct).length);
  const answeredCount = sessionData.questionsAnswered ?? 0;
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const integrityScore = sessionData.trustScore ?? 100;

  const durationMs = sessionData.endedAt
    ? new Date(sessionData.endedAt).getTime() - new Date(sessionData.startedAt).getTime()
    : 0;

  const total = questions.length || responseData.totalServed || 0;

  const handleFilterChange = (mode: string) => {
    const typedMode = mode as 'incorrect' | 'all';
    setFilterMode(typedMode);
    if (typedMode === 'incorrect') {
      if (incorrectIndices.length > 0 && !incorrectIndices.includes(currentPage)) {
        setSelectedPage(incorrectIndices[0]);
      }
    }
  };

  const currentFilteredPos = filteredIndices.indexOf(currentPage);
  const activeFilteredIdx = currentFilteredPos !== -1 ? currentFilteredPos : 0;
  const currentAns = questions[currentPage] || (filteredIndices.length > 0 ? questions[filteredIndices[0]] : questions[0]);
  const currentQ = currentAns?.questionId as unknown as Question;

  const getPerformanceTier = (score: number) => {
    if (score >= 85) {
      return {
        label: "Mastery Level",
        icon: TrendingUp,
        badgeClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
      };
    }
    if (score >= 70) {
      return {
        label: "Proficient",
        icon: TrendingUp,
        badgeClass: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
      };
    }
    if (score >= 50) {
      return {
        label: "Developing",
        icon: Award,
        badgeClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
      };
    }
    return {
      label: "Needs Focus",
      icon: AlertCircle,
      badgeClass: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
    };
  };

  const tier = getPerformanceTier(finalScore);
  const TierIcon = tier.icon;

  return (
    <AppLayout>
      <div className="w-full space-y-6 pb-28">

        {/* ── Top Hero: Score, Performance Tier, Late Badge, & Takeaway ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-primary-dark to-slate-900 text-white p-6 sm:p-8 shadow-xl border border-white/10">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 right-12 opacity-10 pointer-events-none">
            <Trophy size={180} />
          </div>

          <div className="relative z-10 flex flex-col gap-4">
            {/* Top Eyebrow row */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Performance Evaluation · {sessionData.mode === 'mock' ? 'Timed Exam Simulation' : 'Adaptive Practice Drill'}
              </span>
              {sessionData.lateSubmission && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  <ClockAlert size={13} /> Late Submission
                </span>
              )}
            </div>

            {/* Score & Tier presentation */}
            <div className="flex items-baseline gap-4 sm:gap-6 flex-wrap">
              <div className="font-extrabold text-5xl sm:text-6xl tracking-tight leading-none text-white drop-shadow-sm font-sans">
                {Math.round(finalScore)}<span className="text-2xl sm:text-3xl font-medium opacity-80">%</span>
              </div>

              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold border backdrop-blur-md ${tier.badgeClass}`}>
                <TierIcon size={15} />
                <span>{tier.label}</span>
              </div>

              <div className="hidden sm:flex items-center gap-4 text-xs text-slate-300 pl-2 font-mono">
                <span>Accuracy: <strong className="text-white">{accuracy}%</strong></span>
                <span>•</span>
                <span>Questions: <strong className="text-white">{answeredCount}/{sessionData.totalQuestions || total}</strong></span>
                <span>•</span>
                <span>Trust Score: <strong className="text-white">{integrityScore}/100</strong></span>
              </div>
            </div>

            {/* Enhanced Predicted Score & Grade Band Row */}
            {summaryData?.predictedScore && (
              <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-300">Predicted Score:</span>
                  <span className="font-bold text-white font-mono text-sm">{summaryData.predictedScore}%</span>
                  {summaryData.confidenceRange && (
                    <span className="text-[11px] text-slate-400 font-mono">
                      [{summaryData.confidenceRange.min}% - {summaryData.confidenceRange.max}%]
                    </span>
                  )}
                </div>

                {summaryData.gradeBand && (
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Grade {summaryData.gradeBand.letter} ({summaryData.gradeBand.gradePoint} GP) · {summaryData.gradeBand.remark}
                  </span>
                )}

                {summaryData.scoreDelta !== null && summaryData.scoreDelta !== undefined && (
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    summaryData.scoreDelta >= 0
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  }`}>
                    {summaryData.scoreDelta >= 0 ? `+${summaryData.scoreDelta}` : summaryData.scoreDelta} marks vs previous
                  </span>
                )}

                <div className="ml-auto">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate({ to: `/practice/${sessionId}/decision-log` as any })}
                    className="text-xs bg-white/10 hover:bg-white/20 text-white border-white/20 flex items-center gap-1.5"
                  >
                    <Compass size={14} />
                    Why These Questions? (Engine Insights)
                  </Button>
                </div>
              </div>
            )}

            {/* Pedagogical Feedback Note */}
            {summaryData?.feedback && (
              <div className="p-3 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-200 leading-relaxed backdrop-blur-sm">
                <strong className="text-sky-300 block mb-0.5">Tutor Feedback & Next Steps:</strong>
                <span>{summaryData.feedback}</span>
              </div>
            )}

            {/* One-Line Diagnostic Takeaway */}
            {takeaway && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-black/30 border border-white/15 text-slate-100 max-w-fit backdrop-blur-sm">
                <Sparkles size={15} className="text-sky-400 shrink-0" />
                <span>{takeaway}</span>
              </div>
            )}
          </div>
        </div>

        {/* ── Main Breakdown & Question View ── */}
        <div className="space-y-4 relative">

          {/* Header & Filter Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-text-primary m-0">
                Question Breakdown
              </h2>
              <span className="text-xs text-text-muted font-mono font-medium">
                ({currentPage + 1} of {total})
              </span>
            </div>

            {/* Filter Toggle */}
            <div className="flex items-center gap-2">
              <SegmentedControl
                options={[
                  { value: 'incorrect', label: `Incorrect only (${incorrectIndices.length})` },
                  { value: 'all', label: `All questions (${questions.length})` },
                ]}
                value={filterMode}
                onChange={handleFilterChange}
                size="sm"
              />
            </div>
          </div>

          {/* Leitner Spaced Repetition Alert Banner */}
          {incorrectIndices.length > 0 && (
            <Card className="p-4 rounded-xl border-primary-border bg-gradient-to-r from-primary/10 via-surface to-primary/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-light border border-primary-border text-primary flex items-center justify-center shrink-0">
                  <Brain size={20} />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-text-primary mb-0.5">
                    {incorrectIndices.length} missed question{incorrectIndices.length === 1 ? '' : 's'} added to your Spaced Repetition Deck
                  </p>
                  <p className="text-[11px] sm:text-xs text-text-secondary leading-snug">
                    Saved to your review deck so you can quickly practice and master these concepts.
                  </p>
                </div>
              </div>
              <Button size="sm" variant="primary" onClick={() => navigate({ to: '/review-deck' })} className="shrink-0 text-xs">
                Practice in Review Deck
              </Button>
            </Card>
          )}

          {/* Filter Empty State */}
          {filterMode === 'incorrect' && incorrectIndices.length === 0 && (
            <Card className="text-center py-12 px-6 space-y-3">
              <CheckCircle2 size={40} className="text-success mx-auto" />
              <h3 className="text-base font-bold text-text-primary m-0">
                Flawless Run! No incorrect questions
              </h3>
              <p className="text-xs text-text-muted max-w-sm mx-auto">
                You answered every question correctly in this session.
              </p>
              <Button variant="outline" size="sm" onClick={() => handleFilterChange('all')}>
                View all questions
              </Button>
            </Card>
          )}

          {/* Loading Indicator Overlay */}
          {isFetching && !isLoading && (
            <div className="absolute inset-0 z-10 bg-surface/70 backdrop-blur-xs flex items-center justify-center rounded-2xl">
              <Loader2 className="animate-spin text-primary" size={32} />
            </div>
          )}

          {total === 0 && (
            <Card className="p-8 text-center">
              <EmptyState
                title="No Review Data Available"
                description="There are no answered questions recorded for this session."
                actionLabel="Back to Dashboard"
                onAction={() => navigate({ to: '/dashboard' })}
              />
            </Card>
          )}

          {/* ── Active Question Card ── */}
          {currentAns && currentQ && (() => {
            const ans = currentAns;
            const q = currentQ;
            const isTheory = q.type === 'THEORY';
            const answerId = (ans as any)._id || (ans.questionId as any)?._id || (typeof ans.questionId === 'string' ? ans.questionId : '') || (ans as any).submissionId;

            return (
              <Card
                ref={questionCardRef}
                className="p-5 sm:p-6 space-y-5 transition-all shadow-sm"
              >
                {/* Header row: Question index, type, status badges, action buttons */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="neutral" size="md">
                      Question {currentPage + 1} of {total}
                    </Badge>
                    {isTheory && (
                      <Badge variant="primary" size="md">
                        <Sparkles size={12} className="mr-1" /> AI Graded
                      </Badge>
                    )}
                    {q.topicId && typeof q.topicId === 'object' && (q.topicId as any).name && (
                      <span className="text-[11px] font-semibold text-text-muted px-2 py-0.5 rounded bg-surface-raised border border-border">
                        {(q.topicId as any).name}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {!isTheory ? (
                      <Badge variant={ans.correct ? "success" : !ans.selectedAnswer ? "warning" : "danger"} size="md">
                        {ans.correct ? "Correct" : !ans.selectedAnswer ? "Unanswered" : "Incorrect"}
                      </Badge>
                    ) : ans.gradingStatus === 'GRADED' ? (
                      <Badge variant={(ans.score ?? 0) >= 0.7 ? "success" : (ans.score ?? 0) >= 0.4 ? "warning" : "danger"} size="md">
                        Grade: {Math.round((ans.score ?? 0) * 100)}%
                      </Badge>
                    ) : (
                      <Badge variant="warning" size="md">
                        Grading Pending
                      </Badge>
                    )}

                    <Button
                      variant={isHelpOpen ? "primary" : "outline"}
                      size="sm"
                      onClick={() => setIsHelpOpen(prev => !prev)}
                      className="text-xs gap-1.5 h-8"
                    >
                      <Sparkles size={13} className={isHelpOpen ? "text-white" : "text-primary"} />
                      <span>Get help</span>
                    </Button>

                    {(!ans.correct || (ans.score !== undefined && ans.score < 1)) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openAutopsyForQuestion(q, ans)}
                        className="text-xs gap-1.5 h-8 text-danger border-rose-500/30 bg-danger/5 hover:bg-danger/10"
                      >
                        <Brain size={13} />
                        <span>Why Did I Miss This?</span>
                      </Button>
                    )}
                  </div>
                </div>

                {/* Unanswered Notice for MCQ */}
                {!isTheory && !ans.selectedAnswer && (
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-xs flex items-center gap-2">
                    <HelpCircle size={15} className="shrink-0" />
                    <span>This question was left unanswered. The correct answer is highlighted below.</span>
                  </div>
                )}

                {/* Question Prompt */}
                <div className="text-sm sm:text-base font-medium text-text-primary leading-relaxed">
                  <FormattedMathText text={q.questionText ? q.questionText.replace(/\s*\[Variant\s+\d+\]\s*$/i, '').trim() : ''} />
                </div>

                {/* Main Question Diagram */}
                {q.diagramUrl && (
                  <div className="my-3">
                    <DiagramViewer src={q.diagramUrl} caption={q.diagramCaption} alt="Question Diagram" />
                  </div>
                )}

                {/* MCQ Options Grid */}
                {!isTheory && q.options && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {q.options.map((option: any) => {
                      const isChosen = option.id === ans.selectedAnswer;
                      const isCorrectOpt = option.id === q.correctAnswer;

                      let cardBorder = 'border-border bg-surface text-text-primary';
                      let iconColor = 'text-text-muted';

                      if (isCorrectOpt) {
                        cardBorder = 'border-emerald-500/60 bg-emerald-500/10 text-text-primary font-semibold shadow-xs';
                        iconColor = 'text-emerald-500';
                      } else if (isChosen && !isCorrectOpt) {
                        cardBorder = 'border-rose-500/60 bg-rose-500/10 text-text-primary shadow-xs';
                        iconColor = 'text-rose-500';
                      }

                      return (
                        <div
                          key={option.id}
                          className={`flex items-center gap-3 p-3.5 rounded-xl border text-xs sm:text-sm transition-colors ${cardBorder}`}
                        >
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${iconColor}`}>
                            {isCorrectOpt ? (
                              <CheckCircle2 size={18} />
                            ) : isChosen ? (
                              <XCircle size={18} />
                            ) : (
                              <div className="w-3.5 h-3.5 rounded-full border border-border" />
                            )}
                          </div>

                          <span className="flex-1 leading-snug">
                            <FormattedMathText text={option.text} />
                          </span>

                          {isChosen && (
                            <Badge variant={isCorrectOpt ? "success" : "danger"} size="sm">
                              {isCorrectOpt ? "Your Answer (Correct)" : "Your Answer"}
                            </Badge>
                          )}
                          {isCorrectOpt && !isChosen && (
                            <Badge variant="success" size="sm">
                              Correct Answer
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Theory Answer Review */}
                {isTheory && (() => {
                  const hasSubParts = Boolean(q.hasSubParts || (ans.subPartAnswers && ans.subPartAnswers.length > 0));

                  if (hasSubParts) {
                    const subPartsList = (q.subParts && q.subParts.length > 0)
                      ? q.subParts.map((sp: any) => {
                        const subAns = ans.subPartAnswers?.find((a: any) => a.partId === sp.id || a.label === sp.label);
                        return {
                          id: sp.id,
                          label: sp.label,
                          prompt: sp.prompt,
                          maxMarks: sp.maxMarks,
                          diagramUrl: sp.diagramUrl,
                          diagramCaption: sp.diagramCaption,
                          modelAnswer: sp.modelAnswer,
                          rubricCriteria: sp.rubricCriteria,
                          writtenAnswer: subAns?.writtenAnswer ?? '',
                          marksAwarded: subAns?.marksAwarded,
                          score: subAns?.score,
                          feedback: subAns?.feedback,
                          rubricCriteriaMet: subAns?.rubricCriteriaMet,
                        };
                      })
                      : (ans.subPartAnswers || []).map((sa: any) => ({
                        id: sa.partId,
                        label: sa.label || 'Part',
                        prompt: '',
                        maxMarks: sa.maxMarks || 0,
                        diagramUrl: undefined,
                        diagramCaption: undefined,
                        modelAnswer: undefined,
                        rubricCriteria: undefined,
                        writtenAnswer: sa.writtenAnswer || '',
                        marksAwarded: sa.marksAwarded,
                        score: sa.score,
                        feedback: sa.feedback,
                        rubricCriteriaMet: sa.rubricCriteriaMet,
                      }));

                    const totalMax = subPartsList.reduce((sum: number, p: any) => sum + (p.maxMarks || 0), 0);
                    const totalAwarded = subPartsList.reduce((sum: number, p: any) => sum + (p.marksAwarded ?? 0), 0);

                    return (
                      <div className="space-y-4 pt-2">
                        {/* Overall Multi-part Performance Banner */}
                        <div className={`p-4 rounded-xl border flex items-center justify-between flex-wrap gap-2 ${(ans.score ?? 0) >= 0.7
                          ? 'bg-emerald-500/10 border-emerald-500/30'
                          : (ans.score ?? 0) >= 0.4
                            ? 'bg-amber-500/10 border-amber-500/30'
                            : 'bg-rose-500/10 border-rose-500/30'
                          }`}>
                          <div className="flex items-center gap-2">
                            <Sparkles size={17} className="text-primary" />
                            <span className="font-bold text-xs sm:text-sm text-text-primary">
                              Multi-Part Breakdown &amp; Rubric Scoring
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            {totalMax > 0 && (
                              <span className="font-bold font-mono text-xs sm:text-sm text-text-primary">
                                {totalAwarded} / {totalMax} Marks
                              </span>
                            )}
                            <Badge variant={(ans.score ?? 0) >= 0.7 ? 'success' : (ans.score ?? 0) >= 0.4 ? 'warning' : 'danger'}>
                              {Math.round((ans.score ?? 0) * 100)}%
                            </Badge>
                          </div>
                        </div>

                        {/* Overall Feedback if present */}
                        {(ans.theoryFeedback || (ans as any).feedback) && (
                          <div className="p-3.5 rounded-lg bg-surface-raised border border-border text-xs text-text-secondary leading-relaxed">
                            <strong className="text-text-primary">Overall Feedback: </strong>
                            <FormattedMathText text={ans.theoryFeedback || (ans as any).feedback} />
                          </div>
                        )}

                        {/* Sub-Parts Breakdown */}
                        <div className="space-y-3">
                          {subPartsList.map((sp: any, idx: number) => {
                            const hasMarks = typeof sp.marksAwarded === 'number';
                            const scorePct = hasMarks && sp.maxMarks > 0 ? (sp.marksAwarded! / sp.maxMarks) : 0;
                            const badgeVariant = scorePct >= 0.8 ? 'success' : scorePct >= 0.4 ? 'warning' : 'danger';

                            return (
                              <div
                                key={sp.id || idx}
                                className="border border-border rounded-xl bg-surface p-4 space-y-3"
                              >
                                {/* Sub-Part Header */}
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-baseline gap-2 flex-1 min-w-0">
                                    <span className="inline-flex items-center justify-center min-w-6 h-5 px-1.5 rounded bg-primary-light text-primary font-bold text-xs shrink-0">
                                      {sp.label}
                                    </span>
                                    {sp.prompt && (
                                      <div className="font-semibold text-xs sm:text-sm text-text-primary leading-snug">
                                        <FormattedMathText text={sp.prompt} />
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    {hasMarks ? (
                                      <Badge variant={badgeVariant} size="sm">
                                        {sp.marksAwarded} / {sp.maxMarks} marks
                                      </Badge>
                                    ) : (
                                      <Badge variant="neutral" size="sm">{sp.maxMarks} marks</Badge>
                                    )}
                                    {scorePct < 1 && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => openAutopsyForQuestion(q, ans, sp)}
                                        className="text-[11px] h-6 px-2 text-danger border-rose-500/30 hover:bg-danger/10"
                                      >
                                        <Brain size={11} className="mr-1" />
                                        <span>Check Mistake</span>
                                      </Button>
                                    )}
                                  </div>
                                </div>

                                {/* Sub-Part Diagram if any */}
                                {sp.diagramUrl && (
                                  <div className="max-w-md my-2">
                                    <DiagramViewer src={sp.diagramUrl} caption={sp.diagramCaption} alt={`Diagram for part ${sp.label}`} />
                                  </div>
                                )}

                                {/* Submitted Answer */}
                                <div className="p-3 rounded-lg bg-surface-raised border border-border text-xs">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                                    Your Response:
                                  </span>
                                  {sp.writtenAnswer ? (
                                    <div className="text-text-primary leading-relaxed whitespace-pre-wrap">
                                      <FormattedMathText text={sp.writtenAnswer} />
                                    </div>
                                  ) : (
                                    <span className="text-warning italic">
                                      No response submitted for this part.
                                    </span>
                                  )}
                                </div>

                                {/* Granular Feedback & Criteria */}
                                {sp.feedback && (
                                  <div className={`p-3 rounded-lg border text-xs leading-relaxed ${scorePct >= 0.7 ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-rose-500/5 border-rose-500/20'
                                    }`}>
                                    <div className={`flex items-center gap-1.5 font-bold text-[11px] uppercase tracking-wider mb-1 ${scorePct >= 0.7 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                                      }`}>
                                      <Sparkles size={12} /> Part Evaluation
                                    </div>
                                    <div className="text-text-primary">
                                      <FormattedMathText text={sp.feedback} />
                                    </div>

                                    {sp.rubricCriteriaMet && sp.rubricCriteriaMet.length > 0 && (
                                      <div className="mt-2 space-y-1">
                                        <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">
                                          Criteria Credited:
                                        </span>
                                        {sp.rubricCriteriaMet.map((crit: string, cIdx: number) => (
                                          <div key={cIdx} className="flex items-center gap-1.5 text-xs text-text-primary">
                                            <CheckCircle2 size={12} className="text-success shrink-0" />
                                            <span>{crit}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Model Answer Accordion */}
                                {sp.modelAnswer && (
                                  <details className="text-xs group">
                                    <summary className="cursor-pointer font-semibold text-primary hover:underline select-none inline-flex items-center gap-1">
                                      View Model Answer
                                    </summary>
                                    <div className="mt-2 p-3 rounded-lg bg-primary-light border border-primary-border text-text-primary leading-relaxed">
                                      <FormattedMathText text={sp.modelAnswer} />
                                    </div>
                                  </details>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  // Single-part theory question
                  return (
                    <div className="space-y-3 pt-2">
                      {ans.writtenAnswer ? (
                        <div className="p-4 rounded-xl bg-surface-raised border border-border">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block mb-1">
                            Your Submitted Response
                          </span>
                          <div className="text-xs sm:text-sm text-text-primary leading-relaxed whitespace-pre-wrap">
                            <FormattedMathText text={ans.writtenAnswer} />
                          </div>
                        </div>
                      ) : (
                        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-xs">
                          No answer was submitted for this question.
                        </div>
                      )}

                      {ans.gradingStatus === 'GRADED' && (
                        <div className={`p-4 rounded-xl border ${(ans.score ?? 0) >= 0.7
                          ? 'bg-emerald-500/5 border-emerald-500/25'
                          : 'bg-rose-500/5 border-rose-500/25'
                          }`}>
                          <div className={`text-xs font-bold uppercase tracking-wider mb-1.5 ${(ans.score ?? 0) >= 0.7 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                            }`}>
                            AI Evaluation Grade: {Math.round((ans.score ?? 0) * 100)}%
                          </div>
                          {(ans.theoryFeedback || (ans as any).feedback) && (
                            <div className="text-xs sm:text-sm leading-relaxed text-text-primary">
                              <FormattedMathText text={ans.theoryFeedback || (ans as any).feedback} />
                            </div>
                          )}
                        </div>
                      )}

                      {q.modelAnswer && (
                        <details className="text-xs">
                          <summary className="cursor-pointer font-semibold text-primary hover:underline select-none">
                            View Model Answer
                          </summary>
                          <div className="mt-2 p-3 rounded-lg bg-primary-light border border-primary-border text-text-primary leading-relaxed">
                            <FormattedMathText text={q.modelAnswer} />
                          </div>
                        </details>
                      )}
                    </div>
                  );
                })()}

                {/* AI Explanation for MCQ */}
                {!isTheory && (
                  <div className="border-t border-border pt-4">
                    {ans.explanationStatus === 'READY' && ans.aiExplanation ? (
                      <div className="p-4 rounded-xl bg-primary-light border border-primary-border space-y-1.5">
                        <div className="flex items-center gap-1.5 text-primary font-bold text-xs uppercase tracking-wider">
                          <Sparkles size={15} />
                          <span>AI Tutor Explanation</span>
                        </div>
                        <div className="text-xs sm:text-sm leading-relaxed text-text-primary">
                          <FormattedMathText text={ans.aiExplanation} />
                        </div>
                      </div>
                    ) : ans.explanationStatus === 'PENDING' || pendingExplanations.has(answerId) ? (
                      <div className="flex items-center gap-2 text-text-muted text-xs p-3 bg-surface-raised rounded-lg border border-border">
                        <Loader2 className="animate-spin text-primary" size={16} />
                        <span>Generating detailed AI explanation...</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRequestExplanation(answerId)}
                          className="text-xs"
                        >
                          <Sparkles size={13} className="mr-1.5 text-primary" />
                          {ans.explanationStatus === 'FAILED' ? 'Retry AI Explanation' : 'Ask AI Tutor for Explanation'}
                        </Button>
                        {ans.explanationStatus === 'FAILED' && (
                          <span className="text-xs text-danger">Generation failed. Please retry.</span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Single Help Panel */}
                {isHelpOpen && (
                  <div className="mt-4 p-4 rounded-xl bg-surface border border-primary-border shadow-md space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Sparkles size={16} className="text-primary" />
                        <span className="font-bold text-xs sm:text-sm text-text-primary">
                          AI Question Walkthrough &amp; Explanation
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openTutorForQuestion(q, ans)}
                          className="text-xs gap-1.5 h-7 border-primary text-primary bg-primary-light"
                        >
                          <Bot size={13} />
                          <span>Walk me through it</span>
                        </Button>
                        <button
                          type="button"
                          onClick={() => setIsHelpOpen(false)}
                          aria-label="Close help panel"
                          className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-raised"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    </div>

                    <ExplainBetterWidget
                      key={String((q as any)._id || (q as any).questionId || answerId)}
                      questionText={q.questionText ? q.questionText.replace(/\s*\[Variant\s+\d+\]\s*$/i, '').trim() : ''}
                      studentAnswer={
                        ans.writtenAnswer ||
                        (ans.selectedAnswer && Array.isArray(q.options)
                          ? (q.options.find((o: any) => o.id === ans.selectedAnswer)?.text || ans.selectedAnswer)
                          : String(ans.selectedAnswer || ans.selectedOption || ''))
                      }
                      correctAnswer={String(q.correctAnswer || (q as any).correctOption || '')}
                      modelAnswer={q.modelAnswer || ''}
                      currentExplanation={ans.aiExplanation || ans.theoryFeedback || (ans as any).feedback || ''}
                    />
                  </div>
                )}

                {/* Grounded Adaptive AI Tutor Layer with the 3 Level Buttons */}
                <div className="pt-3 border-t border-border">
                  <TutorExplanationPanel
                    key={String((q as any)._id || (q as any).questionId || answerId)}
                    questionId={String((q as any)._id || (q as any).questionId || '')}
                    studentAnswer={
                      ans.writtenAnswer ||
                      (ans.selectedAnswer && Array.isArray(q.options)
                        ? (q.options.find((o: any) => o.id === ans.selectedAnswer)?.text || ans.selectedAnswer)
                        : String(ans.selectedAnswer || ''))
                    }
                    initialExplanation={q.explanation || ans.aiExplanation || ans.theoryFeedback}
                  />
                </div>
              </Card>
            );
          })()}

          {/* ── Question Pagination Track & Buttons ── */}
          {filteredIndices.length > 1 && (
            <div className="flex items-center justify-between gap-3 flex-wrap pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage(filteredIndices[activeFilteredIdx - 1])}
                disabled={activeFilteredIdx <= 0}
                className="text-xs"
              >
                <ChevronLeft size={15} className="mr-1" /> Previous
              </Button>

              {/* Numbered Dots / Pills Track */}
              <div className="flex items-center gap-1.5 flex-wrap justify-center max-w-lg">
                {filteredIndices.map((origIdx, fIdx) => {
                  const isCur = origIdx === currentPage;
                  const item = questionsSummary[origIdx];
                  const ans = questions[origIdx];
                  const isCorrect = item?.correct ?? ans?.correct;
                  const isUnans = (item?.answered === false) || (!ans?.selectedAnswer && !ans?.writtenAnswer);

                  let dotBg = 'bg-surface-raised border-border text-text-muted hover:border-primary';
                  if (isCur) {
                    dotBg = 'bg-primary text-white border-primary shadow-xs font-bold';
                  } else if (isCorrect) {
                    dotBg = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-semibold';
                  } else if (!isUnans) {
                    dotBg = 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-400 font-semibold';
                  }

                  return (
                    <button
                      type="button"
                      key={origIdx}
                      onClick={() => goToPage(origIdx)}
                      aria-label={`Jump to question ${origIdx + 1} (${fIdx + 1} of ${filteredIndices.length})`}
                      className={`w-7 h-7 rounded-lg border text-xs flex items-center justify-center transition-all ${dotBg}`}
                    >
                      <span>{origIdx + 1}</span>
                    </button>
                  );
                })}
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => goToPage(filteredIndices[activeFilteredIdx + 1])}
                disabled={activeFilteredIdx >= filteredIndices.length - 1}
                className="text-xs"
              >
                Next <ChevronRight size={15} className="ml-1" />
              </Button>
            </div>
          )}
        </div>

        {/* ── Collapsible Detailed Analytics & Cohort Radar ── */}
        <div className="pt-4 border-t border-border">
          <button
            type="button"
            aria-expanded={isBreakdownOpen}
            aria-controls="detailed-breakdown-content"
            onClick={() => setIsBreakdownOpen(prev => !prev)}
            className="w-full min-h-12 px-4 py-3 rounded-xl bg-surface border border-border text-text-primary flex items-center justify-between text-sm font-bold hover:bg-surface-raised transition-colors shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <TrendingUp size={17} className="text-primary" />
              <span>Detailed Session Metrics &amp; Departmental Radar</span>
              <span className="text-xs font-normal text-text-muted hidden sm:inline">
                (Inspect speed, accuracy, and peer benchmarking)
              </span>
            </div>
            <ChevronDown
              size={17}
              className={`text-text-muted transition-transform duration-200 ${isBreakdownOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {isBreakdownOpen && (
            <div id="detailed-breakdown-content" className="mt-4 space-y-4">
              <Card className="p-5">
                <h3 className="text-sm font-bold text-text-primary mb-3">
                  Summary Performance Indicators
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-surface-raised border border-border">
                    <span className="flex items-center gap-1.5 text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">
                      <Target size={13} /> Accuracy
                    </span>
                    <p className="text-lg font-bold font-mono text-text-primary">
                      {accuracy}%
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-raised border border-border">
                    <span className="flex items-center gap-1.5 text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">
                      <HelpCircle size={13} /> Answered
                    </span>
                    <p className="text-lg font-bold font-mono text-text-primary">
                      {answeredCount} <span className="text-xs font-normal text-text-muted">/ {sessionData.totalQuestions || total}</span>
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-raised border border-border">
                    <span className="flex items-center gap-1.5 text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">
                      <Timer size={13} /> Avg Speed
                    </span>
                    <p className="text-lg font-bold font-mono text-text-primary">
                      {Math.max(1, Math.round(durationMs / 1000 / (answeredCount || 1)))}s <span className="text-xs font-normal text-text-muted">/ q</span>
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-raised border border-border">
                    <span className="flex items-center gap-1.5 text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">
                      <ShieldCheck size={13} className={integrityScore >= 80 ? "text-success" : "text-danger"} /> Integrity
                    </span>
                    <p className={`text-lg font-bold font-mono ${integrityScore >= 80 ? "text-success" : "text-danger"}`}>
                      {integrityScore}/100
                    </p>
                  </div>
                </div>
              </Card>

              <div>
                <CohortCompetencyRadar />
              </div>
            </div>
          )}
        </div>

        {/* ── Fixed Floating Return to Dashboard Dock ── */}
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 shadow-xl">
          <Button
            variant="primary"
            onClick={() => navigate({ to: '/dashboard' })}
            className="rounded-full px-6 py-2.5 text-xs sm:text-sm font-semibold shadow-lg gap-2"
          >
            <span>Back to Dashboard</span>
            <ArrowRight size={15} />
          </Button>
        </div>

        {/* Interactive Socratic AI Tutor Drawer */}
        <SocraticTutorDrawer
          isOpen={isTutorOpen}
          onClose={() => setIsTutorOpen(false)}
          questionContext={tutorContext}
        />

        {/* Option C: AI Cognitive Autopsy Modal */}
        {autopsyContext && (
          <CognitiveAutopsyModal
            isOpen={isAutopsyOpen}
            onClose={() => setIsAutopsyOpen(false)}
            questionText={autopsyContext.questionText}
            options={autopsyContext.options}
            correctAnswer={autopsyContext.correctAnswer}
            studentAnswer={autopsyContext.studentAnswer}
            modelAnswer={autopsyContext.modelAnswer}
            subPartLabel={autopsyContext.subPartLabel}
            explanation={autopsyContext.explanation}
          />
        )}

      </div>
    </AppLayout>
  );
}
