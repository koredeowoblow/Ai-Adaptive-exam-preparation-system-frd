import * as React from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useDepartmentCourses } from '../../curriculum/hooks/useCurriculum';
import { useStartSession } from '../../practice-session/hooks/usePractice';
import type { Course } from '../../../types/course.types';
import type { QuestionTypeMix } from '../../../types/practice.types';
import { Skeleton } from '../../../shared/components/Skeleton';
import { EmptyState } from '../../../shared/components/EmptyState';
import { ErrorState } from '../../../shared/components/ErrorState';
import { Stepper } from '../../../shared/components/Stepper';
import { Badge } from '../../../shared/components/Badge';
import { Button } from '../../../shared/components/Button';
import { Card } from '../../../shared/components/Card';
import { SectionHeader } from '../../../shared/components/SectionHeader';
import { SegmentedControl } from '../../../shared/components/SegmentedControl';
import {
  ArrowLeft,
  HelpCircle,
  AlertTriangle,
  BookCheck,
  ListChecks,
  Blend,
  Timer,
  Sparkles,
  ArrowRight,
  BookOpen,
  Info,
} from 'lucide-react';
import { useAuth } from '../../auth/hooks/useAuth';
import { QuestionCountPicker } from '../../practice-session/components/QuestionCountPicker';

type WizardStep = 'level' | 'course';

const LEVELS = [
  { value: 100, label: '100 Level', description: 'Year 1 Foundation', explanation: 'First-year foundational general and introductory department courses.' },
  { value: 200, label: '200 Level', description: 'Year 2 Core', explanation: 'Second-year core departmental requirements and introductory theory.' },
  { value: 300, label: '300 Level', description: 'Year 3 Intermediate', explanation: 'Third-year intermediate courses, algorithms, and practical applications.' },
  { value: 400, label: '400 Level', description: 'Year 4 Advanced', explanation: 'Fourth-year advanced specializations, research, and project preparation.' },
  { value: 500, label: '500 Level', description: 'Year 5 Professional', explanation: 'Fifth-year engineering and professional practice curriculum.' },
];

/** Mirror of backend ACADEMIC_LEVELS config for UI display only. */
const LEVEL_CAPS: Record<string, { theoryCap: number; totalCap: number }> = {
  '100L': { theoryCap: 2,  totalCap: 40 },
  '200L': { theoryCap: 4,  totalCap: 40 },
  '300L': { theoryCap: 8,  totalCap: 40 },
  '400L': { theoryCap: 16, totalCap: 40 },
  '500L': { theoryCap: 16, totalCap: 40 },
};

function getCourseLevel(code: string): number {
  const match = code.match(/(\d{3,})/);
  if (!match) return 0;
  return Math.floor(parseInt(match[1], 10) / 100) * 100;
}

// ── Level Step ───────────────────────────────────────────────────────────────
interface LevelStepProps {
  onSelect: (level: number) => void;
  departmentId: string;
  studentLevelNum: number;
}

