import * as React from 'react';
import { Card } from '../../../shared/components/Card';
import { Button } from '../../../shared/components/Button';
import { apiClient } from '../../../shared/api-client/client';
import { useNavigate } from '@tanstack/react-router';
import { Sparkles, Clock, CheckCircle2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export const DailyPlanCard: React.FC = () => {
  const [loading, setLoading] = React.useState(true);
  const [plan, setPlan] = React.useState<any>(null);
  const [checkedTasks, setCheckedTasks] = React.useState<Record<string, boolean>>({});
  const navigate = useNavigate();

  React.useEffect(() => {
    let mounted = true;
    apiClient.get('/study-plans/daily')
      .then((res: any) => {
        if (mounted && res?.data) {
          setPlan(res.data);
          const initialChecks: Record<string, boolean> = {};
          (res.data.checklist || []).forEach((t: any) => {
            if (t.completed) initialChecks[t.id] = true;
          });
          setCheckedTasks(initialChecks);
        }
      })
      .catch((err) => {
        console.warn('Failed to load daily study plan:', err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => { mounted = false; };
  }, []);

  const toggleTask = (id: string) => {
    setCheckedTasks((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      if (next[id]) {
        toast.success("Task completed! Keep up the momentum.");
      }
      return next;
    });
  };

  const handleStartPractice = () => {
    if (!plan?.recommendedSession) return;
    const { topicId, courseId, questionCount, mode } = plan.recommendedSession;
    // Launch practice session
    apiClient.post('/practice-sessions/start', {
      courseId,
      topicId: topicId || undefined,
      mode: mode || 'quick',
      totalQuestions: questionCount || 10,
    })
      .then((res: any) => {
        const sessionId = res?.data?._id || res?.data?.session?._id;
        if (sessionId) {
          navigate({ to: `/exam/${sessionId}` as any });
        }
      })
      .catch((err) => {
        toast.error(err?.response?.data?.message || 'Failed to start practice session');
      });
  };

  if (loading) {
    return (
      <Card className="p-5 animate-pulse">
        <div className="h-6 w-44 bg-surface-2 rounded mb-3" />
        <div className="h-16 bg-surface-1 rounded-xl mb-3" />
        <div className="space-y-2">
          <div className="h-4 bg-surface-2 rounded w-3/4" />
          <div className="h-4 bg-surface-2 rounded w-1/2" />
        </div>
      </Card>
    );
  }

  if (!plan) return null;

  const weakTopic = plan.weakTopic;
  const dueCardsCount = plan.dueReviewCardsCount || 0;
  const countdown = plan.countdown;

  return (
    <Card className="p-5 border border-primary-border bg-gradient-to-br from-surface-0 to-primary/5 rounded-2xl shadow-xs space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-primary/10 text-primary rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-text-primary text-base flex items-center gap-2">
              Daily Practice Plan
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                Daily Focus
              </span>
            </h3>
            <p className="text-xs text-text-secondary">Targeted concept reinforcement & spaced repetition recall</p>
          </div>
        </div>

        {countdown?.daysUntilExam !== null && countdown?.daysUntilExam !== undefined && (
          <div className="text-right">
            <span className="text-xs font-semibold text-text-primary block">
              {countdown.daysUntilExam === 0 ? 'Exam is Today!' : `${countdown.daysUntilExam} days to exam`}
            </span>
            <span className="text-[10px] text-text-tertiary capitalize">{countdown.mode} mode</span>
          </div>
        )}
      </div>

      {/* Weak Topic & Leitner Cards Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        {weakTopic && (
          <div className="p-3 bg-surface-0 border border-border rounded-xl">
            <div className="flex items-center justify-between text-xs text-text-tertiary mb-1">
              <span className="font-semibold uppercase tracking-wider text-[10px]">Priority Focus Topic</span>
              <span className="font-mono text-[11px] text-primary">Mastery {weakTopic.currentElo}</span>
            </div>
            <strong className="text-sm text-text-primary block truncate">{weakTopic.name}</strong>
          </div>
        )}

        <div className="p-3 bg-surface-0 border border-border rounded-xl flex items-center justify-between">
          <div>
            <span className="font-semibold uppercase tracking-wider text-[10px] text-text-tertiary block mb-1">
              Spaced Repetition
            </span>
            <strong className="text-sm text-text-primary">
              {dueCardsCount > 0 ? `${dueCardsCount} Flashcard${dueCardsCount > 1 ? 's' : ''} Due` : 'Deck Up to Date'}
            </strong>
          </div>
          {dueCardsCount > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate({ to: '/review-deck' as any })}
              className="text-xs"
            >
              Review
            </Button>
          )}
        </div>
      </div>

      {/* Daily Checklist */}
      <div className="space-y-2 pt-1">
        <h4 className="text-xs font-bold uppercase tracking-wider text-text-tertiary">Session Checklist</h4>
        <div className="space-y-1.5">
          {(plan.checklist || []).map((task: any) => {
            const isChecked = checkedTasks[task.id];
            return (
              <div
                key={task.id}
                onClick={() => toggleTask(task.id)}
                className={`flex items-start gap-3 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                  isChecked
                    ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-800 dark:text-emerald-300 line-through opacity-80'
                    : 'bg-surface-0 border-border text-text-secondary hover:border-primary-border'
                }`}
              >
                <div className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                  isChecked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-border'
                }`}>
                  {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                </div>
                <div className="flex-1">
                  <span className="font-semibold text-text-primary block">{task.title}</span>
                  <span className="text-[11px] text-text-tertiary">{task.description} ({task.durationMinutes} min)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Action Button */}
      <Button
        variant="primary"
        className="w-full text-xs font-bold py-2.5 flex items-center justify-center gap-2 shadow-sm"
        onClick={handleStartPractice}
      >
        <Sparkles className="w-4 h-4" />
        Start 10-Question Adaptive Drill Now
        <ArrowRight className="w-4 h-4 ml-1" />
      </Button>
    </Card>
  );
};
