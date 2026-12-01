import * as React from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useOnboarding } from '../hooks/useOnboarding';
import { useDocumentTitle } from '../../../shared/hooks/useDocumentTitle';
import { Button } from '../../../shared/components/Button';
import { Select } from '../../../shared/components/Select';
import { Card } from '../../../shared/components/Card';
import { Skeleton } from '../../../shared/components/Skeleton';
import { useSuspenseDepartments } from '../../curriculum/hooks/useCurriculum';
import { curriculumApi } from '../../curriculum/api/curriculum.api';
import { queryKeys } from '../../../shared/queryKeys';
import type { Course } from '../../../types/course.types';
import {
  Sparkles,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  GraduationCap,
  Compass,
  Check,
} from 'lucide-react';

export const OnboardingForm: React.FC = () => {
  useDocumentTitle('Welcome to EduAdapt');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mutateAsync: completeOnboarding } = useOnboarding();
  const { data: departments } = useSuspenseDepartments();

  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [selectedDepartmentId, setSelectedDepartmentId] = React.useState<string>(() => {
    return departments && departments.length > 0 ? departments[0]._id : '';
  });
  const [selectedLevel, setSelectedLevel] = React.useState<'100L' | '200L' | '300L' | '400L' | '500L'>('100L');
  const [courseFilter, setCourseFilter] = React.useState<'MY_LEVEL' | 'ALL'>('MY_LEVEL');
  const [courses, setCourses] = React.useState<Course[]>([]);
  const [selectedCourseIds, setSelectedCourseIds] = React.useState<string[]>([]);
  const [failedCourseIds, setFailedCourseIds] = React.useState<string[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const departmentOptions = departments?.map((d) => ({
    value: d._id,
    label: d.name,
  })) || [];

  const levelOptions = [
    { value: '100L', label: '100 Level (100L) - First Year' },
    { value: '200L', label: '200 Level (200L) - Second Year' },
    { value: '300L', label: '300 Level (300L) - Third Year' },
    { value: '400L', label: '400 Level (400L) - Fourth Year' },
    { value: '500L', label: '500 Level (500L) - Final Year' },
  ];

  const selectedDepartmentName = React.useMemo(() => {
    return departments?.find((d) => d._id === selectedDepartmentId)?.name || 'Department';
  }, [departments, selectedDepartmentId]);

  const numericSelectedLevel = React.useMemo(() => {
    return parseInt(selectedLevel.replace('L', ''), 10);
  }, [selectedLevel]);

  const displayedCourses = React.useMemo(() => {
    if (courseFilter === 'MY_LEVEL') {
      const match = courses.filter((c: Course) => c.level === numericSelectedLevel);
      return match.length > 0 ? match : courses;
    }
    return courses;
  }, [courses, courseFilter, numericSelectedLevel]);

  const handleProceedToStep2 = async () => {
    if (!selectedDepartmentId) {
      setErrorMessage('Please select a department to continue.');
      return;
    }
    setErrorMessage(null);
    setIsLoadingCourses(true);
    setStep(2);

    try {
      const res = await curriculumApi.getDepartmentCourses(selectedDepartmentId);
      const items = res.data?.items || (Array.isArray(res.data) ? res.data : []);
      setCourses(items);

      // Pre-select courses matching the student's chosen academic level
      const matchingLevelCourses = items.filter((c: Course) => c.level === numericSelectedLevel);
      if (matchingLevelCourses.length > 0) {
        setSelectedCourseIds(matchingLevelCourses.map((c: Course) => c._id));
        setCourseFilter('MY_LEVEL');
      } else if (items.length > 0) {
        setSelectedCourseIds(items.map((c: Course) => c._id));
        setCourseFilter('ALL');
      } else {
        setSelectedCourseIds([]);
      }
    } catch (err: any) {
      setCourses([]);
      setErrorMessage(
        err?.response?.data?.message ||
        err?.message ||
        'Failed to load courses for this department.'
      );
    } finally {
      setIsLoadingCourses(false);
    }
  };

  const handleToggleCourse = (courseId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
    setFailedCourseIds((prev) => prev.filter((id) => id !== courseId));
  };

  const handleToggleAllCourses = () => {
    const displayedIds = displayedCourses.map((c) => c._id);
    const allDisplayedSelected = displayedIds.every((id) => selectedCourseIds.includes(id));

    if (allDisplayedSelected) {
      setSelectedCourseIds((prev) => prev.filter((id) => !displayedIds.includes(id)));
    } else {
      setSelectedCourseIds((prev) => Array.from(new Set([...prev, ...displayedIds])));
    }
    setFailedCourseIds([]);
  };

  const handleCompleteSetup = async (retryCourseIds?: string[]) => {
    setIsSubmitting(true);
    setErrorMessage(null);

    const toEnroll = retryCourseIds ?? selectedCourseIds;

    try {
      await completeOnboarding({
        departmentId: selectedDepartmentId,
        level: selectedLevel,
        courseIds: toEnroll,
      });

      setFailedCourseIds([]);

      queryClient.setQueryData(queryKeys.auth.me(), (old: any) => {
        if (!old) return old;
        return {
          ...old,
          departmentId: selectedDepartmentId,
          level: selectedLevel,
          enrolledCourseIds: toEnroll,
          isOnboarded: true,
        };
      });

      await queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      await queryClient.invalidateQueries({ queryKey: ['student', 'enrolled-courses'] });

      setStep(3);
    } catch (err: any) {
      setErrorMessage(
        err?.response?.data?.message ||
        err?.message ||
        'Failed to complete onboarding setup. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkipCourses = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await completeOnboarding({
        departmentId: selectedDepartmentId,
        level: selectedLevel,
        courseIds: [],
      });

      setSelectedCourseIds([]);
      setFailedCourseIds([]);

      queryClient.setQueryData(queryKeys.auth.me(), (old: any) => {
        if (!old) return old;
        return {
          ...old,
          departmentId: selectedDepartmentId,
          level: selectedLevel,
          isOnboarded: true,
        };
      });

      await queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      await queryClient.invalidateQueries({ queryKey: ['student', 'enrolled-courses'] });
      setStep(3);
    } catch (err: any) {
      setErrorMessage(
        err?.response?.data?.message ||
        err?.message ||
        'Failed to save department. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCoursesList = React.useMemo(() => {
    return courses.filter((c) => selectedCourseIds.includes(c._id));
  }, [courses, selectedCourseIds]);

  return (
    <div className="w-full max-w-xl mx-auto space-y-6">
      {/* ── STEP PROGRESS BAR ── */}
      <nav aria-label="Onboarding Progress" className="flex items-center justify-center gap-2 mb-6">
        {[
          { num: 1, label: 'Department' },
          { num: 2, label: 'Courses' },
          { num: 3, label: 'Ready' },
        ].map((s, idx) => (
          <React.Fragment key={s.num}>
            {idx > 0 && (
              <div
                className={`w-8 h-0.5 rounded-full transition-colors duration-200 ${
                  step >= s.num ? 'bg-primary' : 'bg-border'
                }`}
              />
            )}
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 border ${
                step === s.num
                  ? 'bg-primary-light text-primary border-primary ring-2 ring-primary/20 shadow-xs'
                  : step > s.num
                  ? 'bg-surface-raised text-text-primary border-border'
                  : 'bg-transparent text-text-muted border-border'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  step >= s.num ? 'bg-primary text-white' : 'bg-border text-text-muted'
                }`}
              >
                {step > s.num ? <Check size={10} strokeWidth={3} /> : s.num}
              </span>
              <span>{s.label}</span>
            </div>
          </React.Fragment>
        ))}
      </nav>

      {/* ── STEP 1: WELCOME & DEPARTMENT ── */}
      {step === 1 && (
        <div className="space-y-6">
          <div className="text-center space-y-1">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-text-primary">
              Welcome to EduAdapt
            </h1>
            <p className="text-sm text-text-secondary">
              Let's personalize your learning experience in two quick steps.
            </p>
          </div>

          {/* Adaptive Engine Explanation Callout */}
          <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border border-l-4 border-l-primary flex gap-3.5 items-start shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
              <Sparkles size={20} />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-text-primary m-0">
                Questions adapt to your skill in real-time
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed m-0">
                As you practice, question difficulty dynamically adjusts based on your performance. Answer correctly to unlock higher challenges, or receive targeted practice to reinforce foundational concepts.
              </p>
            </div>
          </div>

          <Card className="p-5 sm:p-6 space-y-4">
            <Select
              label="Primary Department"
              id="departmentId"
              options={departmentOptions}
              value={selectedDepartmentId}
              onChange={(e) => setSelectedDepartmentId(e.target.value)}
            />
            <Select
              label="Academic Level"
              id="academicLevel"
              options={levelOptions}
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value as any)}
            />
            <p className="text-xs text-text-muted m-0">
              This specifies your academic focus and tailors the course curriculum and difficulty to your year.
            </p>
          </Card>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-danger/10 border border-rose-500/30 text-danger text-xs text-center font-medium">
              {errorMessage}
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-full shadow-xs"
            onClick={handleProceedToStep2}
          >
            <span>Continue to Choose Courses</span>
            <ArrowRight size={16} className="ml-1.5" />
          </Button>
        </div>
      )}

      {/* ── STEP 2: COURSE SELECTION ── */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="text-center space-y-1">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-text-primary">
              Choose Your Courses
            </h1>
            <p className="text-sm text-text-secondary">
              Select courses in <strong className="text-text-primary">{selectedDepartmentName}</strong> ({selectedLevel}) to begin preparing for.
            </p>
          </div>

          {isLoadingCourses ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-18 rounded-xl" />
              ))}
            </div>
          ) : courses.length === 0 ? (
            <Card className="py-12 text-center space-y-3 border-dashed">
              <Compass size={32} className="mx-auto text-text-muted" />
              <p className="text-sm font-semibold text-text-primary m-0">
                No courses listed yet for this department
              </p>
              <p className="text-xs text-text-muted m-0">
                You can complete your profile setup now and add courses anytime in your account.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {/* Level Filter Switcher */}
              <div className="flex items-center justify-between flex-wrap gap-2 py-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCourseFilter('MY_LEVEL')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer border transition-all ${
                      courseFilter === 'MY_LEVEL'
                        ? 'bg-primary-light text-primary border-primary shadow-xs'
                        : 'bg-surface text-text-secondary border-border hover:bg-surface-raised hover:text-text-primary'
                    }`}
                  >
                    Recommended for {selectedLevel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCourseFilter('ALL')}
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer border transition-all ${
                      courseFilter === 'ALL'
                        ? 'bg-primary-light text-primary border-primary shadow-xs'
                        : 'bg-surface text-text-secondary border-border hover:bg-surface-raised hover:text-text-primary'
                    }`}
                  >
                    All Courses ({courses.length})
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-text-muted font-medium">
                    {selectedCourseIds.length} of {courses.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleAllCourses}
                    className="text-xs font-semibold text-primary hover:underline bg-transparent border-none cursor-pointer p-0"
                  >
                    {displayedCourses.every((c) => selectedCourseIds.includes(c._id))
                      ? 'Deselect Visible'
                      : 'Select Visible'}
                  </button>
                </div>
              </div>

              <div
                className="space-y-2 max-h-84 overflow-y-auto pr-1"
                role="group"
                aria-label="Available Courses"
              >
                {displayedCourses.map((course) => {
                  const isSelected = selectedCourseIds.includes(course._id);
                  const isFailed = failedCourseIds.includes(course._id);
                  const isCurrentLevel = course.level === numericSelectedLevel;
                  return (
                    <label
                      key={course._id}
                      htmlFor={`course-checkbox-${course._id}`}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isFailed
                          ? 'border-danger bg-danger/5'
                          : isSelected
                          ? 'border-primary bg-primary-light shadow-xs'
                          : 'border-border bg-surface hover:border-border-hover'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-primary-light text-primary'
                              : 'bg-surface-raised text-text-secondary'
                          }`}
                        >
                          <BookOpen size={16} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-xs text-text-primary">
                              {course.code}
                            </span>
                            {course.level && (
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full border ${
                                  isCurrentLevel
                                    ? 'bg-primary-light text-primary border-primary-border'
                                    : 'bg-surface-raised text-text-muted border-border'
                                }`}
                              >
                                {course.level}L
                              </span>
                            )}
                            <span className="font-semibold text-xs text-text-primary truncate">
                              {course.title}
                            </span>
                          </div>
                          {course.description && (
                            <p className="text-[11px] text-text-muted truncate mt-0.5 m-0">
                              {course.description}
                            </p>
                          )}
                          {isFailed && (
                            <p className="text-[11px] text-danger font-semibold mt-0.5 m-0">
                              Enrollment failed. Click Retry below.
                            </p>
                          )}
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        id={`course-checkbox-${course._id}`}
                        checked={isSelected}
                        onChange={() => handleToggleCourse(course._id)}
                        className="w-4.5 h-4.5 rounded accent-primary cursor-pointer shrink-0"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-xl bg-danger/10 border border-rose-500/30 text-danger text-xs text-center font-medium">
              {errorMessage}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  setStep(1);
                  setErrorMessage(null);
                }}
                disabled={isSubmitting}
              >
                <ArrowLeft size={16} className="mr-1.5" /> Back
              </Button>
              {failedCourseIds.length > 0 ? (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="flex-1 shadow-xs"
                  onClick={() => handleCompleteSetup(failedCourseIds)}
                  isLoading={isSubmitting}
                >
                  Retry Failed Courses ({failedCourseIds.length})
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="flex-1 shadow-xs"
                  onClick={() => handleCompleteSetup()}
                  isLoading={isSubmitting}
                >
                  {selectedCourseIds.length > 0 ? 'Enroll & Complete Setup' : 'Complete Setup'}
                </Button>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full text-xs text-text-muted"
              onClick={handleSkipCourses}
              disabled={isSubmitting}
            >
              Skip course selection for now
            </Button>
          </div>
        </div>
      )}

      {/* ── STEP 3: SETUP COMPLETE & CLEAR CALL TO ACTION ── */}
      {step === 3 && (
        <div className="space-y-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-success-light text-success flex items-center justify-center mx-auto ring-8 ring-success/10 shadow-xs">
            <CheckCircle2 size={36} />
          </div>

          <div className="space-y-1">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-text-primary">
              You're all set!
            </h1>
            <p className="text-sm text-text-secondary max-w-md mx-auto">
              Your workspace is ready in <strong className="text-text-primary">{selectedDepartmentName}</strong> ({selectedLevel}) with{' '}
              <strong className="text-text-primary">{selectedCourseIds.length} enrolled course{selectedCourseIds.length === 1 ? '' : 's'}</strong>.
            </p>
          </div>

          {selectedCoursesList.length > 0 && (
            <div className="flex flex-wrap gap-1.5 justify-center p-3 bg-surface rounded-xl border border-border">
              {selectedCoursesList.map((c) => (
                <span
                  key={c._id}
                  className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-surface-raised text-text-primary border border-border"
                >
                  {c.code}
                </span>
              ))}
            </div>
          )}

          <Card className="p-5 text-left space-y-2 border-primary-border bg-primary-light">
            <div className="flex items-center gap-2 text-primary font-semibold text-sm">
              <GraduationCap size={18} />
              <span>Next step: Calibrate your initial skill rating</span>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed m-0">
              Take your first practice session or diagnostic exam. As you solve questions, the adaptive algorithm measures your answers and tailors difficulty for every topic.
            </p>
          </Card>

          <div className="space-y-2.5">
            <Button
              type="button"
              variant="primary"
              size="lg"
              className="w-full shadow-xs"
              onClick={() => navigate({ to: '/exam-prep' })}
            >
              <span>Start First Practice Session</span>
              <ArrowRight size={16} className="ml-1.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="md"
              className="w-full text-xs text-text-secondary"
              onClick={() => navigate({ to: '/dashboard' })}
            >
              Explore Student Dashboard
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
