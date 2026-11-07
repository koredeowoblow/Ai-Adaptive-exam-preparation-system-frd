import * as React from 'react';
import { createLazyFileRoute, useNavigate } from '@tanstack/react-router';
import { practiceApi } from '../features/practice-session/api/practice.api';
import { AppLayout } from '../shared/components/layout/AppLayout';
import { Card } from '../shared/components/Card';
import { Button } from '../shared/components/Button';
import { Skeleton } from '../shared/components/Skeleton';
import { ErrorState } from '../shared/components/ErrorState';
import { useTopbar } from '../shared/context/TopbarContext';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { ArrowLeft, Compass } from 'lucide-react';

export const Route = createLazyFileRoute('/practice_/$sessionId/decision-log')({
  component: PracticeDecisionLogRoute,
});

function PracticeDecisionLogRoute() {
  useDocumentTitle('Adaptive Selection Decision Log - EduAdapt');
  const { sessionId } = Route.useParams() as any;
  const navigate = useNavigate();

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [logData, setLogData] = React.useState<any>(null);

  useTopbar({
    title: 'Adaptive Decision Log',
    breadcrumbs: [
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'Session Review', to: `/practice/${sessionId}/review` as any },
      { label: 'Decision Log' },
    ],
  });

  React.useEffect(() => {
    let mounted = true;
    practiceApi
      .getSessionDecisionLog(sessionId)
      .then((res: any) => {
        if (mounted && res?.data) {
          setLogData(res.data);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err?.response?.data?.message || 'Failed to load adaptive decision logs.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [sessionId]);

  if (loading) {
    return (
      <AppLayout>
        <div className="max-w-6xl mx-auto space-y-6 p-6 animate-pulse">
          <Skeleton className="h-10 w-64 rounded-lg" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </AppLayout>
    );
  }

  if (error || !logData) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto p-6">
          <ErrorState message={error || 'Decision logs not available for this session.'} />
          <div className="mt-4 text-center">
            <Button variant="outline" onClick={() => navigate({ to: `/practice/${sessionId}/review` as any })}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Review
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const { strategy, totalDecisions, bucketBreakdown, auditHighlights, decisions } = logData;

  const getBucketColor = (bucket: string) => {
    switch (bucket) {
      case 'optimal':
        return 'bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-500/30';
      case 'above':
        return 'bg-purple-500/10 dark:bg-purple-950/40 text-purple-800 dark:text-purple-300 border-purple-500/30';
      case 'explore':
        return 'bg-blue-500/10 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border-blue-500/30';
      case 'confidence_builder':
        return 'bg-amber-500/10 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border-amber-500/30';
      case 'leitner_review':
        return 'bg-indigo-500/10 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border-indigo-500/30';
      default:
        return 'bg-slate-500/10 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-500/30';
    }
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6 p-4 sm:p-6">
        {/* Header with Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate({ to: `/practice/${sessionId}/review` as any })}
                className="text-xs p-1 text-text-tertiary hover:text-text-primary"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back to Review
              </Button>
              <span className="text-xs text-text-tertiary">•</span>
              <span className="text-xs font-mono text-primary uppercase font-bold tracking-wider">
                Adaptive Journey
              </span>
            </div>
            <h1 className="text-2xl font-black text-text-primary flex items-center gap-2">
              Adaptive Question Selection Rationale
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary">
              See exactly why each question was chosen to match your current mastery level and optimize retention in session{' '}
              <span className="font-mono font-medium">{sessionId.slice(-8)}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-surface-2 text-text-secondary border border-border">
              Engine Mode: <strong className="text-text-primary uppercase">{strategy}</strong>
            </span>
          </div>
        </div>

        {/* Audit Metrics Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="p-4 border border-border rounded-2xl">
            <span className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider block mb-1">
              Total Questions
            </span>
            <span className="text-2xl font-black text-text-primary">{totalDecisions}</span>
          </Card>

          <Card className="p-4 border border-border rounded-2xl">
            <span className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider block mb-1">
              Target Challenge (70% Target)
            </span>
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {bucketBreakdown?.optimal || 0}
            </span>
          </Card>

          <Card className="p-4 border border-border rounded-2xl">
            <span className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider block mb-1">
              Confidence Boosters
            </span>
            <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
              {auditHighlights?.confidenceBuildersTriggered || 0}
            </span>
          </Card>

          <Card className="p-4 border border-border rounded-2xl">
            <span className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider block mb-1">
              Topic Rotations (Anti-Fatigue)
            </span>
            <span className="text-2xl font-black text-blue-600 dark:text-blue-400">
              {auditHighlights?.rotationGuardInterventions || 0}
            </span>
          </Card>
        </div>

        {/* Detailed Decision Trace */}
        <Card className="p-6 border border-border rounded-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-bold text-base text-text-primary flex items-center gap-2">
              <Compass className="w-4 h-4 text-primary" />
              Chronological Question Selection Sequence
            </h3>
            <span className="text-xs text-text-tertiary">{decisions?.length || 0} items evaluated</span>
          </div>

          <div className="space-y-3">
            {(decisions || []).map((d: any) => (
              <div
                key={d.step}
                className="p-4 bg-surface-0 border border-border rounded-xl space-y-2.5 hover:border-primary/40 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                      {d.step}
                    </span>
                    <strong className="text-sm text-text-primary font-semibold">{d.topicName}</strong>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getBucketColor(
                        d.bucket
                      )}`}
                    >
                      {d.bucket.replace('_', ' ')}
                    </span>
                    {(d.flags || []).map((f: string) => (
                      <span
                        key={f}
                        className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-2 text-text-tertiary border border-border"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Question preview */}
                <p className="text-xs text-text-secondary line-clamp-2 italic">
                  "{d.questionText}"
                </p>

                {/* Metrics & Rationale */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                  <div className="p-2 bg-surface-1 rounded-lg">
                    <span className="text-[10px] text-text-tertiary uppercase block">Your Mastery Level</span>
                    <strong className="font-mono text-text-primary">{Math.round(d.studentElo)}</strong>
                  </div>
                  <div className="p-2 bg-surface-1 rounded-lg">
                    <span className="text-[10px] text-text-tertiary uppercase block">Target Challenge</span>
                    <strong className="font-mono text-primary">{Math.round(d.targetElo)}</strong>
                  </div>
                  <div className="p-2 bg-surface-1 rounded-lg">
                    <span className="text-[10px] text-text-tertiary uppercase block">Question Challenge</span>
                    <strong className="font-mono text-text-primary">{Math.round(d.questionElo)}</strong>
                  </div>
                </div>

                {/* Selection Rationale */}
                <div className="p-2.5 bg-primary/5 border-l-2 border-primary rounded-r-lg text-xs text-text-secondary">
                  <strong className="text-[10px] text-primary uppercase block font-bold mb-0.5">
                    Why you received this question:
                  </strong>
                  <span>{d.reason}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
