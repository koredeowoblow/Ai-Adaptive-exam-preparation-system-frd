import * as React from 'react';
import { Layers, Brain, CheckCircle2, Award, Clock, ArrowRight } from 'lucide-react';
import { Button } from '../../../shared/components/Button';
import { StatTile } from '../../../shared/components/StatTile';
import { Card } from '../../../shared/components/Card';
import { SectionHeader } from '../../../shared/components/SectionHeader';
import type { ReviewDeckSummary } from '../../../types/reviewDeck.types';

interface LeitnerBoxOverviewProps {
  summary: ReviewDeckSummary;
  onStartReview: () => void;
  isLoading?: boolean;
}

const BOX_DETAILS = [
  {
    box: 1,
    name: 'Box 1',
    interval: '1 day',
    label: 'Fresh / Lapsed',
    desc: 'Daily reinforcement',
    badgeClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    barColor: 'bg-rose-500',
  },
  {
    box: 2,
    name: 'Box 2',
    interval: '3 days',
    label: 'Developing',
    desc: '3-day verification',
    badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    barColor: 'bg-amber-500',
  },
  {
    box: 3,
    name: 'Box 3',
    interval: '7 days',
    label: 'Familiar',
    desc: 'Weekly encoding',
    badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
    barColor: 'bg-blue-500',
  },
  {
    box: 4,
    name: 'Box 4',
    interval: '14 days',
    label: 'Proficient',
    desc: 'Bi-weekly recall',
    badgeClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    barColor: 'bg-indigo-500',
  },
  {
    box: 5,
    name: 'Box 5',
    interval: '30 days',
    label: 'Mastered',
    desc: 'Monthly check',
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    barColor: 'bg-emerald-500',
  },
];

export const LeitnerBoxOverview: React.FC<LeitnerBoxOverviewProps> = React.memo(({
  summary,
  onStartReview,
  isLoading,
}) => {
  const total = Math.max(1, summary.totalCards);

  return (
    <div className="space-y-6">

      {/* ── Compact 4-Stat Strip ── */}
      <div className="stat-grid">
        <StatTile
          label="Due for Review"
          value={summary.dueToday}
          sub={summary.dueToday > 0 ? "Ready to review now" : "All caught up today"}
          icon={<Clock size={16} className={summary.dueToday > 0 ? "text-primary" : ""} />}
        />
        <StatTile
          label="Total in Deck"
          value={summary.totalCards}
          sub="Across 5 Leitner boxes"
          icon={<Layers size={16} />}
        />
        <StatTile
          label="Retention Rate"
          value={`${summary.retentionRate}%`}
          progress={summary.retentionRate}
          sub="Successful recall score"
          icon={<CheckCircle2 size={16} className="text-success" />}
        />
        <StatTile
          label="Mastered (Box 5)"
          value={summary.boxes.box5}
          sub={`${Math.round(((summary.boxes.box5 || 0) / total) * 100)}% of total cards`}
          icon={<Award size={16} className="text-warning" />}
        />
      </div>

      {/* ── Focused CTA Card ── */}
      <div className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-1 transition-all hover:border-border-hover">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
              <Brain size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-sm font-semibold text-text-primary truncate">
                  {summary.dueToday > 0
                    ? `Ready to review ${summary.dueToday} ${summary.dueToday === 1 ? 'card' : 'cards'}`
                    : 'You are completely caught up!'}
                </span>
                {summary.dueToday > 0 && (
                  <span className="text-[11px] font-semibold text-primary bg-primary-light px-2 py-0.2 rounded-full">
                    Due now
                  </span>
                )}
              </div>
              <p className="text-xs text-text-secondary m-0 truncate">
                {summary.dueToday > 0
                  ? "Reinforce memory intervals before forgetting curves set in."
                  : "Great work! Any questions missed in future sessions will automatically queue here."}
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center">
            <Button
              variant="primary"
              size="md"
              onClick={onStartReview}
              disabled={summary.dueToday === 0 || isLoading}
              className="w-full sm:w-auto shadow-xs"
            >
              <span>{summary.dueToday > 0 ? `Review Due Cards (${summary.dueToday})` : 'All Caught Up'}</span>
              <ArrowRight size={14} className="ml-1.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* ── Horizontal 5-Column Leitner Pipeline ── */}
      <Card compact className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <SectionHeader
            icon={<Layers size={16} />}
            title="Leitner Spaced Repetition Pipeline"
            description="Cards advance to longer intervals upon correct recall, and reset to Box 1 on error."
            className="mb-0"
          />
          <span className="text-xs font-semibold text-text-secondary tabular-nums">
            {summary.totalCards} cards total
          </span>
        </div>

        {/* Single Combined Horizontal Progress Bar Showing Distribution */}
        <div className="w-full bg-surface-raised h-2.5 rounded-full overflow-hidden flex border border-border/60">
          {BOX_DETAILS.map((boxInfo) => {
            const count = summary.boxes[`box${boxInfo.box}` as keyof typeof summary.boxes] || 0;
            const pct = (count / total) * 100;
            if (pct <= 0) return null;
            return (
              <div
                key={boxInfo.box}
                title={`${boxInfo.name}: ${count} cards (${Math.round(pct)}%)`}
                className={`h-full transition-all duration-300 ${boxInfo.barColor}`}
                style={{ width: `${pct}%` }}
              />
            );
          })}
        </div>

        {/* 5-Column Pipeline Cards (Visible without scrolling) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
          {BOX_DETAILS.map((boxInfo) => {
            const count = summary.boxes[`box${boxInfo.box}` as keyof typeof summary.boxes] || 0;
            const pct = Math.round((count / total) * 100);

            return (
              <div
                key={boxInfo.box}
                className="rounded-lg border border-border/80 bg-surface-raised/40 p-3 flex flex-col justify-between hover:bg-surface-raised transition-colors group"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-text-primary">
                      {boxInfo.name}
                    </span>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${boxInfo.badgeClass}`}>
                      {boxInfo.interval}
                    </span>
                  </div>

                  <p className="text-[11px] font-medium text-text-muted m-0 truncate">
                    {boxInfo.label}
                  </p>
                </div>

                <div className="pt-3 mt-2 border-t border-border/50 flex items-baseline justify-between">
                  <span className="text-lg font-bold tabular-nums text-text-primary">
                    {count}
                  </span>
                  <span className="text-[11px] text-text-muted tabular-nums">
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

    </div>
  );
});

LeitnerBoxOverview.displayName = 'LeitnerBoxOverview';
