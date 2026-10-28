import * as React from 'react';
import { createLazyFileRoute, useNavigate } from '@tanstack/react-router';
import { useSessions } from '../../features/practice-session/hooks/usePractice';
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle';
import { AppLayout } from '../../shared/components/layout/AppLayout';
import { Skeleton } from '../../shared/components/Skeleton';
import { ErrorState } from '../../shared/components/ErrorState';
import { EmptyState } from '../../shared/components/EmptyState';
import { Button } from '../../shared/components/Button';
import { Card } from '../../shared/components/Card';
import { StatTile } from '../../shared/components/StatTile';
import { SegmentedControl } from '../../shared/components/SegmentedControl';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { PageHeader } from '../../shared/components/PageHeader';
import { 
  ChevronRight, 
  Play, 
  Trash2, 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  BookOpen,
  RotateCcw,
  Loader2,
  CheckCircle2,
  ListOrdered,
} from 'lucide-react';
import type { PracticeSession } from '../../types/practice.types';
import { practiceApi } from '../../features/practice-session/api/practice.api';

export const Route = createLazyFileRoute('/practice/history')({
  component: HistoryRoute,
});

function formatDate(dateStr: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(dateStr));
}

function groupSessionsByPeriod(sessions: PracticeSession[]) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const oneWeekAgo = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const thisWeek: PracticeSession[] = [];
  const earlier: PracticeSession[] = [];

  for (const session of sessions) {
    const sessionTime = new Date(session.startedAt).getTime();
    if (sessionTime >= oneWeekAgo) {
      thisWeek.push(session);
    } else {
      earlier.push(session);
    }
  }

  const groups: { label: string; items: PracticeSession[] }[] = [];
  if (thisWeek.length > 0) groups.push({ label: 'This week', items: thisWeek });
  if (earlier.length > 0) groups.push({ label: 'Earlier', items: earlier });

  return groups;
}

