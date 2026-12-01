import * as React from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { AppLayout } from '../../shared/components/layout/AppLayout';
import { useCourseTopics, useCourse } from '../../features/curriculum/hooks/useCurriculum';
import { useTopbar } from '../../shared/hooks/useTopbar';
import { useStartSession } from '../../features/practice-session/hooks/usePractice';
import { useStudentProfile, useEnrollCourse } from '../../features/profile/hooks/useProfile';
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle';
import { Button } from '../../shared/components/Button';
import { Badge } from '../../shared/components/Badge';
import { Card } from '../../shared/components/Card';
import { Skeleton } from '../../shared/components/Skeleton';
import { ErrorState } from '../../shared/components/ErrorState';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { ProgressBar } from '../../shared/components/ProgressBar';
import { 
  CheckCircle2, 
  ChevronRight, 
  BookOpen, 
  Layers, 
  ArrowLeft, 
  SlidersHorizontal,
  Zap,
  Timer,
  Search
} from 'lucide-react';
import type { Topic } from '../../types/topic.types';
import type { BadgeVariant } from '../../shared/components/Badge';
import type { QuestionTypeMix } from '../../types/practice.types';
import { PracticeConfigModal } from '../../features/practice-session/components/PracticeConfigModal';
import { requireAuth } from '../../features/auth/utils/authGuard';

// Helper to determine Elo tier
const getMasteryBadge = (elo: number = 0): { label: string; variant: BadgeVariant } => {
  if (elo < 1000) return { label: 'Beginner', variant: 'neutral' };
  if (elo < 1200) return { label: 'Developing', variant: 'info' };
  if (elo < 1400) return { label: 'Competent', variant: 'success' };
  if (elo < 1600) return { label: 'Proficient', variant: 'primary' };
  return { label: 'Advanced', variant: 'primary' };
};

export const Route = createFileRoute('/courses/$courseId')({
  beforeLoad: async ({ context }) => {
    return requireAuth(context, {
      allowedRoles: ['student', 'admin', 'superAdmin'],
    });
  },
  component: CourseDetails,
});

