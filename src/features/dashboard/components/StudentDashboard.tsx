import * as React from "react";
import { useStudentDashboard } from "../hooks/useDashboard";
import { useDocumentTitle } from "../../../shared/hooks/useDocumentTitle";
import { Skeleton } from "../../../shared/components/Skeleton";
import { ErrorState } from "../../../shared/components/ErrorState";
import { StatTile } from "../../../shared/components/StatTile";
import { Button } from "../../../shared/components/Button";
import { PageHeader } from "../../../shared/components/PageHeader";
import { SectionHeader } from "../../../shared/components/SectionHeader";
import { Card } from "../../../shared/components/Card";
import { useActiveStudyPlan } from "../../study-plan/hooks/useStudyPlan";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "../../auth/hooks/useAuth";
import {
  Trophy, Star, Medal, Zap, Award,
  Brain, Flame, ArrowRight, TrendingUp,
  Calendar, CheckCircle2, XCircle,
  Sparkles, Clock, Target as TargetIcon,
  BookOpen, Layers,
} from "lucide-react";

const DashboardMasteryChart = React.lazy(() => import('./DashboardMasteryChart'));
import { DailyPlanCard } from './DailyPlanCard';
import { TargetScoreCard } from './TargetScoreCard';

export interface StudentDashboardProps {
  studentId: string;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({ studentId }) => {
  useDocumentTitle("Dashboard - EduAdapt");
  const { user } = useAuth();
  const { data, isLoading, error } = useStudentDashboard(studentId);
  const { data: activePlan } = useActiveStudyPlan();
  const navigate = useNavigate();

  const firstName = user?.name ? user.name.split(' ')[0] : 'Student';

  if (isLoading) {
    return (
      <div className="w-full space-y-6 animate-fade-in">
        {/* Header Skeleton */}
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-28 rounded" />
          <Skeleton className="h-8 w-64 rounded-md" />
          <Skeleton className="h-4 w-96 rounded" />
        </div>

        {/* 4 Stat Tiles Skeleton */}
        <div className="stat-grid">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>

        {/* Hero Card Skeleton */}
        <Skeleton className="h-28 rounded-xl" />

        {/* 12-col Grid Skeleton */}
        <div className="dashboard-grid">
          <div className="col-left space-y-6">
            <Skeleton className="h-56 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
          <div className="col-right space-y-6">
            <Skeleton className="h-60 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full py-12">
        <ErrorState message="Failed to load your dashboard. Please check your connection and try again." />
      </div>
    );
  }

  const { stats, streak, achievements } = data;
  const eloRating = Math.round(stats?.averageElo || 0);
  const topicsMastered = stats?.totalTopicsMastered ?? 0;
  const currentStreak = streak?.currentStreak ?? 0;
  const totalCourses = stats?.totalCourses ?? 1;

  // Real context and progression calculation for Mastery Rating
  let levelName = stats?.averageEloLevel || "Beginner";
  let nextLevelName = "Intermediate";
  let targetElo = 1000;
  let prevElo = 0;

  if (eloRating >= 1400) {
    levelName = "Master";
    nextLevelName = "Grandmaster";
    targetElo = 1600;
    prevElo = 1400;
  } else if (eloRating >= 1200) {
    levelName = "Advanced";
    nextLevelName = "Master";
    targetElo = 1400;
    prevElo = 1200;
  } else if (eloRating >= 1000) {
    levelName = "Intermediate";
    nextLevelName = "Advanced";
    targetElo = 1200;
    prevElo = 1000;
  } else {
    levelName = "Beginner";
    nextLevelName = "Intermediate";
    targetElo = 1000;
    prevElo = 0;
  }

  const ptsToNext = Math.max(0, targetElo - eloRating);
  const tierProgress = Math.min(100, Math.max(0, Math.round(((eloRating - prevElo) / (targetElo - prevElo)) * 100)));
  const masteryContext = `${levelName}, ${ptsToNext} pts to ${nextLevelName}`;

  // Server-authoritative focus areas and activities
  const focusAreas = stats?.focusAreas || [];
  const topicsToRevisit = focusAreas;
  const recentActivities = stats?.recentActivity || [];
  const focusTopic = topicsToRevisit.length > 0 ? topicsToRevisit[0] : null;

  // Chart and performance data with correct pluralization
  const chartData = stats?.performanceSummary?.chartData || [];
  const sessionCount = chartData.length;
  const sessionPlural = sessionCount === 1 ? "session" : "sessions";
  const recentAverage = stats?.performanceSummary?.averageScore != null
    ? Math.round(stats.performanceSummary.averageScore)
    : undefined;

  const renderAchievementIcon = (icon: string) => {
    const icons: Record<string, React.ReactNode> = {
      star: <Star size={14} />, flame: <Flame size={14} />, crown: <Trophy size={14} />,
      award: <Award size={14} />, medal: <Medal size={14} />, target: <TargetIcon size={14} />,
      zap: <Zap size={14} />, trophy: <Trophy size={14} />,
    };
    return icons[icon] || <Award size={14} />;
  };

  return (
    <div className="w-full space-y-6">

      {/* ── Page Header: Compact, restrained, clear ── */}
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${firstName}`}
        description="Track your exam readiness, review weak topics, and continue your adaptive study session."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate({ to: "/exam-prep" })}
            className="hidden sm:inline-flex"
          >
            <Sparkles size={14} className="mr-1.5" /> Start Practice
          </Button>
        }
      />

      {/* ── Top Row: 4 Compact Stat Tiles with Real Context ── */}
      <div className="stat-grid">
        <StatTile
          label="Mastery Rating"
          value={eloRating}
          progress={tierProgress}
          sub={masteryContext}
          icon={<TargetIcon size={16} />}
        />
        <StatTile
          label="Topics Mastered"
          value={topicsMastered}
          sub={
            (stats as any)?.totalTopicsCount
              ? `of ${(stats as any).totalTopicsCount} syllabus topics`
              : `${topicsMastered} topics verified`
          }
          icon={<CheckCircle2 size={16} />}
        />
        <StatTile
          label="Study Streak"
          value={currentStreak > 0 ? `${currentStreak}d` : "0d"}
          sub={
            currentStreak > 0
              ? (streak?.longestStreak ? `Best: ${streak.longestStreak}d active` : "Active streak")
              : "Start your streak today"
          }
          icon={<Flame size={16} className={currentStreak > 0 ? "text-warning" : ""} />}
        />
        <StatTile
          label="Enrolled Courses"
          value={totalCourses}
          sub="Active academic semester"
          icon={<BookOpen size={16} />}
        />
      </div>

      {/* ── Hero: Slim "Continue where you left off" Card (~40% reduced height) ── */}
      <div className="rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-1 transition-all hover:border-border-hover">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-primary bg-primary-light px-2 py-0.5 rounded-full">
                Continue Where You Left Off
              </span>
              {focusTopic && (
                <span className="text-xs text-text-muted hidden sm:inline">
                  • {focusTopic.courseName}
                </span>
              )}
            </div>

            <h2 className="text-base sm:text-lg font-semibold text-text-primary tracking-tight m-0 truncate">
              {focusTopic ? `Review ${focusTopic.topicName}` : "Ready for your next adaptive session?"}
            </h2>

            <p className="text-xs sm:text-sm text-text-secondary m-0 leading-normal line-clamp-1">
              {focusTopic ? (
                <>
                  Recommended focus based on your current progress ({Math.round(focusTopic.elo)} mastery). Practice now to boost your score.
                </>
              ) : (
                "Reinforce your understanding with personalized questions tailored to your skill level."
              )}
            </p>
          </div>

          <div className="shrink-0 flex items-center">
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate({ to: "/exam-prep" })}
              className="w-full md:w-auto shadow-sm"
            >
              <span>{focusTopic ? "Practice Topic" : "Start Session"}</span>
              <ArrowRight size={15} className="ml-1.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* ── Daily 20-Min Power Drill & Target Score Goal ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DailyPlanCard />
        <TargetScoreCard />
      </div>

      {/* ── 12-Column Responsive Layout (7 cols Left, 5 cols Right) ── */}
      <div className="dashboard-grid">

        {/* LEFT 7 COLUMNS */}
        <div className="col-left space-y-6">

          {/* Topics to revisit */}
          <Card compact className="space-y-3">
            <SectionHeader
              icon={<TargetIcon size={16} />}
              title="Topics to Revisit"
              badge={topicsToRevisit.length > 0 ? `${topicsToRevisit.length} flagged` : undefined}
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate({ to: "/exam-prep" })}
                  className="text-xs text-primary"
                >
                  Practice all
                </Button>
              }
            />

            {topicsToRevisit.length > 0 ? (
              <div className="divide-y divide-border/60 -mx-1">
                {topicsToRevisit.slice(0, 4).map((topic: any) => (
                  <div
                    key={topic.topicName}
                    className="py-2.5 px-1 flex items-center justify-between gap-3 hover:bg-surface-raised/50 rounded-lg transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-text-primary m-0 truncate">
                        {topic.topicName}
                      </p>
                      <p className="text-xs text-text-muted m-0 truncate">
                        {topic.courseName}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className={`text-xs font-semibold tabular-nums px-2 py-0.5 rounded-full ${
                          topic.elo < 1000
                            ? 'bg-danger/10 text-danger'
                            : topic.elo < 1200
                            ? 'bg-warning/10 text-warning'
                            : 'bg-success/10 text-success'
                        }`}>
                          {Math.round(topic.elo)} pts
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate({ to: "/exam-prep" })}
                        className="text-xs h-7 px-2.5"
                      >
                        Review
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 px-4 text-center rounded-lg border border-dashed border-border/80 bg-surface-raised/30">
                <p className="text-sm font-medium text-text-primary m-0">No topics flagged for review</p>
                <p className="text-xs text-text-secondary m-0 mt-1 mb-3">
                  All active topics are well-calibrated. Take practice sessions to discover focus areas.
                </p>
                <Button variant="outline" size="sm" onClick={() => navigate({ to: "/exam-prep" })}>
                  Start Practice
                </Button>
              </div>
            )}
          </Card>

          {/* Recent Sessions */}
          <Card compact className="space-y-3">
            <SectionHeader
              icon={<Clock size={16} />}
              title="Recent Sessions"
              action={
                recentActivities.length > 0 ? (
                  <button
                    onClick={() => navigate({ to: "/practice/history" })}
                    aria-label="View all past practice sessions"
                    className="text-xs text-primary font-medium bg-transparent border-none cursor-pointer flex items-center gap-1 hover:underline"
                  >
                    <span>View all</span>
                    <ArrowRight size={12} />
                  </button>
                ) : undefined
              }
            />

            {recentActivities.length > 0 ? (
              <div className="divide-y divide-border/60 -mx-1">
                {recentActivities.slice(0, 4).map((a: any) => {
                  const score = Math.round(a.score);
                  const isGood = a.performanceLevel === "good" || score >= 70;
                  const isFair = a.performanceLevel === "fair" || (score >= 40 && score < 70);
                  const badgeColor = isGood
                    ? "text-success bg-success/10"
                    : isFair
                    ? "text-warning bg-warning/10"
                    : "text-danger bg-danger/10";

                  return (
                    <div
                      key={a._id}
                      className="py-2.5 px-1 flex items-center justify-between gap-3 hover:bg-surface-raised/50 rounded-lg transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {isGood ? (
                          <CheckCircle2 size={16} className="text-success shrink-0" />
                        ) : (
                          <XCircle size={16} className="text-warning shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-text-primary m-0 truncate">
                            {a.topicName}
                          </p>
                          <p className="text-xs text-text-muted m-0">
                            {new Date(a.date).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs font-semibold tabular-nums px-2 py-0.5 rounded-full ${badgeColor}`}>
                          {score}%
                        </span>
                        <button
                          onClick={() => navigate({ to: "/practice/$sessionId/review", params: { sessionId: a._id } })}
                          className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-raised cursor-pointer transition-colors border-none bg-transparent"
                          aria-label={`Review session for ${a.topicName}`}
                          title="Review session breakdown"
                        >
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-6 px-4 text-center rounded-lg border border-dashed border-border/80 bg-surface-raised/30">
                <p className="text-sm font-medium text-text-primary m-0">No completed sessions yet</p>
                <p className="text-xs text-text-secondary m-0 mt-1 mb-3">
                  Sessions you complete will be logged here with itemized question breakdowns.
                </p>
                <Button variant="outline" size="sm" onClick={() => navigate({ to: "/exam-prep" })}>
                  Take First Session
                </Button>
              </div>
            )}
          </Card>

        </div>

        {/* RIGHT 5 COLUMNS */}
        <div className="col-right space-y-6">

          {/* Recent Performance Chart with proper low-data state */}
          <Card compact className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <SectionHeader
                  icon={<TrendingUp size={16} />}
                  title="Recent Performance"
                  className="mb-1"
                />
                {recentAverage !== undefined && (
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold tabular-nums text-text-primary">
                      {recentAverage}%
                    </span>
                    <span className="text-xs text-text-secondary">
                      Average score (last {sessionCount} {sessionPlural})
                    </span>
                  </div>
                )}
              </div>
            </div>

            {chartData.length >= 3 ? (
              <div className="h-40 w-full pt-1">
                <React.Suspense fallback={<div className="h-40 w-full bg-surface-raised animate-pulse rounded-lg" />}>
                  <DashboardMasteryChart data={chartData} />
                </React.Suspense>
              </div>
            ) : chartData.length > 0 ? (
              <div className="space-y-3 pt-1">
                <div className="h-32 w-full">
                  <React.Suspense fallback={<div className="h-32 w-full bg-surface-raised animate-pulse rounded-lg" />}>
                    <DashboardMasteryChart data={chartData} />
                  </React.Suspense>
                </div>
                <div className="rounded-lg bg-surface-raised/60 border border-border/80 p-2.5 flex items-center gap-2 text-xs text-text-secondary">
                  <Sparkles size={14} className="text-primary shrink-0" />
                  <span>Complete 3 sessions to see your full calibration trend line.</span>
                </div>
              </div>
            ) : (
              <div className="py-6 px-4 text-center rounded-lg border border-dashed border-border/80 bg-surface-raised/30">
                <p className="text-sm font-medium text-text-primary m-0">No performance data yet</p>
                <p className="text-xs text-text-secondary m-0 mt-1 mb-3">
                  Score trajectories appear after you complete your first adaptive practice sessions.
                </p>
                <Button variant="outline" size="sm" onClick={() => navigate({ to: "/exam-prep" })}>
                  Start Practicing
                </Button>
              </div>
            )}
          </Card>

          {/* Compact Study Planner "Today" Card */}
          <Card compact className="space-y-3">
            <SectionHeader
              icon={<Calendar size={16} />}
              title="Study Planner • Today"
              action={
                <button
                  onClick={() => navigate({ to: "/study-planner" })}
                  className="text-xs text-primary font-medium bg-transparent border-none cursor-pointer hover:underline"
                >
                  Open planner
                </button>
              }
            />

            {activePlan ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-secondary">Weekly target progress</span>
                  <span className="font-semibold text-text-primary tabular-nums">
                    {activePlan.completedTasks || 0} / {activePlan.totalTasks || 0} tasks ({Math.round(activePlan.completionPercentage || 0)}%)
                  </span>
                </div>

                <div className="w-full h-1.5 bg-surface-raised rounded-full overflow-hidden border border-border/50">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, activePlan.completionPercentage || 0))}%` }}
                  />
                </div>

                <div className="flex items-center justify-between pt-1 text-xs text-text-muted">
                  <span>Pacing: On schedule</span>
                  <button
                    onClick={() => navigate({ to: "/study-planner" })}
                    className="text-primary font-medium bg-transparent border-none p-0 cursor-pointer hover:underline"
                  >
                    View daily tasks →
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-surface-raised/40 border border-border/70 p-3 space-y-2">
                <p className="text-xs text-text-secondary m-0 leading-normal">
                  Generate an adaptive weekly plan paced to your upcoming exam dates.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate({ to: "/study-planner" })}
                  className="w-full text-xs h-7"
                >
                  <Calendar size={13} className="mr-1.5" /> Set Up Study Schedule
                </Button>
              </div>
            )}
          </Card>

          {/* Learning Tools: Compact Jump Tiles */}
          <Card compact className="space-y-3">
            <SectionHeader
              icon={<Sparkles size={16} />}
              title="Quick Learning Tools"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => navigate({ to: "/ai-chat" })}
                className="p-3 rounded-lg border border-border bg-surface hover:bg-surface-raised transition-all text-left group flex flex-col justify-between cursor-pointer"
              >
                <div className="w-7 h-7 rounded-md bg-primary-light text-primary flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Brain size={15} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-text-primary m-0 group-hover:text-primary transition-colors">
                    AI Tutor
                  </p>
                  <p className="text-[11px] text-text-muted m-0 line-clamp-1">
                    Ask questions
                  </p>
                </div>
              </button>

              <button
                onClick={() => navigate({ to: "/review-deck" })}
                className="p-3 rounded-lg border border-border bg-surface hover:bg-surface-raised transition-all text-left group flex flex-col justify-between cursor-pointer"
              >
                <div className="w-7 h-7 rounded-md bg-primary-light text-primary flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Layers size={15} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-text-primary m-0 group-hover:text-primary transition-colors">
                    Review Deck
                  </p>
                  <p className="text-[11px] text-text-muted m-0 line-clamp-1">
                    Leitner boxes
                  </p>
                </div>
              </button>
            </div>
          </Card>

          {/* Achievements Summary Pill */}
          {achievements && achievements.length > 0 && (
            <Card compact className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                  <Trophy size={14} className="text-warning" /> Recent Milestones
                </span>
                <button
                  onClick={() => navigate({ to: "/achievements" })}
                  className="text-xs text-primary font-medium bg-transparent border-none cursor-pointer hover:underline"
                >
                  All ({achievements.length})
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {achievements.slice(0, 3).map((a: any) => (
                  <div
                    key={a._id}
                    className="flex items-center gap-1.5 py-1 px-2 rounded-md bg-surface-raised border border-border text-xs"
                  >
                    <span className="text-primary">{renderAchievementIcon(a.achievementId?.icon || "trophy")}</span>
                    <span className="text-text-primary font-medium truncate max-w-[120px]">
                      {a.achievementId?.name}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}

        </div>

      </div>

    </div>
  );
};
