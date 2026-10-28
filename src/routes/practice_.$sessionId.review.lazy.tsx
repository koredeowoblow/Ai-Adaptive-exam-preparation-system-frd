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
import { useTopbar } from "../shared/context/TopbarContext";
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
  Brain
} from "lucide-react";
import type { Question } from "../types/question.types";
import { SocraticTutorDrawer } from "../features/practice-session/components/SocraticTutorDrawer";
import { CognitiveAutopsyModal } from "../features/practice-session/components/CognitiveAutopsyModal";
import { CohortCompetencyRadar } from "../features/analytics/components/CohortCompetencyRadar";
import { ExplainBetterWidget } from "../features/practice-session/components/ExplainBetterWidget";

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
  const { data: responseData, isLoading, error, isFetching } = usePracticeSession(sessionId);
  const { mutate: requestExplanation } = useRequestMcqExplanation(sessionId);
  const [pendingExplanations, setPendingExplanations] = React.useState<Set<string>>(new Set());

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
    questionCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="page-container" style={{ padding: 'var(--space-32) var(--space-16)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-20)', marginBottom: 'var(--space-24)' }}>
            <Skeleton style={{ height: 200, borderRadius: 'var(--radius-xl)' }} />
            <Skeleton style={{ height: 200, borderRadius: 'var(--radius-xl)' }} />
          </div>
          <Skeleton style={{ height: 400, borderRadius: 'var(--radius-xl)' }} />
        </div>
      </AppLayout>
    );
  }

  if (error || !responseData) {
    return (
      <AppLayout>
        <div className="page-container" style={{ padding: 'var(--space-48) var(--space-16)', textAlign: 'center' }}>
          <div className="card" style={{ maxWidth: 480, margin: '0 auto', padding: 'var(--space-32)' }}>
            <ErrorState 
              message="We could not load your session review. Please verify your connection." 
              onRetry={() => window.location.reload()} 
            />
            <Button variant="outline" onClick={() => navigate({ to: '/dashboard' })} style={{ marginTop: 'var(--space-16)' }}>
              Return to Dashboard
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const sessionData = responseData.session;

  if (sessionData?.status === 'PENDING_GRADING') {
    return (
      <AppLayout>
        <div className="page-container" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-32) var(--space-16)' }}>
          <div className="card" style={{ maxWidth: 460, width: '100%', padding: 'var(--space-32)', textAlign: 'center' }}>
            <div 
              style={{ 
                width: 56, 
                height: 56, 
                margin: '0 auto var(--space-16)', 
                borderRadius: 'var(--radius-xl)', 
                background: 'var(--color-primary-light, rgba(14, 107, 168, 0.1))', 
                color: 'var(--color-primary)',
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}
            >
              <Loader2 className="animate-spin" size={28} />
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 var(--space-8)', color: 'var(--color-text-primary)' }}>
              Grading in Progress
            </h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', lineHeight: 1.6, margin: 0 }}>
              Your exam has been submitted and is currently being evaluated by the AI grader. Your results and detailed feedback will appear here shortly.
            </p>
          </div>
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

  const handleFilterChange = (mode: 'incorrect' | 'all') => {
    setFilterMode(mode);
    if (mode === 'incorrect') {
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
        label: "Excellent Performance",
        icon: TrendingUp,
        variant: "success" as const,
      };
    }
    if (score >= 70) {
      return {
        label: "Good Performance",
        icon: TrendingUp,
        variant: "primary" as const,
      };
    }
    if (score >= 50) {
      return {
        label: "Passing Score",
        icon: Award,
        variant: "warning" as const,
      };
    }
    return {
      label: "Needs Improvement",
      icon: AlertCircle,
      variant: "danger" as const,
    };
  };

  const tier = getPerformanceTier(finalScore);
  const TierIcon = tier.icon;

  return (
    <AppLayout>
      <div className="page-container" style={{ paddingBottom: 'calc(var(--space-48) + 80px)' }}>
        
        {/* Top: Score, Performance Tier, Late Badge, and ONE Takeaway Line */}
        <div 
          className="card" 
          style={{ 
            background: 'linear-gradient(135deg, var(--color-primary) 0%, #094770 100%)', 
            color: '#ffffff', 
            padding: 'var(--space-24) var(--space-28)',
            position: 'relative',
            overflow: 'hidden',
            marginBottom: 'var(--space-24)'
          }}
        >
          <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 'var(--space-12)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-8)' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.85 }}>
                Final Score
              </span>
              {sessionData.lateSubmission && (
                <Badge variant="warning" style={{ background: 'rgba(245, 158, 11, 0.25)', color: '#fbbf24', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                  <ClockAlert size={14} style={{ marginRight: 4 }} /> Late Submission
                </Badge>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-16)', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '3.5rem', fontWeight: 900, lineHeight: 1.1 }}>
                {Math.round(finalScore)}<span style={{ fontSize: '2rem', opacity: 0.8 }}>%</span>
              </div>
              <div 
                style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: 6, 
                  background: 'rgba(255, 255, 255, 0.18)', 
                  padding: '6px 14px', 
                  borderRadius: 'var(--radius-full)', 
                  fontSize: '0.85rem', 
                  fontWeight: 600,
                }}
              >
                <TierIcon size={16} />
                <span>{tier.label}</span>
              </div>
            </div>

            {takeaway && (
              <div 
                style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: 8, 
                  background: 'rgba(0, 0, 0, 0.22)', 
                  padding: '8px 14px', 
                  borderRadius: 'var(--radius-md)', 
                  fontSize: '0.875rem', 
                  fontWeight: 500, 
                  color: '#f8fafc',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  maxWidth: 'fit-content'
                }}
              >
                <Sparkles size={16} style={{ color: '#38bdf8', flexShrink: 0 }} />
                <span>{takeaway}</span>
              </div>
            )}
          </div>
          <div style={{ position: 'absolute', right: -20, bottom: -20, opacity: 0.12, pointerEvents: 'none' }}>
            <Trophy size={160} />
          </div>
        </div>

        {/* Main: Question Breakdown Area */}
        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-16)', flexWrap: 'wrap', gap: 'var(--space-12)' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>
              Question Breakdown
            </h2>

            {/* Filter Toggle */}
            <div
              role="radiogroup"
              aria-label="Filter questions"
              style={{
                display: 'inline-flex',
                padding: 3,
                borderRadius: 'var(--radius-lg)',
                background: 'var(--color-surface-hover, rgba(0, 0, 0, 0.05))',
                border: '1px solid var(--color-border)',
                gap: 2
              }}
            >
              <button
                type="button"
                role="radio"
                aria-checked={filterMode === 'incorrect'}
                onClick={() => handleFilterChange('incorrect')}
                style={{
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  minHeight: 36,
                  border: 'none',
                  cursor: 'pointer',
                  background: filterMode === 'incorrect' ? 'var(--color-surface)' : 'transparent',
                  color: filterMode === 'incorrect' ? 'var(--color-danger, #ef4444)' : 'var(--color-text-muted)',
                  boxShadow: filterMode === 'incorrect' ? 'var(--shadow-sm)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s ease'
                }}
              >
                <XCircle size={14} />
                <span>Incorrect only ({incorrectIndices.length})</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={filterMode === 'all'}
                onClick={() => handleFilterChange('all')}
                style={{
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  minHeight: 36,
                  border: 'none',
                  cursor: 'pointer',
                  background: filterMode === 'all' ? 'var(--color-surface)' : 'transparent',
                  color: filterMode === 'all' ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                  boxShadow: filterMode === 'all' ? 'var(--shadow-sm)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s ease'
                }}
              >
                <span>All questions ({questions.length})</span>
              </button>
            </div>
          </div>

          {incorrectIndices.length > 0 && (
            <div className="card p-4 mb-5 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 via-card to-accent/10 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 text-primary flex items-center justify-center shrink-0">
                  <Brain size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold text-text">
                    {incorrectIndices.length} missed question{incorrectIndices.length === 1 ? '' : 's'} added to your Spaced Repetition Deck
                  </p>
                  <p className="text-xs text-text-secondary">
                    Queued into Box 1 (Leitner system) for daily reinforcement and long-term retention.
                  </p>
                </div>
              </div>
              <Button size="sm" variant="primary" onClick={() => navigate({ to: '/review-deck' })} className="shrink-0">
                Practice in Review Deck
              </Button>
            </div>
          )}

          {filterMode === 'incorrect' && incorrectIndices.length === 0 && (
            <div className="card" style={{ padding: 'var(--space-32)', textAlign: 'center', marginBottom: 'var(--space-20)' }}>
              <CheckCircle2 size={40} color="var(--color-success)" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 8px', color: 'var(--color-text-primary)' }}>
                No incorrect questions!
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', margin: '0 0 16px' }}>
                You answered every question correctly in this session.
              </p>
              <Button variant="outline" onClick={() => handleFilterChange('all')}>
                View all questions
              </Button>
            </div>
          )}
          {isFetching && !isLoading && (
            <div style={{ position: 'absolute', inset: 0, zIndex: 10, background: 'rgba(255, 255, 255, 0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-xl)' }}>
              <Loader2 className="animate-spin" size={32} color="var(--color-primary)" />
            </div>
          )}

          {total === 0 && (
            <div className="card" style={{ padding: 'var(--space-32)', textAlign: 'center' }}>
              <EmptyState
                title="No Review Data Available"
                description="There are no answered questions recorded for this session."
                actionLabel="Back to Dashboard"
                onAction={() => navigate({ to: '/dashboard' })}
              />
            </div>
          )}

          {currentAns && currentQ && (() => {
            const ans = currentAns;
            const q = currentQ;
            const isTheory = q.type === 'THEORY';
            const answerId = (ans as any)._id || (ans.questionId as any)?._id || (typeof ans.questionId === 'string' ? ans.questionId : '') || (ans as any).submissionId;

            return (
              <div 
                ref={questionCardRef} 
                className="card" 
                style={{ 
                  padding: 'var(--space-24)', 
                  marginBottom: 'var(--space-20)',
                  opacity: isFetching ? 0.6 : 1,
                  transition: 'opacity 0.2s'
                }}
              >
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-16)', flexWrap: 'wrap', gap: 'var(--space-8)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-8)' }}>
                    <Badge variant="neutral">
                      Question {currentPage + 1} of {total}
                    </Badge>
                    {isTheory && (
                      <Badge variant="primary">
                        <Sparkles size={12} style={{ marginRight: 4 }} /> AI Graded
                      </Badge>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-8)' }}>
                    {!isTheory ? (
                      <Badge variant={ans.correct ? "success" : !ans.selectedAnswer ? "warning" : "danger"}>
                        {ans.correct ? "Correct" : !ans.selectedAnswer ? "Unanswered" : "Incorrect"}
                      </Badge>
                    ) : ans.gradingStatus === 'GRADED' ? (
                      <Badge variant={(ans.score ?? 0) >= 0.7 ? "success" : (ans.score ?? 0) >= 0.4 ? "warning" : "danger"}>
                        Grade: {Math.round((ans.score ?? 0) * 100)}%
                      </Badge>
                    ) : (
                      <Badge variant="warning">
                        Grading Pending
                      </Badge>
                    )}

                    <Button
                      variant={isHelpOpen ? "primary" : "outline"}
                      size="sm"
                      onClick={() => setIsHelpOpen(prev => !prev)}
                      style={{ fontSize: '0.8rem', padding: '4px 10px', height: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}
                    >
                      <Sparkles size={14} className={isHelpOpen ? "text-white" : "text-primary"} />
                      <span>Get help</span>
                    </Button>

                    {(!ans.correct || (ans.score !== undefined && ans.score < 1)) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openAutopsyForQuestion(q, ans)}
                        style={{
                          fontSize: '0.8rem',
                          padding: '4px 10px',
                          height: 'auto',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          color: 'var(--color-danger)',
                          borderColor: 'rgba(239, 68, 68, 0.4)',
                          background: 'rgba(239, 68, 68, 0.06)'
                        }}
                      >
                        <Brain size={14} />
                        <span>Why Did I Miss This?</span>
                      </Button>
                    )}
                  </div>
                </div>

                {!isTheory && !ans.selectedAnswer && (
                  <div 
                    style={{ 
                      padding: 'var(--space-12) var(--space-16)', 
                      borderRadius: 'var(--radius-md)', 
                      background: 'rgba(245, 158, 11, 0.1)', 
                      border: '1px solid rgba(245, 158, 11, 0.3)', 
                      color: 'var(--color-warning)',
                      fontSize: '0.8rem', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: 'var(--space-8)',
                      marginBottom: 'var(--space-16)'
                    }}
                  >
                    <HelpCircle size={16} style={{ flexShrink: 0 }} />
                    <span>This question was left unanswered. The correct answer is highlighted below.</span>
                  </div>
                )}

                {/* Question Prompt */}
                <div style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--color-text-primary)', lineHeight: 1.6, marginBottom: 'var(--space-16)' }}>
                  <FormattedMathText text={q.questionText ? q.questionText.replace(/\s*\[Variant\s+\d+\]\s*$/i, '').trim() : ''} />
                </div>

                {/* Main Question Diagram */}
                {q.diagramUrl && (
                  <div style={{ marginBottom: 'var(--space-20)' }}>
                    <DiagramViewer src={q.diagramUrl} caption={q.diagramCaption} alt="Question Diagram" />
                  </div>
                )}

                {/* MCQ Options */}
                {!isTheory && q.options && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3" style={{ marginBottom: 'var(--space-20)' }}>
                    {q.options.map((option: any) => {
                      const isChosen = option.id === ans.selectedAnswer;
                      const isCorrectOpt = option.id === q.correctAnswer;
                      
                      let borderStyle = '1px solid var(--color-border)';
                      let bgStyle = 'var(--color-surface)';
                      let iconColor = 'var(--color-text-muted)';

                      if (isCorrectOpt) {
                        borderStyle = '1px solid var(--color-success)';
                        bgStyle = 'rgba(16, 185, 129, 0.08)';
                        iconColor = 'var(--color-success)';
                      } else if (isChosen && !isCorrectOpt) {
                        borderStyle = '1px solid var(--color-danger)';
                        bgStyle = 'rgba(239, 68, 68, 0.08)';
                        iconColor = 'var(--color-danger)';
                      }

                      return (
                        <div
                          key={option.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--space-12)',
                            padding: 'var(--space-12) var(--space-16)',
                            borderRadius: 'var(--radius-lg)',
                            border: borderStyle,
                            background: bgStyle,
                            fontSize: '0.9rem',
                            fontWeight: 500
                          }}
                        >
                          <div 
                            style={{ 
                              width: 22, 
                              height: 22, 
                              borderRadius: '50%', 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center',
                              flexShrink: 0,
                              color: iconColor 
                            }}
                          >
                            {isCorrectOpt ? (
                              <CheckCircle2 size={18} />
                            ) : isChosen ? (
                              <XCircle size={18} />
                            ) : (
                              <div style={{ width: 14, height: 14, borderRadius: '50%', border: '1.5px solid var(--color-border)' }} />
                            )}
                          </div>
                          <span style={{ flex: 1, color: 'var(--color-text-primary)' }}>
                            <FormattedMathText text={option.text} />
                          </span>
                          {isChosen && (
                            <Badge variant={isCorrectOpt ? "success" : "danger"}>Your Answer</Badge>
                          )}
                          {isCorrectOpt && !isChosen && (
                            <Badge variant="success">Correct Answer</Badge>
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
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-16)', marginBottom: 'var(--space-20)' }}>
                        {/* Overall Multi-part Performance Banner */}
                        <div
                          style={{
                            padding: 'var(--space-14) var(--space-18)',
                            borderRadius: 'var(--radius-lg)',
                            border: `1px solid ${(ans.score ?? 0) >= 0.7 ? 'rgba(16, 185, 129, 0.3)' : (ans.score ?? 0) >= 0.4 ? 'rgba(245, 158, 11, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                            background: (ans.score ?? 0) >= 0.7 ? 'rgba(16, 185, 129, 0.05)' : (ans.score ?? 0) >= 0.4 ? 'rgba(245, 158, 11, 0.05)' : 'rgba(239, 68, 68, 0.05)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: 'var(--space-8)'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-8)' }}>
                            <Sparkles size={18} color="var(--color-primary)" />
                            <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-text-primary)' }}>
                              Question Breakdown &amp; Scoring
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-10)' }}>
                            {totalMax > 0 && (
                              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-text-primary)' }}>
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
                          <div
                            style={{
                              padding: 'var(--space-12) var(--space-16)',
                              borderRadius: 'var(--radius-md)',
                              background: 'var(--color-surface)',
                              border: '1px solid var(--color-border)',
                              fontSize: '0.85rem',
                              color: 'var(--color-text-muted)',
                              lineHeight: 1.5
                            }}
                          >
                            <strong style={{ color: 'var(--color-text-primary)' }}>Overall Feedback: </strong>
                            <FormattedMathText text={ans.theoryFeedback || (ans as any).feedback} />
                          </div>
                        )}

                        {/* Sub-Parts Breakdown */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-14)' }}>
                          {subPartsList.map((sp: any, idx: number) => {
                            const hasMarks = typeof sp.marksAwarded === 'number';
                            const scorePct = hasMarks && sp.maxMarks > 0 ? (sp.marksAwarded! / sp.maxMarks) : 0;
                            const badgeVariant = scorePct >= 0.8 ? 'success' : scorePct >= 0.4 ? 'warning' : 'danger';

                            return (
                              <div
                                key={sp.id || idx}
                                style={{
                                  border: '1px solid var(--color-border)',
                                  borderRadius: 'var(--radius-lg)',
                                  background: 'var(--color-surface)',
                                  padding: 'var(--space-16)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 'var(--space-12)'
                                }}
                              >
                                {/* Sub-Part Header */}
                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-12)' }}>
                                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-8)', flex: 1 }}>
                                    <span
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        minWidth: 28,
                                        height: 24,
                                        padding: '0 8px',
                                        borderRadius: 'var(--radius-sm)',
                                        background: 'var(--color-primary-light, rgba(14, 107, 168, 0.12))',
                                        color: 'var(--color-primary)',
                                        fontWeight: 800,
                                        fontSize: '0.8rem',
                                        flexShrink: 0
                                      }}
                                    >
                                      {sp.label}
                                    </span>
                                    {sp.prompt && (
                                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-text-primary)', lineHeight: 1.5 }}>
                                        <FormattedMathText text={sp.prompt} />
                                      </div>
                                    )}
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-6)', flexShrink: 0 }}>
                                    {hasMarks ? (
                                      <Badge variant={badgeVariant}>
                                        {sp.marksAwarded} / {sp.maxMarks} marks
                                      </Badge>
                                    ) : (
                                      <Badge variant="neutral">{sp.maxMarks} marks</Badge>
                                    )}
                                    {scorePct < 1 && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => openAutopsyForQuestion(q, ans, sp)}
                                        style={{
                                          fontSize: '0.75rem',
                                          padding: '2px 8px',
                                          height: 'auto',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: 4,
                                          color: 'var(--color-danger)',
                                          borderColor: 'rgba(239, 68, 68, 0.3)'
                                        }}
                                      >
                                        <Brain size={12} />
                                        <span>Check Mistake</span>
                                      </Button>
                                    )}
                                  </div>
                                </div>

                                {/* Sub-Part Diagram if any */}
                                {sp.diagramUrl && (
                                  <div style={{ maxWidth: 450, margin: 'var(--space-4) 0' }}>
                                    <DiagramViewer src={sp.diagramUrl} caption={sp.diagramCaption} alt={`Diagram for part ${sp.label}`} />
                                  </div>
                                )}

                                {/* Submitted Answer */}
                                <div
                                  style={{
                                    padding: 'var(--space-12) var(--space-14)',
                                    borderRadius: 'var(--radius-md)',
                                    background: 'var(--color-surface-hover, rgba(0, 0, 0, 0.02))',
                                    border: '1px solid var(--color-border)',
                                    fontSize: '0.875rem'
                                  }}
                                >
                                  <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: 4 }}>
                                    Your Answer:
                                  </div>
                                  {sp.writtenAnswer ? (
                                    <div style={{ color: 'var(--color-text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                                      <FormattedMathText text={sp.writtenAnswer} />
                                    </div>
                                  ) : (
                                    <span style={{ color: 'var(--color-warning)', fontStyle: 'italic' }}>
                                      No response submitted for this part.
                                    </span>
                                  )}
                                </div>

                                {/* Granular Feedback & Criteria */}
                                {sp.feedback && (
                                  <div
                                    style={{
                                      padding: 'var(--space-12) var(--space-14)',
                                      borderRadius: 'var(--radius-md)',
                                      background: scorePct >= 0.7 ? 'rgba(16, 185, 129, 0.06)' : 'rgba(239, 68, 68, 0.06)',
                                      border: `1px solid ${scorePct >= 0.7 ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'}`,
                                      fontSize: '0.85rem'
                                    }}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: scorePct >= 0.7 ? 'var(--color-success)' : 'var(--color-danger)', marginBottom: 4 }}>
                                      <Sparkles size={14} /> Part Feedback
                                    </div>
                                    <div style={{ color: 'var(--color-text-primary)', lineHeight: 1.5 }}>
                                      <FormattedMathText text={sp.feedback} />
                                    </div>

                                    {sp.rubricCriteriaMet && sp.rubricCriteriaMet.length > 0 && (
                                      <div style={{ marginTop: 'var(--space-8)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                                        <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                                          What You Got Right:
                                        </span>
                                        {sp.rubricCriteriaMet.map((crit: string, cIdx: number) => (
                                          <div key={cIdx} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: 'var(--color-text-primary)' }}>
                                            <CheckCircle2 size={13} color="var(--color-success)" style={{ flexShrink: 0 }} />
                                            <span>{crit}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Model Answer Accordion */}
                                {sp.modelAnswer && (
                                  <details style={{ fontSize: '0.825rem' }}>
                                    <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--color-primary)', userSelect: 'none' }}>
                                      View Model Answer
                                    </summary>
                                    <div
                                      style={{
                                        marginTop: 'var(--space-8)',
                                        padding: 'var(--space-12)',
                                        borderRadius: 'var(--radius-md)',
                                        background: 'rgba(14, 107, 168, 0.05)',
                                        border: '1px solid rgba(14, 107, 168, 0.15)',
                                        color: 'var(--color-text-primary)',
                                        lineHeight: 1.6
                                      }}
                                    >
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

                  // Single-part theory question fallback
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-12)', marginBottom: 'var(--space-20)' }}>
                      {ans.writtenAnswer ? (
                        <div style={{ padding: 'var(--space-16)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-muted)', letterSpacing: '0.04em', display: 'block', marginBottom: 6 }}>
                            Your Submitted Answer
                          </span>
                          <div style={{ fontSize: '0.9rem', color: 'var(--color-text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                            <FormattedMathText text={ans.writtenAnswer} />
                          </div>
                        </div>
                      ) : (
                        <div style={{ padding: 'var(--space-14)', borderRadius: 'var(--radius-lg)', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', color: 'var(--color-warning)', fontSize: '0.85rem' }}>
                          No answer was submitted for this question.
                        </div>
                      )}

                      {ans.gradingStatus === 'GRADED' && (
                        <div 
                          style={{ 
                            padding: 'var(--space-16)', 
                            borderRadius: 'var(--radius-lg)', 
                            border: `1px solid ${(ans.score ?? 0) >= 0.7 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                            background: (ans.score ?? 0) >= 0.7 ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)'
                          }}
                        >
                          <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: (ans.score ?? 0) >= 0.7 ? 'var(--color-success)' : 'var(--color-danger)', marginBottom: 6 }}>
                            AI Evaluation Grade: {Math.round((ans.score ?? 0) * 100)}%
                          </div>
                          {(ans.theoryFeedback || (ans as any).feedback) && (
                            <div style={{ fontSize: '0.875rem', lineHeight: 1.6, color: 'var(--color-text-primary)' }}>
                              <FormattedMathText text={ans.theoryFeedback || (ans as any).feedback} />
                            </div>
                          )}
                        </div>
                      )}

                      {q.modelAnswer && (
                        <details style={{ fontSize: '0.825rem' }}>
                          <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--color-primary)', userSelect: 'none' }}>
                            View Model Answer
                          </summary>
                          <div
                            style={{
                              marginTop: 'var(--space-8)',
                              padding: 'var(--space-12)',
                              borderRadius: 'var(--radius-md)',
                              background: 'rgba(14, 107, 168, 0.05)',
                              border: '1px solid rgba(14, 107, 168, 0.15)',
                              color: 'var(--color-text-primary)',
                              lineHeight: 1.6
                            }}
                          >
                            <FormattedMathText text={q.modelAnswer} />
                          </div>
                        </details>
                      )}

                      {/* Single-part theory question fallback */}
                    </div>
                  );
                })()}

                {/* AI Explanation for MCQ */}
                {!isTheory && (
                  <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 'var(--space-16)' }}>
                    {ans.explanationStatus === 'READY' && ans.aiExplanation ? (
                      <div 
                        style={{ 
                          padding: 'var(--space-16)', 
                          borderRadius: 'var(--radius-lg)', 
                          background: 'var(--color-primary-light, rgba(14, 107, 168, 0.08))', 
                          border: '1px solid rgba(14, 107, 168, 0.2)' 
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--color-primary)', fontWeight: 700, fontSize: '0.85rem', marginBottom: 8 }}>
                          <Sparkles size={16} />
                          <span>AI Tutor Explanation</span>
                        </div>
                        <div style={{ fontSize: '0.875rem', lineHeight: 1.6, color: 'var(--color-text-primary)' }}>
                          <FormattedMathText text={ans.aiExplanation} />
                        </div>
                      </div>
                    ) : ans.explanationStatus === 'PENDING' || pendingExplanations.has(answerId) ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--color-text-muted)', fontSize: '0.85rem', padding: 'var(--space-12)' }}>
                        <Loader2 className="animate-spin" size={16} color="var(--color-primary)" />
                        Generating detailed AI explanation...
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-12)' }}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRequestExplanation(answerId)}
                        >
                          <Sparkles size={14} style={{ marginRight: 6 }} />
                          {ans.explanationStatus === 'FAILED' ? 'Retry AI Explanation' : 'Ask AI Tutor for Explanation'}
                        </Button>
                        {ans.explanationStatus === 'FAILED' && (
                          <span style={{ fontSize: '0.8rem', color: 'var(--color-danger)' }}>Generation failed. Please retry.</span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Single Help Panel */}
                {isHelpOpen && (
                  <div
                    style={{
                      marginTop: 'var(--space-20)',
                      padding: 'var(--space-16)',
                      borderRadius: 'var(--radius-lg)',
                      background: 'var(--color-surface)',
                      border: '1px solid rgba(14, 107, 168, 0.3)',
                      boxShadow: 'var(--shadow-sm)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-12)', flexWrap: 'wrap', gap: 'var(--space-8)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Sparkles size={16} color="var(--color-primary)" />
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-text-primary)' }}>
                          Question Help
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-8)' }}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openTutorForQuestion(q, ans)}
                          style={{
                            fontSize: '0.8rem',
                            padding: '4px 12px',
                            height: 'auto',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            borderColor: 'var(--color-primary)',
                            color: 'var(--color-primary)',
                            background: 'var(--color-primary-light, rgba(14, 107, 168, 0.08))',
                          }}
                        >
                          <Bot size={14} />
                          <span>Walk me through it</span>
                        </Button>
                        <button
                          type="button"
                          onClick={() => setIsHelpOpen(false)}
                          aria-label="Close help panel"
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--color-text-muted)',
                            cursor: 'pointer',
                            padding: 4,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 'var(--radius-sm)'
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Defaults to Explain Better content */}
                    <ExplainBetterWidget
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
              </div>
            );
          })()}

          {/* Pagination Controls */}
          {filteredIndices.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-12)', flexWrap: 'wrap' }}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage(filteredIndices[activeFilteredIdx - 1])}
                disabled={activeFilteredIdx <= 0}
              >
                <ChevronLeft size={16} style={{ marginRight: 4 }} /> Previous
              </Button>

              {/* Dot Indicators */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                {filteredIndices.map((origIdx, fIdx) => {
                  const isCur = origIdx === currentPage;
                  const item = questionsSummary[origIdx];
                  const ans = questions[origIdx];
                  const isCorrect = item?.correct ?? ans?.correct;
                  const isUnans = (item?.answered === false) || (!ans?.selectedAnswer && !ans?.writtenAnswer);
                  
                  let dotColor = 'var(--color-border)';
                  if (isCur) dotColor = 'var(--color-primary)';
                  else if (isCorrect) dotColor = 'var(--color-success, #10b981)';
                  else if (!isUnans) dotColor = 'var(--color-danger)';

                  return (
                    <button
                      type="button"
                      key={origIdx}
                      onClick={() => goToPage(origIdx)}
                      aria-label={`Jump to question ${origIdx + 1} (${fIdx + 1} of ${filteredIndices.length})`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: 36,
                        minHeight: 36,
                        padding: 0,
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: isCur ? 20 : 10,
                          height: 10,
                          borderRadius: 'var(--radius-full)',
                          background: dotColor,
                          display: 'block',
                          transition: 'all 0.2s',
                        }}
                      />
                    </button>
                  );
                })}
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => goToPage(filteredIndices[activeFilteredIdx + 1])}
                disabled={activeFilteredIdx >= filteredIndices.length - 1}
              >
                Next <ChevronRight size={16} style={{ marginLeft: 4 }} />
              </Button>
            </div>
          )}
        </div>

        {/* Secondary: Collapsible Detailed Breakdown Section */}
        <div style={{ marginTop: 'var(--space-32)' }}>
          <button
            type="button"
            aria-expanded={isBreakdownOpen}
            aria-controls="detailed-breakdown-content"
            onClick={() => setIsBreakdownOpen(prev => !prev)}
            style={{
              width: '100%',
              minHeight: 44,
              padding: 'var(--space-12) var(--space-16)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text-primary)',
              fontSize: '0.95rem',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'background 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-10)' }}>
              <TrendingUp size={18} color="var(--color-primary)" />
              <span>Detailed breakdown</span>
              <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--color-text-muted)' }}>
                (Metrics &amp; Cohort Radar)
              </span>
            </div>
            <ChevronDown
              size={18}
              style={{
                transform: isBreakdownOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s ease',
                color: 'var(--color-text-muted)'
              }}
            />
          </button>

          {isBreakdownOpen && (
            <div id="detailed-breakdown-content" style={{ marginTop: 'var(--space-16)', display: 'flex', flexDirection: 'column', gap: 'var(--space-20)' }}>
              {/* Summary Metric Tiles */}
              <div className="card" style={{ padding: 'var(--space-20)' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 var(--space-16)', color: 'var(--color-text-primary)' }}>
                  Session Performance Metrics
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 'var(--space-12)' }}>
                  <div style={{ padding: 'var(--space-12)', borderRadius: 'var(--radius-md)', background: 'var(--color-surface-hover, rgba(0, 0, 0, 0.03))', border: '1px solid var(--color-border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--color-text-muted)', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: 4 }}>
                      <Target size={14} /> Accuracy
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text-primary)' }}>
                      {accuracy}%
                    </div>
                  </div>

                  <div style={{ padding: 'var(--space-12)', borderRadius: 'var(--radius-md)', background: 'var(--color-surface-hover, rgba(0, 0, 0, 0.03))', border: '1px solid var(--color-border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--color-text-muted)', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: 4 }}>
                      <HelpCircle size={14} /> Answered
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text-primary)' }}>
                      {answeredCount} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--color-text-muted)' }}>/ {sessionData.totalQuestions || total}</span>
                    </div>
                  </div>

                  <div style={{ padding: 'var(--space-12)', borderRadius: 'var(--radius-md)', background: 'var(--color-surface-hover, rgba(0, 0, 0, 0.03))', border: '1px solid var(--color-border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--color-text-muted)', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: 4 }}>
                      <Timer size={14} /> Avg Speed
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text-primary)' }}>
                      {Math.max(1, Math.round(durationMs / 1000 / (answeredCount || 1)))}s <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--color-text-muted)' }}>/ q</span>
                    </div>
                  </div>

                  <div style={{ padding: 'var(--space-12)', borderRadius: 'var(--radius-md)', background: 'var(--color-surface-hover, rgba(0, 0, 0, 0.03))', border: '1px solid var(--color-border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: integrityScore >= 80 ? 'var(--color-success)' : 'var(--color-danger)', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: 4 }}>
                      <ShieldCheck size={14} /> Integrity
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: integrityScore >= 80 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                      {integrityScore}
                    </div>
                  </div>
                </div>
              </div>

              {/* Departmental Cohort Percentile & Competency Radar Benchmark */}
              <div>
                <CohortCompetencyRadar />
              </div>
            </div>
          )}
        </div>

        {/* Floating Return Button */}
        <div 
          style={{ 
            position: 'fixed', 
            bottom: 24, 
            left: '50%', 
            transform: 'translateX(-50%)', 
            zIndex: 40,
            boxShadow: 'var(--shadow-lg)' 
          }}
        >
          <Button
            variant="primary"
            onClick={() => navigate({ to: '/dashboard' })}
            style={{ borderRadius: 'var(--radius-full)', padding: '12px 28px', fontSize: '0.9rem' }}
          >
            Back to Dashboard <ArrowRight size={16} style={{ marginLeft: 8 }} />
          </Button>
        </div>

        {/* Interactive Socratic AI Tutor Drawer */}
        <SocraticTutorDrawer
          isOpen={isTutorOpen}
          onClose={() => setIsTutorOpen(false)}
          questionContext={tutorContext}
        />

        {/* Option C: AI Cognitive Autopsy (Mental Model Diagnostic) */}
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

