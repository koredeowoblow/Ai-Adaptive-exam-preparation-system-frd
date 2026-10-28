import { createLazyFileRoute, Link } from '@tanstack/react-router';
import * as React from 'react';
import { AppLayout } from '../shared/components/layout/AppLayout';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { useAuth } from '../features/auth/hooks/useAuth';
import {
  useStudentProfile,
  useEnrolledCourses,
  useUpdateCourseExamDates,
  useUpdateProfile,
} from '../features/profile/hooks/useProfile';
import {
  useActiveStudyPlan,
  useGenerateStudyPlan,
  useGenerateWeek,
  useRetryWeek,
  useToggleTask,
} from '../features/study-plan/hooks/useStudyPlan';
import {
  Sparkles,
  Calendar,
  Clock,
  CheckCircle2,
  Circle,
  AlertTriangle,
  RefreshCw,
  GraduationCap,
  Save,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import { Dialog as Modal } from '../shared/components/Dialog';
import { Button } from '../shared/components/Button';
import { Input } from '../shared/components/Input';
import { Select } from '../shared/components/Select';
import { Skeleton } from '../shared/components/Skeleton';
import { PageHeader } from '../shared/components/PageHeader';
import { Card } from '../shared/components/Card';
import { curriculumApi } from '../features/curriculum/api/curriculum.api';
import type { Course } from '../types/course.types';
import type { StudyPlanWeek } from '../types/studyPlan.types';

export const Route = createLazyFileRoute('/study-planner')({
  component: StudyPlannerRoute,
});

const TASK_TYPE_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  STUDY: {
    bg: 'var(--color-primary-light, rgba(79, 70, 229, 0.12))',
    color: 'var(--color-primary, #6366f1)',
    label: 'Concept Study',
  },
  PRACTICE: {
    bg: 'rgba(168, 85, 247, 0.12)',
    color: '#a855f7',
    label: 'Practice Drill',
  },
  REVISION: {
    bg: 'rgba(245, 158, 11, 0.12)',
    color: 'var(--color-warning)',
    label: 'Light Revision',
  },
  EXAM_PREP: {
    bg: 'rgba(239, 68, 68, 0.12)',
    color: '#ef4444',
    label: 'Exam Prep',
  },
};