function CourseDetails() {
  const { courseId } = Route.useParams();
  const navigate = useNavigate();

  const { data: course, isLoading: isCourseLoading } = useCourse(courseId);
  const courseCode = course?.code || 'Course';
  const courseTitle = course?.title ? `${course.code}: ${course.title}` : 'Course Details';

  useDocumentTitle(courseTitle);

  useTopbar({
    title: courseTitle,
    breadcrumbs: [
      { label: 'Courses', to: '/courses' },
      { label: courseCode },
    ],
  });

  const {
    data: topicsData,
    isLoading: isTopicsLoading,
    error,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useCourseTopics(courseId);

  const { data: profile } = useStudentProfile();
  const { mutate: enrollCourse, isPending: isEnrolling } = useEnrollCourse();
  const [isEnrollModalOpen, setIsEnrollModalOpen] = React.useState(false);
  const [topicSearch, setTopicSearch] = React.useState('');

  const isEnrolled = React.useMemo(() => {
    if (!profile?.enrolledCourses) return false;
    return profile.enrolledCourses.some((c: any) =>
      typeof c === 'string' ? c === courseId : c._id === courseId
    );
  }, [profile, courseId]);

  const allTopics: Topic[] = React.useMemo(() => {
    return topicsData?.pages.flatMap((page) => page.items) || [];
  }, [topicsData]);

  const filteredTopics = React.useMemo(() => {
    if (!topicSearch.trim()) return allTopics;
    const q = topicSearch.toLowerCase();
    return allTopics.filter((t) => t.name.toLowerCase().includes(q));
  }, [allTopics, topicSearch]);

  const { mutate: startSession, isPending: isStarting } = useStartSession();
  const isStartingRef = React.useRef(false);
  const [isImmediateStarting, setIsImmediateStarting] = React.useState(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = React.useState(false);

  const handleStartCustomSession = (totalQuestions: number, questionType: QuestionTypeMix) => {
    if (isStartingRef.current || isStarting) return;
    isStartingRef.current = true;
    setIsImmediateStarting(true);

    startSession(
      { courseId, totalQuestions, questionType, mode: totalQuestions >= 40 ? 'mock' : 'quick' },
      {
        onSuccess: (response) => {
          setIsConfigModalOpen(false);
          navigate({ to: '/exam/$sessionId', params: { sessionId: response.data.session._id } });
        },
        onError: () => {
          isStartingRef.current = false;
          setIsImmediateStarting(false);
        },
      }
    );
  };

  const handleStartPractice = () => {
    if (isStartingRef.current || isStarting) return;
    isStartingRef.current = true;
    setIsImmediateStarting(true);

    startSession(
      { courseId, totalQuestions: 10, mode: 'quick' },
      {
        onSuccess: (response) => {
          navigate({ to: '/exam/$sessionId', params: { sessionId: response.data.session._id } });
        },
        onError: () => {
          isStartingRef.current = false;
          setIsImmediateStarting(false);
        },
      }
    );
  };

  const handleStartExam = () => {
    if (isStartingRef.current || isStarting) return;
    isStartingRef.current = true;
    setIsImmediateStarting(true);

    startSession(
      { courseId, totalQuestions: 40, mode: 'mock' },
      {
        onSuccess: (response) => {
          navigate({ to: '/exam/$sessionId', params: { sessionId: response.data.session._id } });
        },
        onError: () => {
          isStartingRef.current = false;
          setIsImmediateStarting(false);
        },
      }
    );
  };

  const handleConfirmEnroll = () => {
    enrollCourse(courseId, {
      onSuccess: () => {
        setIsEnrollModalOpen(false);
      },
    });
  };

  const isLoading = isCourseLoading || isTopicsLoading;

  if (isLoading) {
    return (
      <AppLayout>
        <div className="w-full space-y-6 pb-16">
          <Skeleton className="h-56 rounded-2xl" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error || !course) {
    return (
      <AppLayout>
        <div className="w-full py-12">
          <ErrorState message="Failed to load course details. Please verify your connection." />
        </div>
      </AppLayout>
    );
  }

  const derivedLevel = course.level
    ? `${course.level} Level`
    : course.code?.match(/(\d{3,})/)?.[1]
    ? `${Math.floor(parseInt(course.code.match(/(\d{3,})/)![1], 10) / 100) * 100} Level`
    : 'Undergraduate';

  return (
    <AppLayout>
      <div className="w-full space-y-6 pb-16">

        {/* ── Modern Course Hero Card ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-surface to-surface-raised border border-border p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            
            <div className="flex-1 min-w-0 space-y-3">
              {/* Badges strip */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary text-white shadow-xs">
                  {course.code}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-raised border border-border text-text-secondary">
                  {derivedLevel}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-raised border border-border text-text-secondary inline-flex items-center gap-1">
                  <Layers size={12} />
                  {allTopics.length} {allTopics.length === 1 ? 'Topic' : 'Topics'}
                </span>
                {isEnrolled ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 inline-flex items-center gap-1">
                    <CheckCircle2 size={12} /> Enrolled
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-raised border border-border text-text-muted">
                    Not Enrolled
                  </span>
                )}
              </div>

              {/* Title & Description */}
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary m-0 mb-1 font-sans">
                  {course.title}
                </h1>
                <p className="text-xs sm:text-sm text-text-secondary m-0 leading-relaxed max-w-3xl">
                  {course.description || 'Master all curriculum topics through adaptive question calibration and exam simulations.'}
                </p>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 flex-wrap">
              {!isEnrolled ? (
                <>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => setIsEnrollModalOpen(true)}
                    className="shadow-xs"
                  >
                    Enroll in Course
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => setIsConfigModalOpen(true)}
                    isLoading={isStarting || isImmediateStarting}
                    disabled={isStarting || isImmediateStarting}
                    className="text-xs"
                  >
                    <SlidersHorizontal size={14} className="mr-1.5" /> Customize Practice...
                  </Button>
                  <Button
                    variant="ghost"
                    size="md"
                    onClick={handleStartPractice}
                    isLoading={isStarting || isImmediateStarting}
                    disabled={isStarting || isImmediateStarting}
                    className="text-xs"
                  >
                    Quick Drill (10 Qs)
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => setIsConfigModalOpen(true)}
                    isLoading={isStarting || isImmediateStarting}
                    disabled={isStarting || isImmediateStarting}
                    className="text-xs shadow-xs"
                  >
                    <SlidersHorizontal size={14} className="mr-1.5" /> Choose Question Count...
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={handleStartPractice}
                    isLoading={isStarting || isImmediateStarting}
                    disabled={isStarting || isImmediateStarting}
                    className="text-xs"
                  >
                    <Zap size={14} className="mr-1 text-primary" /> Quick (10 Qs)
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={handleStartExam}
                    isLoading={isStarting || isImmediateStarting}
                    disabled={isStarting || isImmediateStarting}
                    className="text-xs"
                  >
                    <Timer size={14} className="mr-1 text-warning" /> Mock Exam (40 Qs)
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ── Curriculum Topics Section ── */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-text-primary m-0 flex items-center gap-2">
                <BookOpen size={18} className="text-primary" /> Curriculum Topics
              </h2>
              <span className="text-xs font-mono font-medium text-text-muted">
                ({filteredTopics.length} available)
              </span>
            </div>

            {/* Topic Search Bar */}
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder="Filter topics..."
                value={topicSearch}
                onChange={(e) => setTopicSearch(e.target.value)}
                className="w-full h-8 pl-8 pr-3 text-xs rounded-lg border border-border bg-surface text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {allTopics.length === 0 ? (
            <Card className="p-10 text-center border-dashed space-y-2">
              <BookOpen size={32} className="text-text-muted mx-auto mb-1" />
              <p className="text-sm font-semibold text-text-primary m-0">
                No topics available for this course yet
              </p>
              <p className="text-xs text-text-secondary m-0 max-w-sm mx-auto">
                The curriculum for this course is being curated. Check back soon or explore other department courses.
              </p>
              <div className="pt-2">
                <Button variant="outline" size="sm" onClick={() => navigate({ to: '/courses' })}>
                  <ArrowLeft size={13} className="mr-1" /> Back to Courses
                </Button>
              </div>
            </Card>
          ) : filteredTopics.length === 0 ? (
            <Card className="p-8 text-center space-y-2">
              <p className="text-xs font-semibold text-text-primary">
                No topics match "{topicSearch}"
              </p>
              <Button variant="ghost" size="sm" onClick={() => setTopicSearch('')} className="text-xs">
                Clear filter
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {filteredTopics.map((topic: Topic, index: number) => {
                const mastery = getMasteryBadge(0);
                const topicOrder = topic.order || index + 1;
                const questionsCount = 15;

                return (
                  <button
                    key={topic._id}
                    type="button"
                    onClick={handleStartPractice}
                    disabled={isStarting || isImmediateStarting}
                    className="w-full text-left p-4 rounded-xl border border-border bg-surface hover:bg-surface-raised hover:border-primary-border transition-all flex items-center justify-between gap-4 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 shadow-xs"
                  >
                    {/* Left: Index badge & topic name */}
                    <div className="flex items-center gap-3.5 flex-1 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-surface-raised border border-border flex items-center justify-center text-xs font-bold font-mono text-text-secondary shrink-0 group-hover:bg-primary-light group-hover:text-primary group-hover:border-primary-border transition-colors">
                        {topicOrder}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm sm:text-base font-semibold text-text-primary m-0 truncate group-hover:text-primary transition-colors">
                          {topic.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[11px] text-text-muted">
                            Topic #{topicOrder}
                          </span>
                          <span aria-hidden="true" className="text-border">·</span>
                          <span className="text-[11px] text-text-muted tabular-nums">
                            ~{questionsCount} question pool
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Badge, Mastery bar, and chevron */}
                    <div className="flex items-center gap-4 sm:gap-6 shrink-0">
                      <Badge variant={mastery.variant} size="sm">
                        {mastery.label}
                      </Badge>

                      <div className="hidden md:flex flex-col items-end w-24">
                        <div className="w-full">
                          <ProgressBar progress={0} size="sm" variant="primary" />
                        </div>
                        <span className="text-[10px] text-text-muted mt-1 uppercase font-mono font-medium">
                          0% Mastered
                        </span>
                      </div>

                      <ChevronRight
                        size={17}
                        className="text-text-muted group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {hasNextPage && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchNextPage()}
                isLoading={isFetchingNextPage}
                disabled={isFetchingNextPage}
                className="text-xs"
              >
                Load More Topics
              </Button>
            </div>
          )}
        </section>

        {/* ── Practice Session Configuration Modal ── */}
        <PracticeConfigModal
          isOpen={isConfigModalOpen}
          onClose={() => setIsConfigModalOpen(false)}
          courseTitle={course.title}
          courseCode={course.code}
          onStart={handleStartCustomSession}
          isStarting={isStarting || isImmediateStarting}
        />
        <ConfirmDialog
          isOpen={isEnrollModalOpen}
          title="Enroll in Course"
          message={`Would you like to enroll in ${course.code}: ${course.title}? It will be added to your study dashboard and curriculum tracking.`}
          confirmText="Confirm Enrollment"
          onConfirm={handleConfirmEnroll}
          onCancel={() => setIsEnrollModalOpen(false)}
          isPending={isEnrolling}
        />

      </div>
    </AppLayout>
  );
}
