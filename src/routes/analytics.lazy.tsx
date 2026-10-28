import * as React from 'react';
import { createLazyFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { AppLayout } from '../shared/components/layout/AppLayout';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { PageHeader } from '../shared/components/PageHeader';
import { SectionHeader } from '../shared/components/SectionHeader';
import { StatTile } from '../shared/components/StatTile';
import { Card } from '../shared/components/Card';
import { Button } from '../shared/components/Button';
import { SegmentedControl } from '../shared/components/SegmentedControl';
import { Skeleton } from '../shared/components/Skeleton';
import { ErrorState } from '../shared/components/ErrorState';
import { 
  ChevronDown, 
  ChevronUp, 
  BookOpen, 
  Clock, 
  Target, 
  TrendingUp, 
  Flame, 
  Lock, 
  Sparkles, 
  ArrowRight,
  CheckCircle2,
  Brain,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
} from 'recharts';

import { useStudentAnalytics } from '../features/analytics/hooks/useAnalytics';
import { CohortCompetencyRadar } from '../features/analytics/components/CohortCompetencyRadar';
import { CustomTooltip } from '../features/analytics/components/CustomTooltip';
import { ProgressRing } from '../features/analytics/components/ProgressRing';

export const Route = createLazyFileRoute('/analytics')({
  component: AnalyticsRoute,
});

// Derive real subject performance data from API
const deriveSubjectData = (apiData: any) => {
  const subjectPerformance = apiData?.subjectPerformance || [];
  return subjectPerformance.map((sp: any) => ({
    ...sp,
    comparativeBadge: (sp.avg ?? sp.averageScore ?? 0) > 75 ? 'Strongest' : 'Needs Focus',
    topicBreakdown: sp.topicBreakdown || [],
  }));
};

function AnalyticsRoute() {
  useDocumentTitle('Analytics - EduAdapt');
  const navigate = useNavigate();

  const { data, isLoading, error } = useStudentAnalytics();
  const [chartView, setChartView] = React.useState<'score' | 'frequency'>('score');
  const [expandedSubject, setExpandedSubject] = React.useState<string | null>(null);

  const numSessions = data?.performanceTrend?.length || 0;
  const hasActivity = numSessions >= 3;
  const unlockProgressPct = Math.min(100, Math.round((numSessions / 3) * 100));

  const {
    summary,
    performanceTrend = [],
    trend
  } = data || {};

  const subjectData = deriveSubjectData(data);
  const topicsToRevisit: any[] = data?.topicsToRevisit || [];

  const chartDataScore = performanceTrend.map((a: any) => ({
    name: new Date(a.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    score: a.score,
    fullDate: a.date
  }));

  const chartDataFreq = performanceTrend.map((a: any) => ({
    name: new Date(a.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    Frequency: 1,
    fullDate: a.date
  }));

  const currentChartData = chartView === 'score' ? chartDataScore : chartDataFreq;

  if (isLoading) {
    return (
      <AppLayout userName="Student">
        <div className="w-full max-w-[1440px] mx-auto space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-28 rounded" />
            <Skeleton className="h-8 w-56 rounded" />
            <Skeleton className="h-4 w-96 rounded" />
          </div>
          <div className="stat-grid">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7"><Skeleton className="h-72 rounded-xl" /></div>
            <div className="lg:col-span-5"><Skeleton className="h-72 rounded-xl" /></div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout userName="Student">
        <div className="w-full max-w-[1440px] mx-auto py-12">
          <ErrorState message="Failed to load performance analytics. Please verify your connection." />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout userName="Student">
      <div className="w-full max-w-[1440px] mx-auto space-y-6">

        {/* ── Page Header ── */}
        <PageHeader
          eyebrow="Intelligence & Growth"
          title="Performance Analytics"
          description="Algorithmic calibration trends, mastery trajectories, and cohort competency metrics."
          actions={
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate({ to: '/exam-prep' })}
            >
              <Sparkles size={14} className="mr-1.5" /> Start Practice
            </Button>
          }
        />

        {/* ── LOCKED / UNLOCK IN PROGRESS STATE (< 3 sessions) ── */}
        {!hasActivity ? (
          <div className="space-y-6">
            
            {/* Top Slim Progress Strip with Fixed Ring Label */}
            <div className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-1">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  {/* Fixed Progress Ring with no clipped text */}
                  <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <ProgressRing
                        radius={28}
                        stroke={5}
                        progress={unlockProgressPct}
                        color="var(--color-primary)"
                      />
                    </div>
                    <span className="text-xs font-bold tabular-nums text-text-primary z-10">
                      {unlockProgressPct}%
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-text-primary m-0 truncate">
                        Baseline Calibration in Progress
                      </h2>
                      <span className="text-[11px] font-semibold text-primary bg-primary-light px-2 py-0.2 rounded-full border border-primary/20">
                        {numSessions} of 3 Sessions
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary m-0 mt-0.5 leading-normal">
                      Complete {3 - numSessions} more adaptive session{3 - numSessions !== 1 ? 's' : ''} to unlock your full predictive performance dashboard.
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => navigate({ to: '/exam-prep' })}
                    className="w-full md:w-auto shadow-xs"
                  >
                    <span>Continue Practicing</span>
                    <ArrowRight size={14} className="ml-1.5" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Two-Column Layout: Left Progress & Checklist, Right Ghosted Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* LEFT COLUMN (5 cols): Unlock Progress Details */}
              <div className="lg:col-span-5 space-y-4">
                <Card compact className="space-y-4">
                  <SectionHeader
                    icon={<Brain size={16} />}
                    title="Analytics Unlock Criteria"
                    description="Why do we require 3 sessions before calculating trend lines?"
                  />

                  <p className="text-xs text-text-secondary leading-relaxed m-0">
                    Adaptive testing calibrates against your Elo rating over sequential attempts. With 3 data points, our algorithmic model reliably estimates:
                  </p>

                  <div className="space-y-2.5 pt-1">
                    {[
                      { title: 'Score Velocity & Trajectory', desc: 'Accurate curve separating lucky guesses from genuine topic retention.' },
                      { title: 'Department Cohort Percentiles', desc: 'Anonymous benchmarking against LASUSTECH classmates at your level.' },
                      { title: 'Automated Weak Concept Discovery', desc: 'Identifies topics needing spaced flashcard repetition before exams.' },
                      { title: 'Objective vs Theory Strengths', desc: 'Format breakdown to highlight structured answer writing gaps.' },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-surface-raised border border-border/70 text-xs">
                        <CheckCircle2 size={15} className="text-primary shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-text-primary m-0">{item.title}</p>
                          <p className="text-[11px] text-text-muted m-0 mt-0.5 leading-normal">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-border/70 flex items-center justify-between text-xs text-text-muted">
                    <span>Current progress: {numSessions} of 3 sessions completed</span>
                    <Link to="/exam-prep" className="text-primary font-medium hover:underline">
                      Practice now →
                    </Link>
                  </div>
                </Card>
              </div>

              {/* RIGHT COLUMN (7 cols): Ghosted / Blurred Preview of Charts */}
              <div className="lg:col-span-7 relative rounded-xl border border-border bg-surface overflow-hidden shadow-1">
                
                {/* Blurred mock content underneath */}
                <div className="p-5 space-y-5 filter blur-[2px] opacity-40 select-none pointer-events-none">
                  {/* Mock Stat row */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg border border-border bg-surface-raised space-y-1">
                      <div className="h-3 w-16 bg-text-muted/30 rounded" />
                      <div className="h-6 w-12 bg-text-primary/40 rounded font-bold" />
                    </div>
                    <div className="p-3 rounded-lg border border-border bg-surface-raised space-y-1">
                      <div className="h-3 w-16 bg-text-muted/30 rounded" />
                      <div className="h-6 w-12 bg-text-primary/40 rounded font-bold" />
                    </div>
                    <div className="p-3 rounded-lg border border-border bg-surface-raised space-y-1">
                      <div className="h-3 w-16 bg-text-muted/30 rounded" />
                      <div className="h-6 w-12 bg-text-primary/40 rounded font-bold" />
                    </div>
                  </div>

                  {/* Mock Area Chart */}
                  <div className="h-44 w-full rounded-xl border border-border bg-surface-raised p-3 flex flex-col justify-end">
                    <div className="flex items-end gap-3 h-28 w-full px-2">
                      {[30, 50, 45, 65, 55, 75, 85].map((h, i) => (
                        <div key={i} className="flex-1 bg-primary/30 rounded-t" style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>

                  {/* Mock Subject bars */}
                  <div className="space-y-2">
                    <div className="h-3 w-32 bg-text-muted/30 rounded" />
                    <div className="h-8 w-full bg-surface-raised rounded-lg border border-border" />
                    <div className="h-8 w-full bg-surface-raised rounded-lg border border-border" />
                  </div>
                </div>

                {/* Overlay with Lock and Callout */}
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-surface/60 backdrop-blur-[1px] z-10 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-surface border border-border shadow-2 flex items-center justify-center text-primary">
                    <Lock size={22} />
                  </div>

                  <div className="space-y-1 max-w-sm">
                    <h3 className="text-base font-bold text-text-primary m-0">
                      Full Learning Analytics Locked
                    </h3>
                    <p className="text-xs text-text-secondary m-0 leading-relaxed">
                      Complete {3 - numSessions} more adaptive session{3 - numSessions !== 1 ? 's' : ''} to unlock score trajectory curves, topic radars, and mastery pacing.
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate({ to: '/exam-prep' })}
                    className="shadow-xs"
                  >
                    <Sparkles size={13} className="mr-1.5" /> Start Next Session
                  </Button>
                </div>

              </div>

            </div>
          </div>
        ) : (
          /* ── UNLOCKED STATE (>= 3 sessions) ── */
          <div className="space-y-6">
            
            {/* KPI Row */}
            <div className="stat-grid">
              <StatTile
                label="Average Score"
                value={`${summary?.averageScore != null ? Math.round(summary.averageScore) : 0}%`}
                progress={summary?.averageScore || 0}
                sub={
                  trend?.value != null ? (
                    <span className={trend.isPositive ? 'text-success' : 'text-warning'}>
                      {trend.isPositive ? '↑' : '→'} {trend.isPositive ? '+' : ''}{trend.value}% vs last week
                    </span>
                  ) : "Across completed sessions"
                }
                icon={<Target size={16} />}
              />

              <StatTile
                label="Mastery Rating"
                value={summary?.averageElo ? Math.round(summary.averageElo).toLocaleString() : '1,000'}
                sub="Adaptive calibration score"
                icon={<TrendingUp size={16} className="text-primary" />}
              />

              <StatTile
                label="Completed Sessions"
                value={performanceTrend.length}
                sub="Recorded exam runs"
                icon={<Clock size={16} />}
              />

              <StatTile
                label="Study Streak"
                value={`${summary?.currentStreak || 0}d`}
                sub={(summary?.currentStreak ?? 0) > 0 ? "Active study streak" : "Start your streak today"}
                icon={<Flame size={16} className={(summary?.currentStreak ?? 0) > 0 ? "text-warning" : ""} />}
              />
            </div>

            {/* Departmental Cohort Percentile & Competency Radar */}
            <CohortCompetencyRadar />

            {/* Two-Column Deep Dive */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left 7 cols: Score vs Frequency Performance Chart */}
              <div className="lg:col-span-7 space-y-4">
                <Card compact className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <SectionHeader
                      icon={<TrendingUp size={16} />}
                      title="Performance Deep Dive"
                      description="Track learning velocity and score calibration over time."
                      className="mb-0"
                    />

                    <SegmentedControl<'score' | 'frequency'>
                      value={chartView}
                      onChange={setChartView}
                      options={[
                        { value: 'score', label: 'Score Trend' },
                        { value: 'frequency', label: 'Frequency' },
                      ]}
                    />
                  </div>

                  <div className="h-60 w-full pt-2">
                    {currentChartData.length >= 2 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        {chartView === 'score' ? (
                          <AreaChart data={currentChartData as any} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                            <XAxis dataKey="name" stroke="var(--color-text-muted)" fontSize={11} tickLine={false} axisLine={false} dy={8} />
                            <YAxis stroke="var(--color-text-muted)" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                            <RechartsTooltip content={<CustomTooltip />} />
                            <Area type="monotone" dataKey="score" stroke="var(--color-primary)" fillOpacity={0.12} fill="var(--color-primary)" activeDot={{ r: 5, fill: 'var(--color-primary)', stroke: 'var(--color-surface)', strokeWidth: 2 }} />
                          </AreaChart>
                        ) : (
                          <BarChart data={currentChartData as any} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                            <XAxis dataKey="name" stroke="var(--color-text-muted)" fontSize={11} tickLine={false} axisLine={false} dy={8} />
                            <YAxis stroke="var(--color-text-muted)" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                            <RechartsTooltip content={<CustomTooltip />} />
                            <Bar dataKey="Frequency" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        )}
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-text-muted">
                        Not enough sessions to calculate a full trajectory.
                      </div>
                    )}
                  </div>
                </Card>
              </div>

              {/* Right 5 cols: Subject Performance Breakdown */}
              <div className="lg:col-span-5 space-y-4">
                <Card compact className="space-y-3">
                  <SectionHeader
                    icon={<BookOpen size={16} />}
                    title="Subject Performance"
                    description="Curriculum score comparisons by course."
                  />

                  {subjectData.length > 0 ? (
                    <div className="divide-y divide-border/60">
                      {subjectData.map((subject: any) => {
                        const isExpanded = expandedSubject === subject.name;
                        const avg = Math.round(subject.avg ?? subject.averageScore ?? 0);
                        return (
                          <div key={subject.name} className="py-2.5 first:pt-0 last:pb-0 space-y-2">
                            <button
                              onClick={() => setExpandedSubject(isExpanded ? null : subject.name)}
                              className="w-full text-left flex items-center justify-between gap-2 bg-transparent border-none p-0 cursor-pointer group"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-semibold text-text-primary truncate">
                                    {subject.name}
                                  </span>
                                  <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                                    avg >= 70 ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                                  }`}>
                                    {subject.comparativeBadge}
                                  </span>
                                </div>
                                <div className="w-full h-1.5 bg-surface-raised rounded-full overflow-hidden mt-1.5 border border-border/50">
                                  <div
                                    className={`h-full rounded-full ${avg >= 70 ? 'bg-success' : 'bg-warning'}`}
                                    style={{ width: `${avg}%` }}
                                  />
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-xs font-bold tabular-nums text-text-primary">
                                  {avg}%
                                </span>
                                {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                              </div>
                            </button>

                            {isExpanded && subject.topicBreakdown?.length > 0 && (
                              <div className="pl-2 space-y-1 pt-1 text-xs text-text-secondary border-l-2 border-primary/30">
                                {subject.topicBreakdown.map((tb: any, i: number) => (
                                  <div key={i} className="flex justify-between items-center py-0.5">
                                    <span className="truncate">{tb.name}</span>
                                    <span className="font-semibold tabular-nums">{Math.round(tb.score)}%</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-text-muted m-0 py-4 text-center">
                      No subject breakdown available yet.
                    </p>
                  )}
                </Card>
              </div>

            </div>

            {/* Topics to Revisit (Weak Areas) */}
            {topicsToRevisit.length > 0 && (
              <Card compact className="space-y-3">
                <SectionHeader
                  icon={<Target size={16} />}
                  title="Weak Topics Flagged for Review"
                  description="Prioritize these areas in practice to achieve the fastest score calibration gains."
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {topicsToRevisit.map((topic: any) => (
                    <div
                      key={topic.topicName ?? topic._id}
                      className="p-3.5 rounded-xl border border-border bg-surface-raised/40 flex flex-col justify-between space-y-2 hover:bg-surface-raised transition-colors"
                    >
                      <div>
                        <span className="text-xs font-semibold text-text-primary block truncate">
                          {topic.topicName}
                        </span>
                        <span className="text-[11px] text-text-muted block truncate">
                          {topic.courseName ?? 'Curriculum topic'}
                        </span>
                      </div>

                      <div className="pt-2 border-t border-border/50 flex items-center justify-between">
                        <span className="text-xs font-semibold text-warning tabular-nums">
                          {Math.round(topic.elo || 0)} Elo
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate({ to: '/exam-prep' })}
                          className="text-xs h-7 px-2"
                        >
                          Practice
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

          </div>
        )}

      </div>
    </AppLayout>
  );
}