function getDaysRemaining(targetDateStr?: string | null): number | null {
  if (!targetDateStr) return null;
  const cleanStr = targetDateStr.includes('T') ? targetDateStr.split('T')[0] : targetDateStr;
  const [y, m, d] = cleanStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  const targetUtc = Date.UTC(y, m - 1, d);
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

function StudyPlannerRoute() {
  useDocumentTitle('Study Planner - EduAdapt');
  const { user } = useAuth();
  const { data: profile, isLoading: isProfileLoading } = useStudentProfile();
  const { data: enrolledCourses, isLoading: isCoursesLoading } = useEnrolledCourses();
  const { data: activePlan, isLoading: isPlanLoading } = useActiveStudyPlan();

  const { mutate: generatePlan, isPending: isGeneratingPlan } = useGenerateStudyPlan();
  const { mutate: generateWeek, isPending: isGeneratingWeek } = useGenerateWeek();
  const { mutate: retryWeek, isPending: isRetryingWeek } = useRetryWeek();
  const { mutate: toggleTask } = useToggleTask();
  const { mutate: saveExamDates, isPending: isSavingDates } = useUpdateCourseExamDates();
  const { mutate: updateProfile, isPending: isUpdatingProfile } = useUpdateProfile();

  // Selected week view state
  const [selectedWeekNum, setSelectedWeekNum] = React.useState<number>(1);
  const [isDatesModalOpen, setIsDatesModalOpen] = React.useState<boolean>(false);
  const [draftCourseDates, setDraftCourseDates] = React.useState<Record<string, string>>({});
  const [collapsedDays, setCollapsedDays] = React.useState<Record<string, boolean>>({});

  // Level Promotion modal state
  const [isPromoteOpen, setIsPromoteOpen] = React.useState(false);
  const [promoteLevel, setPromoteLevel] = React.useState<'100L' | '200L' | '300L' | '400L' | '500L'>('200L');
  const [promoteSelectedCourseIds, setPromoteSelectedCourseIds] = React.useState<string[]>([]);
  const [promoteExamDate, setPromoteExamDate] = React.useState('');
  const [promoteAvailableCourses, setPromoteAvailableCourses] = React.useState<Course[]>([]);
  const [isLoadingPromoteCourses, setIsLoadingPromoteCourses] = React.useState(false);

  const effectiveWeekNum = React.useMemo(() => {
    if (!activePlan?.weeks?.length) return 1;
    if (activePlan.weeks.some((w) => w.weekNumber === selectedWeekNum)) {
      return selectedWeekNum;
    }
    return 1;
  }, [activePlan, selectedWeekNum]);

  const coursesList = React.useMemo(() => {
    return (enrolledCourses || []) as Course[];
  }, [enrolledCourses]);

  const nearestExamDays = getDaysRemaining(profile?.nextExamDate || user?.nextExamDate);

  const handleOpenDatesModal = () => {
    const initial: Record<string, string> = {};
    for (const c of coursesList) {
      const existing = profile?.courseExamDates?.[c._id] || '';
      initial[c._id] = existing.includes('T') ? existing.split('T')[0] : existing;
    }
    setDraftCourseDates(initial);
    setIsDatesModalOpen(true);
  };

  const handleSaveCourseDates = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Record<string, string> = {};
    for (const [cId, dStr] of Object.entries(draftCourseDates)) {
      if (dStr && dStr.trim()) {
        payload[cId] = dStr.trim();
      }
    }

    saveExamDates(payload, {
      onSuccess: () => {
        setIsDatesModalOpen(false);
      },
    });
  };

  const handleGeneratePlan = () => {
    generatePlan();
  };

  const handleToggleTask = (taskId: string, currentCompleted: boolean) => {
    if (!activePlan) return;
    toggleTask({
      planId: activePlan._id,
      taskId,
      completed: !currentCompleted,
    });
  };

  const toggleDayCollapse = (dateStr: string) => {
    setCollapsedDays((prev) => ({
      ...prev,
      [dateStr]: !prev[dateStr],
    }));
  };

  // Promotion helpers
  const handleOpenPromote = () => {
    const curLevel = profile?.level || user?.level || '100L';
    const nextMap: Record<string, '200L' | '300L' | '400L' | '500L'> = {
      '100L': '200L',
      '200L': '300L',
      '300L': '400L',
      '400L': '500L',
    };
    const nextLvl = nextMap[curLevel] || '200L';
    setPromoteLevel(nextLvl);
    setPromoteSelectedCourseIds([]);
    setPromoteExamDate(profile?.nextExamDate ? profile.nextExamDate.split('T')[0] : '');
    setIsPromoteOpen(true);
    loadCoursesForLevel(nextLvl);
  };

  const loadCoursesForLevel = async (lvl: string) => {
    const deptId = typeof profile?.departmentId === 'object' ? profile.departmentId?._id : (profile?.departmentId || user?.departmentId);
    if (!deptId) return;
    setIsLoadingPromoteCourses(true);
    try {
      const numLevel = parseInt(lvl.replace(/\D/g, ''), 10) || 100;
      const res = await curriculumApi.getDepartmentCourses(deptId);
      const items = res.data?.items || [];
      const filtered = items.filter((c: Course) => c.level === numLevel);
      setPromoteAvailableCourses(filtered);
      setPromoteSelectedCourseIds(filtered.map((c: Course) => c._id));
    } catch {
      setPromoteAvailableCourses([]);
    } finally {
      setIsLoadingPromoteCourses(false);
    }
  };

  const handleSavePromotion = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(
      {
        level: promoteLevel,
        nextExamDate: promoteExamDate ? new Date(promoteExamDate).toISOString() : null,
        enrolledCourseIds: promoteSelectedCourseIds,
      },
      {
        onSuccess: () => {
          setIsPromoteOpen(false);
        },
      }
    );
  };

  const selectedWeek: StudyPlanWeek | undefined = activePlan?.weeks?.find(
    (w) => w.weekNumber === effectiveWeekNum
  ) || activePlan?.weeks?.[0];

  const todayStr = React.useMemo(() => {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date());
  }, []);

  // Compute selected week summary stats
  const weekStats = React.useMemo(() => {
    if (!selectedWeek || !selectedWeek.days) return { totalTasks: 0, completedTasks: 0, totalMinutes: 0 };
    let totalTasks = 0;
    let completedTasks = 0;
    let totalMinutes = 0;

    for (const day of selectedWeek.days) {
      if (day.tasks) {
        for (const task of day.tasks) {
          totalTasks++;
          if (task.completedAt) completedTasks++;
          totalMinutes += task.durationMinutes || 0;
        }
      }
    }
    return { totalTasks, completedTasks, totalMinutes };
  }, [selectedWeek]);

  return (
    <AppLayout>
      <div className="w-full max-w-[1440px] mx-auto space-y-6">
        {/* COMPACT PAGE HEADER */}
        <PageHeader
          eyebrow="ACADEMIC ROADMAP"
          title="Study Planner"
          description="Personalized weekly syllabus, spaced repetition, and daily concept drills calibrated to your exams."
          actions={
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenDatesModal}
                id="btn-manage-course-exam-dates"
                className="gap-1.5"
              >
                <Calendar size={14} />
                <span>Course Exam Dates</span>
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleOpenPromote}
                id="btn-move-to-next-level"
                className="gap-1.5"
              >
                <GraduationCap size={14} />
                <span>Academic Level</span>
              </Button>

              {activePlan ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleGeneratePlan}
                  isLoading={isGeneratingPlan}
                  id="btn-regenerate-study-plan"
                  className="gap-1.5"
                >
                  <RefreshCw size={14} className={isGeneratingPlan ? 'animate-spin' : ''} />
                  <span>Regenerate Plan</span>
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleGeneratePlan}
                  isLoading={isGeneratingPlan}
                  id="btn-create-study-plan"
                  className="gap-1.5"
                >
                  <Sparkles size={14} />
                  <span>Generate Plan</span>
                </Button>
              )}
            </div>
          }
        />

        {/* STALE PLAN WARNING BANNER */}
        {activePlan?.stale && (
          <div
            id="stale-plan-banner"
            className="flex items-center justify-between gap-4 p-4 rounded-xl bg-warning/10 border border-warning/30"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-warning/20 text-warning flex items-center justify-center shrink-0">
                <AlertTriangle size={18} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-warning mb-0.5">
                  Exam Schedules Have Changed
                </h4>
                <p className="text-xs text-text-secondary">
                  Your registered course dates were modified. Regenerate now to align all daily topics and revision deadlines.
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleGeneratePlan}
              isLoading={isGeneratingPlan}
              className="border-warning/40 text-warning whitespace-nowrap shrink-0"
            >
              Regenerate Plan
            </Button>
          </div>
        )}

        {/* LOADING STATE */}
        {(isPlanLoading || isProfileLoading || isCoursesLoading) && !activePlan && (
          <div className="space-y-4">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
          </div>
        )}

        {/* EMPTY STATE: NO ACTIVE PLAN */}
        {!isPlanLoading && !activePlan && (
          <Card className="text-center py-12 px-6 max-w-2xl mx-auto flex flex-col items-center">
            <div className="w-14 h-14 rounded-full bg-primary-light text-primary flex items-center justify-center mb-4">
              <Sparkles size={28} />
            </div>

            <h2 className="text-xl font-bold text-text-primary mb-2">
              Build Your Adaptive Study Blueprint
            </h2>

            <p className="text-sm text-text-secondary leading-relaxed max-w-lg mb-6">
              Our algorithmic engine computes optimal study intervals, spaces topic drills, avoids course scheduling after your exams, and balances max 6 high-yield tasks per day.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full mb-6 text-left">
              <div className="p-3.5 rounded-lg bg-surface-raised border border-border">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar size={14} className="text-primary" />
                  <span className="text-xs font-semibold text-text-primary">Exam Aware</span>
                </div>
                <p className="text-[11px] text-text-secondary leading-snug">
                  Aligns syllabus depth to individual course test dates.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-surface-raised border border-border">
                <div className="flex items-center gap-2 mb-1">
                  <Clock size={14} className="text-primary" />
                  <span className="text-xs font-semibold text-text-primary">Daily Pace</span>
                </div>
                <p className="text-[11px] text-text-secondary leading-snug">
                  Bite-sized drills to avoid fatigue and maximize retention.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-surface-raised border border-border">
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles size={14} className="text-primary" />
                  <span className="text-xs font-semibold text-text-primary">Smart Repetition</span>
                </div>
                <p className="text-[11px] text-text-secondary leading-snug">
                  Integrates Leitner spaced recall for high-yield topics.
                </p>
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={handleGeneratePlan}
              isLoading={isGeneratingPlan}
              className="gap-2"
            >
              <Sparkles size={16} />
              <span>Generate My Study Plan</span>
            </Button>
          </Card>
        )}

        {/* POPULATED PLAN CONTENT */}
        {activePlan && (
          <div className="space-y-6">
            {/* OVERALL PROGRESS & EXAM COUNTDOWN STRIP */}
            <Card className="p-4 sm:p-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-base font-semibold text-text-primary">
                      Overall Preparation Progress
                    </h2>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary-light text-primary border border-primary/20">
                      {activePlan.completionPercentage}% Complete
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary">
                    Active Timeline: <span className="font-mono text-text-primary">{activePlan.startDate}</span> to{' '}
                    <span className="font-mono text-text-primary">{activePlan.endDate}</span> ({activePlan.totalWeeks} total weeks)
                  </p>
                </div>

                {/* METRICS ROW */}
                <div className="flex items-center gap-5 sm:gap-6">
                  <div>
                    <span className="block text-[11px] font-medium text-text-muted uppercase tracking-wider mb-0.5">
                      Completed Tasks
                    </span>
                    <p className="text-lg font-bold font-mono text-text-primary leading-tight">
                      {activePlan.completedTasks} <span className="text-xs font-normal text-text-muted">/ {activePlan.totalTasks}</span>
                    </p>
                  </div>

                  <div className="w-px h-8 bg-border" />

                  <div>
                    <span className="block text-[11px] font-medium text-text-muted uppercase tracking-wider mb-0.5">
                      Earliest Exam
                    </span>
                    {nearestExamDays != null ? (
                      <p className="text-lg font-bold font-mono text-warning leading-tight">
                        {nearestExamDays}d <span className="text-xs font-normal text-text-secondary">remaining</span>
                      </p>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-text-muted">Not scheduled</span>
                        <button
                          type="button"
                          onClick={handleOpenDatesModal}
                          className="text-xs font-semibold text-primary hover:underline focus-visible:outline-none"
                        >
                          Set exam dates
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* PROGRESS BAR */}
              <div className="w-full h-2 rounded-full bg-surface-raised overflow-hidden border border-border/50">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, activePlan.completionPercentage))}%` }}
                />
              </div>
            </Card>

            {/* WEEKS HORIZONTAL TABS */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
              {activePlan.weeks.map((w) => {
                const isSelected = w.weekNumber === selectedWeekNum;
                const isReady = w.status === 'READY';
                const isGenerating = w.status === 'GENERATING';

                return (
                  <button
                    key={w.weekNumber}
                    type="button"
                    onClick={() => setSelectedWeekNum(w.weekNumber)}
                    id={`tab-week-${w.weekNumber}`}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isSelected
                        ? 'bg-primary-light/40 border-primary text-text-primary shadow-sm font-semibold'
                        : 'bg-surface border-border text-text-secondary hover:text-text-primary hover:border-border-hover'
                    }`}
                  >
                    <span>Week {w.weekNumber}</span>

                    {/* STATUS INDICATOR */}
                    {isReady ? (
                      <span className="w-2 h-2 rounded-full bg-success" />
                    ) : isGenerating ? (
                      <span className="w-2.5 h-2.5 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                    ) : (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-surface-raised text-text-muted">
                        Idle
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* MAIN TWO-COLUMN CONTENT GRID */}
            {selectedWeek && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* LEFT COLUMN: SELECTED WEEK DAY-BY-DAY AGENDA (8 cols) */}
                <div className="lg:col-span-8 space-y-4">
                  {/* WEEK HEADER CARD */}
                  <Card className="p-4 sm:p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3.5">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-base font-semibold text-text-primary">
                            Week {selectedWeek.weekNumber} Focus
                          </h3>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                              selectedWeek.status === 'READY'
                                ? 'bg-success-light text-success border-success/20'
                                : selectedWeek.status === 'GENERATING'
                                ? 'bg-primary-light text-primary border-primary/20'
                                : 'bg-surface-raised text-text-muted border-border'
                            }`}
                          >
                            {selectedWeek.status === 'READY'
                              ? 'Ready'
                              : selectedWeek.status === 'GENERATING'
                              ? 'Generating...'
                              : 'Not Generated'}
                          </span>
                        </div>
                        <p className="text-xs text-text-secondary">
                          <span className="font-mono">{selectedWeek.startDate}</span> to{' '}
                          <span className="font-mono">{selectedWeek.endDate}</span> •{' '}
                          {selectedWeek.summary || 'Focused Syllabus Mastery'}
                        </p>
                      </div>

                      {/* GENERATE / RETRY ACTIONS FOR THIS WEEK */}
                      {selectedWeek.status === 'NOT_STARTED' && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            generateWeek({ planId: activePlan._id, weekNumber: selectedWeek.weekNumber })
                          }
                          isLoading={isGeneratingWeek}
                          id={`btn-generate-week-${selectedWeek.weekNumber}`}
                          className="gap-1.5 shrink-0"
                        >
                          <Sparkles size={14} />
                          <span>Generate Week {selectedWeek.weekNumber}</span>
                        </Button>
                      )}

                      {selectedWeek.status === 'GENERATING' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            retryWeek({ planId: activePlan._id, weekNumber: selectedWeek.weekNumber })
                          }
                          isLoading={isRetryingWeek}
                          id={`btn-retry-week-${selectedWeek.weekNumber}`}
                          className="gap-1.5 shrink-0"
                        >
                          <RefreshCw size={14} />
                          <span>Retry Generation</span>
                        </Button>
                      )}
                    </div>

                    {/* WEEK DAYS & TASKS */}
                    {selectedWeek.status === 'READY' ? (
                      <div className="space-y-3 mt-4">
                        {selectedWeek.days.map((day) => {
                          const isToday = day.date === todayStr;
                          const hasTasks = day.tasks && day.tasks.length > 0;
                          const completedCount = day.tasks?.filter((t) => !!t.completedAt).length || 0;
                          const isAllDone = hasTasks && completedCount === day.tasks.length;
                          const isCollapsed = collapsedDays[day.date] ?? (isAllDone && !isToday);

                          return (
                            <div
                              key={day.date}
                              className={`rounded-xl border transition-all ${
                                isToday
                                  ? 'bg-primary-light/10 border-primary/40'
                                  : 'bg-surface border-border'
                              }`}
                            >
                              {/* DAY HEADER */}
                              <div
                                className="flex items-center justify-between p-3 cursor-pointer hover:bg-surface-raised/40 rounded-xl transition-colors"
                                onClick={() => toggleDayCollapse(day.date)}
                              >
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    aria-label="Toggle day collapse"
                                    className="text-text-muted hover:text-text-primary transition-transform"
                                  >
                                    {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                                  </button>

                                  <span className="font-semibold text-sm text-text-primary">
                                    {day.dayName}
                                  </span>
                                  <span className="text-xs font-mono text-text-muted">
                                    {day.date}
                                  </span>

                                  {isToday && (
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.2 rounded-full bg-primary-light text-primary border border-primary/20">
                                      Today
                                    </span>
                                  )}

                                  {isAllDone && (
                                    <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-success-light text-success border border-success/20 inline-flex items-center gap-1">
                                      <CheckCircle2 size={10} /> Completed
                                    </span>
                                  )}
                                </div>

                                <span className="text-xs font-mono text-text-muted">
                                  {completedCount} / {day.tasks.length} done
                                </span>
                              </div>

                              {/* TASKS LIST (EXPANDABLE) */}
                              {!isCollapsed && (
                                <div className="px-3 pb-3 pt-1 border-t border-border/40">
                                  {hasTasks ? (
                                    <div className="space-y-2">
                                      {day.tasks.map((task) => {
                                        const isDone = !!task.completedAt;
                                        const typeStyle = TASK_TYPE_STYLES[task.type] || TASK_TYPE_STYLES.STUDY;
                                        const courseCode =
                                          typeof task.courseId === 'object' && task.courseId?.code
                                            ? task.courseId.code
                                            : 'COURSE';

                                        return (
                                          <div
                                            key={task._id}
                                            className={`flex items-start justify-between gap-3 p-2.5 rounded-lg border transition-all ${
                                              isDone
                                                ? 'bg-surface-raised/30 border-border/40 opacity-60'
                                                : 'bg-surface-raised border-border hover:border-border-hover'
                                            }`}
                                          >
                                            <div className="flex items-start gap-2.5 min-w-0">
                                              {/* TASK TOGGLE BUTTON */}
                                              <button
                                                type="button"
                                                onClick={() => handleToggleTask(task._id, isDone)}
                                                aria-label={`Mark task ${task.title} as ${isDone ? 'incomplete' : 'completed'}`}
                                                id={`task-toggle-${task._id}`}
                                                className={`mt-0.5 shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full ${
                                                  isDone ? 'text-success' : 'text-text-muted hover:text-text-primary'
                                                }`}
                                              >
                                                {isDone ? (
                                                  <CheckCircle2 size={18} />
                                                ) : (
                                                  <Circle size={18} />
                                                )}
                                              </button>

                                              <div className="min-w-0">
                                                <p
                                                  className={`text-xs sm:text-sm font-medium leading-snug ${
                                                    isDone ? 'line-through text-text-muted' : 'text-text-primary'
                                                  }`}
                                                >
                                                  {task.title}
                                                </p>
                                                {task.description && (
                                                  <p className="text-xs text-text-secondary mt-0.5 line-clamp-2">
                                                    {task.description}
                                                  </p>
                                                )}
                                              </div>
                                            </div>

                                            {/* BADGES & DURATION */}
                                            <div className="flex items-center gap-2 shrink-0">
                                              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-surface border border-border text-text-primary">
                                                {courseCode}
                                              </span>

                                              <span
                                                className="text-[10px] font-medium px-2 py-0.5 rounded"
                                                style={{ background: typeStyle.bg, color: typeStyle.color }}
                                              >
                                                {typeStyle.label}
                                              </span>

                                              <div className="flex items-center gap-1 text-[11px] font-mono text-text-muted">
                                                <Clock size={12} />
                                                <span>{task.durationMinutes}m</span>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <p className="text-xs text-text-muted italic py-1">
                                      No tasks scheduled for this day (Rest / Spaced Retention).
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-8 rounded-xl border border-dashed border-border text-center mt-4">
                        <p className="text-sm text-text-secondary mb-3">
                          Tasks for Week {selectedWeek.weekNumber} have not been generated yet.
                        </p>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            generateWeek({ planId: activePlan._id, weekNumber: selectedWeek.weekNumber })
                          }
                          isLoading={isGeneratingWeek}
                          className="gap-1.5"
                        >
                          <Sparkles size={14} />
                          <span>Generate Week {selectedWeek.weekNumber} Drills</span>
                        </Button>
                      </div>
                    )}
                  </Card>
                </div>

                {/* RIGHT COLUMN: STICKY SUMMARY CARD (4 cols) */}
                <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
                  <Card className="p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <h4 className="text-sm font-semibold text-text-primary">Week {selectedWeek.weekNumber} Snapshot</h4>
                      <span className="text-xs font-mono text-text-muted">
                        {weekStats.completedTasks}/{weekStats.totalTasks} Done
                      </span>
                    </div>

                    {/* WEEK PROGRESS BAR */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-text-secondary">Completion</span>
                        <span className="font-semibold font-mono text-text-primary">
                          {weekStats.totalTasks > 0
                            ? Math.round((weekStats.completedTasks / weekStats.totalTasks) * 100)
                            : 0}
                          %
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface-raised overflow-hidden border border-border/50">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-300"
                          style={{
                            width: `${
                              weekStats.totalTasks > 0
                                ? (weekStats.completedTasks / weekStats.totalTasks) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* METRICS GRID */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="p-3 rounded-lg bg-surface-raised border border-border">
                        <span className="block text-[11px] font-medium text-text-muted uppercase mb-1">
                          Study Time
                        </span>
                        <p className="text-base font-bold font-mono text-text-primary">
                          {Math.floor(weekStats.totalMinutes / 60)}h {weekStats.totalMinutes % 60}m
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-surface-raised border border-border">
                        <span className="block text-[11px] font-medium text-text-muted uppercase mb-1">
                          Tasks
                        </span>
                        <p className="text-base font-bold font-mono text-text-primary">
                          {weekStats.totalTasks} drills
                        </p>
                      </div>
                    </div>

                    {/* QUICK ACTION BUTTONS */}
                    <div className="pt-2 border-t border-border space-y-2">
                      <Link
                        to="/exam-prep"
                        className="w-full py-2 px-3 rounded-lg bg-primary-light text-primary hover:bg-primary-light/80 text-xs font-semibold flex items-center justify-between no-underline transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <BookOpen size={14} /> Start Daily Drill
                        </span>
                        <ArrowRight size={14} />
                      </Link>

                      <Link
                        to="/review-deck"
                        className="w-full py-2 px-3 rounded-lg bg-surface-raised text-text-primary hover:bg-surface-raised/80 text-xs font-medium flex items-center justify-between no-underline border border-border transition-colors"
                      >
                        <span>Review Leitner Cards</span>
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </Card>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODAL: MANAGE COURSE EXAM DATES */}
        <Modal
          isOpen={isDatesModalOpen}
          onClose={() => setIsDatesModalOpen(false)}
          title="Course Exam Dates (Single Source of Truth)"
          description="Specify upcoming exam dates for each enrolled course. The system dynamically computes your timeline and synchronizes the study plan."
          size="lg"
        >
          <form onSubmit={handleSaveCourseDates} className="space-y-4">
            {coursesList.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-border rounded-xl">
                <p className="text-sm text-text-muted mb-3">
                  You do not have any enrolled courses yet.
                </p>
                <Link
                  to="/courses"
                  onClick={() => setIsDatesModalOpen(false)}
                  className="btn btn-primary btn-sm no-underline inline-block"
                >
                  Browse Course Catalog
                </Link>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {coursesList.map((course) => {
                  const currentDateVal = draftCourseDates[course._id] || '';
                  const daysLeft = getDaysRemaining(currentDateVal);

                  return (
                    <div
                      key={course._id}
                      className="flex items-center justify-between gap-4 p-3 rounded-xl bg-surface-raised border border-border"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-surface border border-border">
                            {course.code}
                          </span>
                          <span className="text-sm font-semibold text-text-primary truncate">
                            {course.title}
                          </span>
                        </div>
                        {currentDateVal ? (
                          <span className={`text-xs ${daysLeft && daysLeft >= 0 ? 'text-success' : 'text-warning'}`}>
                            {daysLeft && daysLeft >= 0 ? `${daysLeft} days until exam` : 'Scheduled date in past'}
                          </span>
                        ) : (
                          <span className="text-xs text-text-muted">
                            No exam date set
                          </span>
                        )}
                      </div>

                      <div className="w-44 shrink-0">
                        <Input
                          type="date"
                          value={currentDateVal}
                          min={todayStr}
                          onChange={(e) =>
                            setDraftCourseDates((prev) => ({
                              ...prev,
                              [course._id]: e.target.value,
                            }))
                          }
                          aria-label={`Exam date for ${course.code}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" type="button" onClick={() => setIsDatesModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                type="submit"
                isLoading={isSavingDates}
                id="btn-save-course-exam-dates"
                disabled={coursesList.length === 0}
                className="gap-1.5"
              >
                <Save size={15} />
                <span>Save All Dates</span>
              </Button>
            </div>
          </form>
        </Modal>

        {/* MODAL: ACADEMIC LEVEL ADVANCEMENT */}
        <Modal
          isOpen={isPromoteOpen}
          onClose={() => setIsPromoteOpen(false)}
          title="Move to Next Academic Level"
          description="Advance your academic track and select your new level curriculum."
          size="lg"
        >
          <form onSubmit={handleSavePromotion} className="space-y-4">
            <div className="flex items-center justify-between p-3.5 bg-primary-light/30 rounded-xl border border-primary/20">
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-text-secondary mb-0.5">
                  Current Level
                </p>
                <p className="text-base font-bold text-primary">
                  {profile?.level || user?.level || '100L'}
                </p>
              </div>
              <div className="text-lg text-primary font-bold">→</div>
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-text-secondary mb-0.5">
                  Advancing To
                </p>
                <p className="text-base font-bold text-primary">
                  {promoteLevel}
                </p>
              </div>
            </div>

            <Select
              label="Select Next Level"
              value={promoteLevel}
              onChange={(e) => {
                const lvl = e.target.value as any;
                setPromoteLevel(lvl);
                loadCoursesForLevel(lvl);
              }}
              options={[
                { value: '200L', label: '200 Level (200L)' },
                { value: '300L', label: '300 Level (300L)' },
                { value: '400L', label: '400 Level (400L)' },
                { value: '500L', label: '500 Level (500L)' },
              ]}
            />

            <Input
              label="Target Upcoming Exam Date"
              type="date"
              value={promoteExamDate}
              min={todayStr}
              onChange={(e) => setPromoteExamDate(e.target.value)}
              helperText="Set an initial upcoming exam deadline for your new level."
            />

            <div className="space-y-2">
              <span className="text-sm font-semibold text-text-primary">
                Select {promoteLevel} Courses to Enroll In:
              </span>
              {isLoadingPromoteCourses ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-10 rounded-lg" />
                  ))}
                </div>
              ) : promoteAvailableCourses.length === 0 ? (
                <p className="text-xs text-text-muted">
                  No courses found for {promoteLevel} in this department.
                </p>
              ) : (
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {promoteAvailableCourses.map((c) => {
                    const isChecked = promoteSelectedCourseIds.includes(c._id);
                    return (
                      <label
                        key={c._id}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-surface-raised border border-border cursor-pointer hover:border-border-hover transition-colors"
                      >
                        <span className="text-xs text-text-primary">
                          <strong className="font-mono">{c.code}</strong>: {c.title}
                        </span>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setPromoteSelectedCourseIds((prev) => [...prev, c._id]);
                            } else {
                              setPromoteSelectedCourseIds((prev) => prev.filter((id) => id !== c._id));
                            }
                          }}
                          className="rounded text-primary focus:ring-primary"
                        />
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" type="button" onClick={() => setIsPromoteOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" isLoading={isUpdatingProfile}>
                Confirm Advancement
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppLayout>
  );
}

export default StudyPlannerRoute;