function HistoryRoute() {
  useDocumentTitle('Session History - EduAdapt');
  const navigate = useNavigate();

  const { data: responseData, isLoading, error, refetch } = useSessions({ limit: 50 });
  const [modeFilter, setModeFilter] = React.useState<'all' | 'quick' | 'mock'>('all');
  
  const isStartingRef = React.useRef(false);
  const [discardSession, setDiscardSession] = React.useState<PracticeSession | null>(null);
  const [discardedIds, setDiscardedIds] = React.useState<Set<string>>(new Set());
  const [retryingSessionId, setRetryingSessionId] = React.useState<string | null>(null);

  const handleRetryGrading = async (sessionId: string) => {
    try {
      setRetryingSessionId(sessionId);
      await practiceApi.retrySession(sessionId);
      await refetch();
    } catch (err: any) {
      console.error('Failed to retry grading:', err);
    } finally {
      setRetryingSessionId(null);
    }
  };

  const rawSessions: PracticeSession[] = responseData?.sessions || [];
  const sessions = React.useMemo(() => {
    return rawSessions.filter((s: PracticeSession) => !discardedIds.has(s._id));
  }, [rawSessions, discardedIds]);

  const completedSessions = React.useMemo(() => {
    return sessions.filter((s: PracticeSession) => s.status === 'completed');
  }, [sessions]);

  const inProgressSessions = React.useMemo(() => {
    return sessions.filter((s: PracticeSession) => s.status === 'active');
  }, [sessions]);

  const totalSessions = sessions.length;
  const totalAnswered = React.useMemo(() => {
    return sessions.reduce((acc: number, s: PracticeSession) => acc + (s.questionsAnswered || 0), 0);
  }, [sessions]);

  const avgScore = React.useMemo(() => {
    if (completedSessions.length === 0) return null;
    const total = completedSessions.reduce((acc: number, s: PracticeSession) => acc + (s.score || 0), 0);
    return Math.round(total / completedSessions.length);
  }, [completedSessions]);

  const scoreTrend = React.useMemo<'up' | 'down' | 'neutral' | null>(() => {
    if (completedSessions.length < 4) return null;
    const mid = Math.floor(completedSessions.length / 2);
    const recent = completedSessions.slice(0, mid);
    const older = completedSessions.slice(mid);
    
    const recentAvg = recent.reduce((a, s) => a + (s.score || 0), 0) / recent.length;
    const olderAvg = older.reduce((a, s) => a + (s.score || 0), 0) / older.length;
    
    const diff = recentAvg - olderAvg;
    if (diff >= 3) return 'up';
    if (diff <= -3) return 'down';
    return 'neutral';
  }, [completedSessions]);

  const quickSessionsCount = React.useMemo(() => {
    return sessions.filter((s) => s.mode === 'quick' || s.mode === 'adaptive' || ((s.totalQuestions || 0) < 40 && s.mode !== 'mock')).length;
  }, [sessions]);

  const mockSessionsCount = React.useMemo(() => {
    return sessions.filter((s) => s.mode === 'mock' || s.mode === 'exam' || s.mode === 'mock_exam' || (s.totalQuestions || 0) >= 40).length;
  }, [sessions]);

  const filteredSessions = React.useMemo(() => {
    if (modeFilter === 'quick') {
      return sessions.filter((s: PracticeSession) => s.mode === 'quick' || s.mode === 'adaptive' || ((s.totalQuestions || 0) < 40 && s.mode !== 'mock'));
    }
    if (modeFilter === 'mock') {
      return sessions.filter((s: PracticeSession) => s.mode === 'mock' || s.mode === 'exam' || s.mode === 'mock_exam' || (s.totalQuestions || 0) >= 40);
    }
    return sessions;
  }, [sessions, modeFilter]);

  const groupedSessions = React.useMemo(() => {
    return groupSessionsByPeriod(filteredSessions);
  }, [filteredSessions]);

  const handleResume = React.useCallback((session: PracticeSession) => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;
    const isMock = session.mode === 'mock' || session.mode === 'exam' || session.mode === 'mock_exam';
    const targetRoute = isMock ? `/exam/${session._id}` : `/practice/${session._id}`;
    navigate({ to: targetRoute });
  }, [navigate]);

  const handleReview = React.useCallback((sessionId: string) => {
    navigate({ to: '/practice/$sessionId/review', params: { sessionId } });
  }, [navigate]);

  const handleConfirmDiscard = React.useCallback(() => {
    if (!discardSession) return;
    try {
      localStorage.removeItem(`exam_answers_${discardSession._id}`);
      sessionStorage.removeItem(`exam_started_${discardSession._id}`);
    } catch {
      // Ignore local storage error
    }
    setDiscardedIds(prev => new Set(prev).add(discardSession._id));
    setDiscardSession(null);
  }, [discardSession]);

  return (
    <AppLayout userName="Student">
      <div className="w-full max-w-[1440px] mx-auto space-y-6">
        
        {/* Page Header */}
        <PageHeader
          eyebrow="Practice Records"
          title="Session History"
          description="Detailed breakdown of past mock examinations, adaptive practice sessions, and question scores."
          actions={
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate({ to: '/exam-prep' })}
            >
              Start New Session
            </Button>
          }
        />

        {isLoading ? (
          <div className="space-y-4">
            <div className="stat-grid">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
            <Card className="space-y-3">
              <Skeleton className="h-9 w-64 rounded-lg" />
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-14 rounded-lg" />
              ))}
            </Card>
          </div>
        ) : error ? (
          <div className="py-12">
            <ErrorState
              message={(error as any)?.response?.data?.message || 'Failed to load session history. Please check your connection.'}
              onRetry={() => refetch()}
            />
          </div>
        ) : sessions.length === 0 ? (
          <Card className="py-12 text-center">
            <EmptyState
              icon={<BookOpen size={28} className="text-text-muted" />}
              title="No Practice Sessions Logged"
              description="Start an adaptive practice session or mock exam to begin tracking your answers and calibration score."
              actionLabel="Launch Practice"
              onAction={() => navigate({ to: '/exam-prep' })}
            />
          </Card>
        ) : (
          <div className="space-y-6">
            
            {/* ── Compact 3-Stat Strip ── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <StatTile
                label="Average Score"
                value={avgScore !== null ? `${avgScore}%` : '—'}
                progress={avgScore ?? 0}
                sub={
                  scoreTrend === 'up' ? (
                    <span className="text-success flex items-center gap-1 font-medium">
                      <TrendingUp size={12} /> Improving trajectory
                    </span>
                  ) : scoreTrend === 'down' ? (
                    <span className="text-danger flex items-center gap-1 font-medium">
                      <TrendingDown size={12} /> Needs reinforcement
                    </span>
                  ) : (
                    "Across all completed runs"
                  )
                }
                icon={<CheckCircle2 size={16} className="text-success" />}
              />

              <StatTile
                label="Questions Answered"
                value={totalAnswered}
                sub="Total items attempted"
                icon={<ListOrdered size={16} />}
              />

              <StatTile
                label="Total Sessions"
                value={totalSessions}
                sub={`${completedSessions.length} completed • ${inProgressSessions.length} active`}
                icon={<Clock size={16} />}
              />
            </div>

            {/* ── Main History Card with Segmented Filter ── */}
            <Card compact className="space-y-5">
              
              {/* Filter Tabs via SegmentedControl */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/70">
                <SegmentedControl<'all' | 'quick' | 'mock'>
                  value={modeFilter}
                  onChange={setModeFilter}
                  options={[
                    { value: 'all', label: 'All Sessions', count: sessions.length },
                    { value: 'quick', label: 'Quick Practice', count: quickSessionsCount },
                    { value: 'mock', label: 'Mock Exams', count: mockSessionsCount },
                  ]}
                />

                <span className="text-xs text-text-muted tabular-nums">
                  Showing {filteredSessions.length} sessions
                </span>
              </div>

              {/* Grouped Lists (This week / Earlier) */}
              {groupedSessions.length === 0 ? (
                <div className="py-8 text-center text-xs text-text-secondary">
                  No sessions match the selected filter.
                </div>
              ) : (
                <div className="space-y-6">
                  {groupedSessions.map((group) => (
                    <div key={group.label} className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted px-1 m-0">
                        {group.label}
                      </h3>

                      <div className="divide-y divide-border/60 rounded-xl border border-border bg-surface overflow-hidden">
                        {group.items.map((session) => {
                          const isMock = session.mode === 'mock' || session.mode === 'exam' || session.mode === 'mock_exam' || (session.totalQuestions || 0) >= 40;
                          const isCompleted = session.status === 'completed';
                          const isFailed = session.status === 'FAILED';
                          const isInProgress = session.status === 'active';
                          const isPendingGrading = session.status === 'PENDING_GRADING' || (session as any).isGradingPending === true;

                          const courseObj = typeof session.courseId === 'object' ? session.courseId : null;
                          const courseCode = courseObj?.code || session.courseCode || '';
                          const courseTitle = courseObj?.title || courseObj?.name || (courseCode ? 'Course Assessment' : 'General Practice');

                          const totalQ = session.totalQuestions || 1;
                          const answeredQ = session.questionsAnswered > 0
                            ? session.questionsAnswered
                            : (session.questionsServed?.filter((q: any) => q.selectedAnswer !== undefined || q.writtenAnswer !== undefined).length || 0);

                          const score = session.score !== undefined && session.score !== null ? Math.round(session.score) : null;
                          const scoreColor = score === null ? '' : score >= 70 ? 'bg-success' : score >= 40 ? 'bg-warning' : 'bg-danger';

                          return (
                            <div
                              key={session._id}
                              className="p-3.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-raised/40 transition-colors"
                            >
                              {/* Left: Title + Code + Type chip + Date */}
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  {courseCode && (
                                    <span className="font-mono text-xs font-semibold px-1.5 py-0.2 rounded bg-surface-raised text-text-primary border border-border">
                                      {courseCode}
                                    </span>
                                  )}
                                  <span className="text-sm font-semibold text-text-primary truncate">
                                    {courseTitle}
                                  </span>

                                  <span className={`text-[11px] font-medium px-2 py-0.2 rounded-full border ${
                                    isMock
                                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                      : 'bg-primary-light text-primary border-primary/20'
                                  }`}>
                                    {isMock ? 'Mock Exam' : 'Adaptive'}
                                  </span>

                                  {isInProgress && (
                                    <span className="text-[11px] font-semibold text-warning bg-warning-light px-2 py-0.2 rounded-full border border-warning/20">
                                      In Progress
                                    </span>
                                  )}
                                  {isPendingGrading && (
                                    <span className="text-[11px] font-semibold text-warning bg-warning-light px-2 py-0.2 rounded-full border border-warning/20 inline-flex items-center gap-1">
                                      <Loader2 size={10} className="animate-spin" /> Grading
                                    </span>
                                  )}
                                  {isFailed && (
                                    <span className="text-[11px] font-semibold text-danger bg-danger-light px-2 py-0.2 rounded-full border border-danger/20">
                                      Failed
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 text-xs text-text-muted">
                                  <span>{formatDate(session.startedAt)}</span>
                                  <span>•</span>
                                  <span>{answeredQ} of {totalQ} questions</span>
                                </div>
                              </div>

                              {/* Center: Mini Colored Progress Bar & Score */}
                              <div className="flex items-center gap-3 shrink-0 sm:min-w-44 justify-between sm:justify-end">
                                {isCompleted && score !== null && (
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-20 sm:w-24 h-1.5 bg-surface-raised rounded-full overflow-hidden border border-border/50">
                                      <div
                                        className={`h-full rounded-full ${scoreColor}`}
                                        style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                                      />
                                    </div>
                                    <span className="text-sm font-bold tabular-nums text-text-primary min-w-[36px] text-right">
                                      {score}%
                                    </span>
                                  </div>
                                )}

                                {/* Right: Ghost Actions */}
                                <div className="flex items-center gap-1.5">
                                  {isCompleted && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleReview(session._id)}
                                      className="text-xs h-7 px-2.5 text-primary hover:bg-primary-light"
                                    >
                                      <span>Review</span>
                                      <ChevronRight size={13} className="ml-1" />
                                    </Button>
                                  )}

                                  {isInProgress && (
                                    <>
                                      <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={() => handleResume(session)}
                                        className="text-xs h-7 px-2.5"
                                      >
                                        <Play size={11} className="mr-1" /> Resume
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setDiscardSession(session)}
                                        className="text-xs h-7 px-2 text-text-muted hover:text-danger"
                                      >
                                        <Trash2 size={12} />
                                      </Button>
                                    </>
                                  )}

                                  {isFailed && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleRetryGrading(session._id)}
                                      disabled={retryingSessionId === session._id}
                                      className="text-xs h-7 px-2"
                                    >
                                      <RotateCcw size={12} className={retryingSessionId === session._id ? 'animate-spin' : ''} />
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

          </div>
        )}

        {/* Discard In-Progress Session Dialog */}
        <ConfirmDialog
          isOpen={!!discardSession}
          title="Discard In-Progress Session?"
          message="Discarding this in-progress session will abandon your current answers, elapsed timer, and question progress. This action cannot be undone."
          confirmText="Discard Session"
          cancelText="Keep Session"
          onConfirm={handleConfirmDiscard}
          onCancel={() => setDiscardSession(null)}
        />
      </div>
    </AppLayout>
  );
}
