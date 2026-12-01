import * as React from 'react';
import { Card } from '../../../shared/components/Card';
import { Button } from '../../../shared/components/Button';
import { apiClient } from '../../../shared/api-client/client';
import { Target, TrendingUp, Edit2, Check, X } from 'lucide-react';
import { toast } from 'sonner';

export const TargetScoreCard: React.FC = () => {
  const [loading, setLoading] = React.useState(true);
  const [data, setData] = React.useState<any>(null);
  const [isEditing, setIsEditing] = React.useState(false);
  const [newTarget, setNewTarget] = React.useState(75);
  const [newGrade, setNewGrade] = React.useState('A');
  const [saving, setSaving] = React.useState(false);

  const fetchProgress = React.useCallback(() => {
    apiClient.get('/students/target-progress')
      .then((res: any) => {
        if (res?.data) {
          setData(res.data);
          setNewTarget(res.data.targetScore || 75);
          setNewGrade(res.data.targetGrade || 'A');
        }
      })
      .catch((err: any) => {
        console.warn('Failed to load target progress:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  React.useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  const handleSaveTarget = async () => {
    setSaving(true);
    try {
      await apiClient.put('/students/target-score', {
        targetScore: Number(newTarget),
        targetGrade: newGrade,
      });
      toast.success('Target score updated successfully');
      setIsEditing(false);
      fetchProgress();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update target score');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card className="p-5 animate-pulse">
        <div className="h-6 w-36 bg-surface-2 rounded mb-3" />
        <div className="h-12 bg-surface-1 rounded-xl mb-3" />
        <div className="h-4 bg-surface-2 rounded w-2/3" />
      </Card>
    );
  }

  if (!data) return null;

  const { targetScore, currentScore, marksRemaining, targetReached, recommendation } = data;
  const progressPercent = targetScore > 0 ? Math.min(100, Math.round((currentScore / targetScore) * 100)) : 0;

  return (
    <Card className="p-5 border border-border rounded-2xl shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-emerald-500/10 text-emerald-600 rounded-xl">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-text-primary text-base flex items-center gap-2">
              Target Score Goal
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                Grade {data.targetGrade || 'A'}
              </span>
            </h3>
            <p className="text-xs text-text-secondary">Predicted exam score trajectory</p>
          </div>
        </div>

        {!isEditing ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setIsEditing(true)}
            className="text-xs text-text-tertiary hover:text-text-primary flex items-center gap-1"
          >
            <Edit2 className="w-3.5 h-3.5" />
            Set Target
          </Button>
        ) : (
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsEditing(false)}
              className="p-1 h-7 w-7 text-text-tertiary"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={handleSaveTarget}
              disabled={saving}
              className="p-1 h-7 w-7"
            >
              <Check className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}
      </div>

      {isEditing ? (
        <div className="p-3 bg-surface-1 rounded-xl space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="text-xs font-semibold text-text-secondary block mb-1">Target Score (0-100%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={newTarget}
                onChange={(e) => setNewTarget(Number(e.target.value))}
                className="w-full text-sm font-semibold p-2 border border-border rounded-lg bg-surface-0"
              />
            </div>
            <div className="w-28">
              <label className="text-xs font-semibold text-text-secondary block mb-1">Target Grade</label>
              <select
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value)}
                className="w-full text-sm font-semibold p-2 border border-border rounded-lg bg-surface-0"
              >
                <option value="A">A (70-100)</option>
                <option value="B">B (60-69)</option>
                <option value="C">C (50-59)</option>
                <option value="D">D (45-49)</option>
              </select>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Score Stats Bar */}
          <div className="flex items-baseline justify-between pt-1">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-text-primary">{Math.round(currentScore)}%</span>
              <span className="text-xs text-text-tertiary">/ {targetScore}% target</span>
            </div>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              targetReached ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30' : 'bg-primary/10 text-primary border border-primary-border'
            }`}>
              {targetReached ? 'Goal Achieved!' : `${Math.round(marksRemaining)} marks to goal`}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-surface-2 h-2.5 rounded-full overflow-hidden border border-border">
            <div
              className="bg-gradient-to-r from-primary to-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Recommendation */}
          <div className="p-3 bg-surface-1 rounded-xl text-xs text-text-secondary flex items-start gap-2">
            <TrendingUp className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="leading-relaxed">{recommendation}</p>
          </div>
        </>
      )}
    </Card>
  );
};