const LevelStep: React.FC<LevelStepProps> = ({ onSelect, departmentId, studentLevelNum }) => {
  const { data: allCoursesData, isLoading, isError, refetch } = useDepartmentCourses(departmentId);
  const courses = React.useMemo(() => allCoursesData?.pages.flatMap((p) => p.items) || [], [allCoursesData]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
        <div className="lg:col-span-4">
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        message="Unable to load courses for your department. Please check your connection."
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Grid: 4 columns for active levels + 5th muted card */}
      <div className="lg:col-span-8 space-y-4">
        <SectionHeader
          title="Select Academic Year"
          description="Courses and question difficulty calibrate to the chosen academic curriculum level."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {LEVELS.map((level) => {
            const levelCourses = courses.filter((c) => getCourseLevel(c.code) === level.value);
            const hasCourses = levelCourses.length > 0;
            const isStudentLevel = level.value === studentLevelNum;
            const is500L = level.value === 500;

            if (!hasCourses) {
              return (
                <div
                  key={level.value}
                  className="rounded-xl border border-dashed border-border/80 bg-surface-raised/40 p-4 flex flex-col justify-between select-none opacity-50"
                  aria-disabled="true"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-2xl font-bold tabular-nums text-text-muted">
                        {level.value}L
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted bg-surface-raised px-1.5 py-0.5 rounded border border-border">
                        {is500L ? '4-yr track' : 'In prep'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-text-muted m-0 mb-1">
                      {level.description}
                    </p>
                    <p className="text-[11px] text-text-muted/80 m-0">
                      {is500L ? 'Not applicable for 4-year program' : 'Curriculum in development'}
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <button
                key={level.value}
                type="button"
                onClick={() => onSelect(level.value)}
                className={`rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer group flex flex-col justify-between ${
                  isStudentLevel
                    ? 'bg-surface border-primary ring-2 ring-primary/20 shadow-1'
                    : 'bg-surface border-border hover:border-border-hover hover:shadow-1 hover:-translate-y-0.5'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl font-bold tabular-nums text-text-primary group-hover:text-primary transition-colors">
                      {level.value}L
                    </span>
                    {isStudentLevel && (
                      <Badge variant="primary" size="sm">
                        Your level
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-text-primary m-0 mb-1">
                    {level.description}
                  </p>
                  <p className="text-xs text-text-secondary m-0">
                    {levelCourses.length} {levelCourses.length === 1 ? 'course' : 'courses'} available
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between text-xs text-text-muted">
                  <span className="font-mono text-[11px] truncate">
                    {levelCourses.slice(0, 2).map((c) => c.code).join(', ')}
                  </span>
                  <ArrowRight size={13} className="text-text-muted group-hover:text-primary transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Column: Helper Panel ("Not sure which level to pick?") */}
      <div className="lg:col-span-4 space-y-4">
        <Card compact className="space-y-3.5 bg-surface-raised/30 border-border">
          <div className="flex items-center gap-2 text-primary">
            <HelpCircle size={17} />
            <h3 className="text-sm font-semibold text-text-primary m-0">
              Not sure which level to pick?
            </h3>
          </div>

          <p className="text-xs text-text-secondary m-0 leading-relaxed">
            Your university program organizes curricula by academic level. Questions match current coursework benchmarks.
          </p>

          <div className="space-y-2 text-xs divide-y divide-border/60 pt-1">
            {LEVELS.slice(0, 4).map((lvl) => (
              <div key={lvl.value} className="pt-2 first:pt-0 flex gap-2 items-start">
                <span className="font-semibold text-text-primary shrink-0 w-10">
                  {lvl.value}L:
                </span>
                <span className="text-text-secondary leading-tight">
                  {lvl.explanation}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-border/60 flex items-center gap-2 text-[11px] text-text-muted">
            <Info size={13} className="shrink-0 text-text-secondary" />
            <span>Select your current year or review previous levels anytime.</span>
          </div>
        </Card>
      </div>
    </div>
  );
};

// ── Course Step ──────────────────────────────────────────────────────────────
interface CourseStepProps {
  departmentId: string;
  level: number;
  studentLevel: string;
  onSelect: (course: Course, totalQuestions: number, questionType: QuestionTypeMix, mode: 'quick' | 'mock') => void;
  onBack: () => void;
  isStarting: boolean;
}

const CourseStep: React.FC<CourseStepProps> = ({
  departmentId,
  level,
  studentLevel,
  onSelect,
  onBack,
  isStarting,
}) => {
  const [sessionMode, setSessionMode] = React.useState<'quick' | 'mock'>('quick');
  const [questionType, setQuestionType] = React.useState<QuestionTypeMix>('MIXED');
  const [questionCount, setQuestionCount] = React.useState<number>(10);
  const levelCaps = LEVEL_CAPS[studentLevel] ?? LEVEL_CAPS['100L'];

  const {
    data: allCoursesData,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useDepartmentCourses(departmentId);

  const allCoursesItems = React.useMemo(() => {
    return allCoursesData?.pages.flatMap((page) => page.items) || [];
  }, [allCoursesData]);

  const filteredCourses = React.useMemo(() => {
    return allCoursesItems
      .filter((c: Course) => getCourseLevel(c.code) === level)
      .sort((a: Course, b: Course) => (a.code || '').localeCompare(b.code || ''));
  }, [allCoursesItems, level]);

  if (isError) {
    return (
      <ErrorState
        message="Unable to load courses for your department. Please check your connection."
        onRetry={() => refetch()}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* ── Toolbar: Level Header + Mode Controls ── */}
      <Card compact className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-border/70">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={onBack} className="h-8 px-2.5 text-xs">
              <ArrowLeft size={14} className="mr-1" /> Change Level
            </Button>
            <div className="h-4 w-px bg-border" />
            <span className="text-sm font-semibold text-text-primary">
              Level {level} Courses ({filteredCourses.length})
            </span>
          </div>

          {/* Academic Policy Pill */}
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <Badge variant="neutral" size="sm">Policy</Badge>
            <span>Cap: <strong className="text-text-primary">{levelCaps.totalCap} Qs</strong></span>
            <span>•</span>
            <span>Theory max: <strong className="text-text-primary">{levelCaps.theoryCap} Qs</strong></span>
          </div>
        </div>

        {/* Segmented Controls for Mode & Format */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-text-muted block">
              Practice Mode
            </label>
            <SegmentedControl<'quick' | 'mock'>
              value={sessionMode}
              onChange={(val) => {
                setSessionMode(val);
                if (val === 'mock') {
                  setQuestionCount(levelCaps.totalCap);
                } else {
                  setQuestionCount(10);
                }
              }}
              options={[
                { value: 'quick', label: 'Adaptive Practice', icon: <Sparkles size={14} /> },
                { value: 'mock', label: 'Mock Exam Simulation', icon: <Timer size={14} /> },
              ]}
              className="w-full"
            />
          </div>

          <div className="lg:col-span-7 space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-text-muted block">
              Question Format
            </label>
            <SegmentedControl<QuestionTypeMix>
              value={questionType}
              onChange={setQuestionType}
              options={[
                { value: 'MIXED', label: 'Mixed', icon: <Blend size={14} /> },
                { value: 'OBJECTIVE_ONLY', label: 'Objective Only', icon: <ListChecks size={14} /> },
                { value: 'THEORY_ONLY', label: 'Theory Only', icon: <BookCheck size={14} /> },
              ]}
              className="w-full"
            />
          </div>
        </div>

        {/* Dynamic Parameter Bar */}
        {sessionMode === 'quick' ? (
          <div className="pt-2 border-t border-border/60">
            <QuestionCountPicker
              value={questionCount}
              onChange={setQuestionCount}
              maxCap={levelCaps.totalCap}
              theoryCap={levelCaps.theoryCap}
              questionType={questionType}
            />
          </div>
        ) : (
          <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-text-secondary bg-warning-light/30 p-2.5 rounded-lg border border-warning/20">
            <span className="flex items-center gap-1.5 font-medium text-warning">
              <Timer size={14} /> Proctored Full-Length Simulation
            </span>
            <span className="font-semibold text-text-primary tabular-nums">
              {levelCaps.totalCap} Questions • Continuous Timer
            </span>
          </div>
        )}
      </Card>

      {/* ── Course Cards Grid ── */}
      {filteredCourses.length === 0 ? (
        <Card className="py-12 text-center space-y-3">
          <BookOpen size={32} className="mx-auto text-text-muted" />
          <h3 className="text-base font-semibold text-text-primary m-0">
            No courses found for Level {level}
          </h3>
          <p className="text-xs text-text-secondary m-0 max-w-sm mx-auto">
            Your department curriculum doesn't have active course entries registered for this level yet.
          </p>
          <Button variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft size={14} className="mr-1.5" /> Back to Level Selection
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {filteredCourses.map((course: Course) => (
            <Card
              key={course._id}
              compact
              className="flex flex-col justify-between hover:border-border-hover transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="neutral" size="sm" className="font-mono">
                    {course.code}
                  </Badge>
                  <span className="text-[11px] text-text-muted font-medium">
                    Level {course.level || level}
                  </span>
                </div>

                <h3 className="text-sm font-semibold text-text-primary m-0 line-clamp-2 leading-snug">
                  {course.title}
                </h3>

                {course.description && (
                  <p className="text-xs text-text-secondary m-0 line-clamp-2 leading-relaxed">
                    {course.description}
                  </p>
                )}
              </div>

              <div className="pt-3.5 mt-3 border-t border-border/60 flex items-center justify-between gap-2">
                <span className="text-xs text-text-muted">
                  {sessionMode === 'mock' ? 'Timed Exam' : `${questionCount} Qs Session`}
                </span>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onSelect(course, questionCount, questionType, sessionMode)}
                  disabled={isStarting}
                  className="shadow-xs"
                >
                  {isStarting ? (
                    'Starting...'
                  ) : sessionMode === 'mock' ? (
                    <>
                      <Timer size={13} className="mr-1.5" /> Launch Mock
                    </>
                  ) : (
                    <>
                      <span>Start Practice</span>
                      <ArrowRight size={13} className="ml-1.5" />
                    </>
                  )}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {hasNextPage && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            isLoading={isFetchingNextPage}
          >
            Load More Courses
          </Button>
        </div>
      )}
    </div>
  );
};

// ── Wizard Root ──────────────────────────────────────────────────────────────
export const ExamWizard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { mutate: startSession, isPending: isStarting } = useStartSession();
  const isStartingRef = React.useRef(false);
  const [isImmediateStarting, setIsImmediateStarting] = React.useState(false);

  const studentLevel = user?.level ?? '100L';
  const studentLevelNum = parseInt(studentLevel.replace(/\D/g, ''), 10) || 100;

  const [step, setStep] = React.useState<WizardStep>('level');
  const [selectedLevel, setSelectedLevel] = React.useState<number>(studentLevelNum);

  const handleLevelSelect = (level: number) => {
    setSelectedLevel(level);
    setStep('course');
  };

  const handleCourseSelect = (
    course: Course,
    totalQuestions: number,
    questionType: QuestionTypeMix,
    mode: 'quick' | 'mock' = 'quick'
  ) => {
    if (isStartingRef.current || isStarting) return;
    isStartingRef.current = true;
    setIsImmediateStarting(true);

    startSession(
      { courseId: course._id, totalQuestions, questionType, mode },
      {
        onSuccess: (response) => {
          if (response.data.clampedMessage) {
            try {
              sessionStorage.setItem(`exam_clamped_message_${response.data.session._id}`, response.data.clampedMessage);
            } catch {
              // Ignore storage failure
            }
          }
          navigate({ to: '/exam/$sessionId', params: { sessionId: response.data.session._id } });
        },
        onError: () => {
          isStartingRef.current = false;
          setIsImmediateStarting(false);
        },
      }
    );
  };

  if (!user?.departmentId) {
    return (
      <EmptyState
        icon={<AlertTriangle size={32} className="text-warning" />}
        title="Department Required"
        description="Please select your academic department to view available exam prep courses."
        actionLabel="Complete Onboarding"
        onAction={() => navigate({ to: '/onboarding' })}
      />
    );
  }

  const currentStepIndex = step === 'level' ? 0 : 1;

  return (
    <div className="w-full space-y-6">
      {/* Slim Modern Stepper Header */}
      <div className="rounded-xl border border-border bg-surface px-4 py-3 shadow-1">
        <Stepper
          steps={[
            { id: 'level', label: '1. Academic Level', sublabel: `Level ${selectedLevel}` },
            { id: 'course', label: '2. Course & Format', sublabel: 'Adaptive or mock exam' },
          ]}
          currentStepIndex={currentStepIndex}
          onStepClick={(index) => {
            if (index === 0) setStep('level');
          }}
        />
      </div>

      {/* Step Content */}
      <div>
        {step === 'level' && (
          <LevelStep
            onSelect={handleLevelSelect}
            departmentId={user.departmentId}
            studentLevelNum={studentLevelNum}
          />
        )}
        {step === 'course' && (
          <CourseStep
            departmentId={user.departmentId}
            level={selectedLevel}
            studentLevel={studentLevel}
            onSelect={handleCourseSelect}
            onBack={() => setStep('level')}
            isStarting={isStarting || isImmediateStarting}
          />
        )}
      </div>
    </div>
  );
};
