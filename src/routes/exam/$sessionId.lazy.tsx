import * as React from "react";
import { toast } from "sonner";
import { createLazyFileRoute, useNavigate } from "@tanstack/react-router";
import { usePracticeSession, useSubmitBatchAnswers } from "../../features/practice-session/hooks/usePractice";
import { practiceApi } from "../../features/practice-session/api/practice.api";
import { ExamTimer, type ExamTimerRef } from "../../features/practice-session/components/ExamTimer";
import type { Question } from "../../types/question.types";
import { Skeleton } from "../../shared/components/Skeleton";
import { ErrorState } from "../../shared/components/ErrorState";
import { EmptyState } from "../../shared/components/EmptyState";
import { Button } from "../../shared/components/Button";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
  ShieldAlert,
  Maximize2,
  Check,
  CheckCircle2,
  Flag,
  Timer,
  WifiOff,
  Sparkles,
  Home,
  History,
  Calculator,
  Menu,
  X,
} from "lucide-react";
import { useAntiCheat } from "../../features/practice-session/hooks/useAntiCheat";
import { IntegrityWarningBanner } from "../../features/practice-session/components/IntegrityWarningBanner";
import { ExamNoticeModal } from "../../features/practice-session/components/ExamNoticeModal";
import { FullscreenEnforcerOverlay } from "../../features/practice-session/components/FullscreenEnforcerOverlay";
import { useDocumentTitle } from "../../shared/hooks/useDocumentTitle";
import { QuestionCard } from "../../features/practice-session/components/QuestionCard";
import { ConfirmDialog } from "../../shared/components/ConfirmDialog";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { ExamWatermark } from "../../features/practice-session/components/ExamWatermark";
import { SimpleCalculator } from "../../features/practice-session/components/SimpleCalculator";
import { registerPendingExamScore } from "../../features/practice-session/utils/pendingExamScores";

export const Route = createLazyFileRoute("/exam/$sessionId")({
  component: ExamSessionRoute,
});


type AnswerState = {
  selectedAnswer?: string;
  writtenAnswer?: string;
  subPartAnswers?: { partId: string; label?: string; writtenAnswer: string }[];
  timeTaken: number;
};

interface QuestionPaletteProps {
  questionsList: any[];
  currentIndex: number;
  answersMap: Record<string, AnswerState>;
  flaggedIds: Set<string>;
  onJumpToQuestion: (index: number) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  onCloseMobile?: () => void;
}

const QuestionPalette = React.memo(({
  questionsList,
  currentIndex,
  answersMap,
  flaggedIds,
  onJumpToQuestion,
  onSubmit,
  isSubmitting,
  onCloseMobile,
}: QuestionPaletteProps) => {
  const answeredCount = questionsList.filter((q: any) => {
    const qId = q.questionId?._id || q.questionId;
    const ans = answersMap[qId];
    const hasSubPartAns = Array.isArray(ans?.subPartAnswers) && ans.subPartAnswers.some((sp: any) => sp.writtenAnswer?.trim().length > 0);
    return !!ans?.selectedAnswer || !!ans?.writtenAnswer || hasSubPartAns;
  }).length;

  const flaggedCount = flaggedIds.size;
  const unansweredCount = questionsList.length - answeredCount;
  const progressPct = Math.round((answeredCount / Math.max(1, questionsList.length)) * 100);

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Header & Stats */}
      <div className="space-y-3.5 pb-4 border-b border-border">
        <div className="flex items-center justify-between">
          <h3 className="font-sans text-sm font-semibold text-text-primary tracking-tight m-0">
            Question Palette
          </h3>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary-border tabular-nums">
            {answeredCount} / {questionsList.length} answered
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-border/50 h-2 rounded-full overflow-hidden">
          <div
            className="bg-emerald-500 h-full rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 gap-1.5 text-[11px] text-text-secondary pt-1">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Check size={8} strokeWidth={3} />
            </span>
            <span>Answered ({answeredCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-surface-1 border border-border" />
            <span>Unanswered ({unansweredCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-amber-500">
              <Flag size={8} className="fill-amber-500" />
            </span>
            <span>Flagged ({flaggedCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-primary text-white flex items-center justify-center font-bold text-[8px]">
              •
            </span>
            <span>Current</span>
          </div>
        </div>
      </div>

      {/* Number Grid */}
      <div className="flex-1 overflow-y-auto pr-1">
        <div className="grid grid-cols-5 gap-2">
          {questionsList.map((q: any, i: number) => {
            const qId = q.questionId?._id || q.questionId;
            const ans = answersMap[qId];
            const hasSubPartAns = Array.isArray(ans?.subPartAnswers) && ans.subPartAnswers.some((sp: any) => sp.writtenAnswer?.trim().length > 0);
            const isAnswered = !!ans?.selectedAnswer || !!ans?.writtenAnswer || hasSubPartAns;
            const isFlagged = flaggedIds?.has(qId);
            const isCurrent = i === currentIndex;

            let btnClasses = "bg-surface-0 border-border text-text-secondary hover:border-primary-border hover:bg-surface-1";
            if (isCurrent && isAnswered) {
              btnClasses = "bg-primary border-primary text-white font-bold ring-2 ring-primary/40 shadow-sm";
            } else if (isCurrent) {
              btnClasses = "bg-surface-0 border-primary text-primary font-bold ring-2 ring-primary/40 shadow-sm";
            } else if (isAnswered) {
              btnClasses = "bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-400 font-semibold";
            }

            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  onJumpToQuestion(i);
                  onCloseMobile?.();
                }}
                className={`h-9 sm:h-10 rounded-xl relative flex flex-col items-center justify-center text-xs cursor-pointer border transition-all duration-150 ${btnClasses}`}
                title={`Question ${i + 1}${isFlagged ? ' (Flagged)' : ''}${isAnswered ? ' (Answered)' : ' (Unanswered)'}`}
              >
                <span>{i + 1}</span>
                {isFlagged ? (
                  <Flag
                    size={8}
                    className="fill-amber-500 text-amber-500 absolute top-1 right-1"
                    aria-hidden="true"
                  />
                ) : isAnswered && !isCurrent ? (
                  <Check
                    size={8}
                    strokeWidth={3}
                    className="absolute bottom-1 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Action Footer in Sidebar */}
      <div className="pt-3 border-t border-border space-y-2">
        <Button
          variant="accent"
          size="sm"
          className="w-full font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
          onClick={onSubmit}
          disabled={isSubmitting}
          isLoading={isSubmitting}
        >
          <CheckCircle2 size={15} className="mr-1.5" />
          <span>Submit Exam</span>
        </Button>
      </div>
    </div>
  );
});

function ExamSessionRoute() {
  useDocumentTitle("Mock Exam - EduAdapt");
  const { sessionId } = Route.useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: responseData, isLoading, error } = usePracticeSession(sessionId);
  const { mutate: submitBatchAnswers, isPending: isSubmitting } = useSubmitBatchAnswers(sessionId);

  const isMonitoring = responseData?.session?.status === "active";
  const theoryTextareaRef = React.useRef<HTMLTextAreaElement>(null);
  const timerRef = React.useRef<ExamTimerRef>(null);

  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [answersMap, setAnswersMap] = React.useState<Record<string, AnswerState>>(() => {
    try {
      const saved = localStorage.getItem(`exam_answers_${sessionId}`);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage read failures
    }
    return {};
  });
  const [confirmState, setConfirmState] = React.useState({ isOpen: false, message: '' });
  const [showSubmittedModal, setShowSubmittedModal] = React.useState(false);
  const [isSubmittingLocal, setIsSubmittingLocal] = React.useState(false);
  const isSubmittingRef = React.useRef(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = React.useState(false);
  const [isMobilePaletteOpen, setIsMobilePaletteOpen] = React.useState(false);
  const [flaggedIds, setFlaggedIds] = React.useState<Set<string>>(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem(`exam_flags_${sessionId}`);
        if (saved) return new Set(JSON.parse(saved));
      }
    } catch {
      // ignore
    }
    return new Set();
  });

  const toggleFlag = React.useCallback((qId: string) => {
    setFlaggedIds(prev => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      try {
        localStorage.setItem(`exam_flags_${sessionId}`, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      return next;
    });
  }, [sessionId]);

  // Sync answers to localStorage on change
  React.useEffect(() => {
    if (Object.keys(answersMap).length > 0) {
      try {
        localStorage.setItem(`exam_answers_${sessionId}`, JSON.stringify(answersMap));
      } catch {
        // Ignore storage write failures
      }
    }
  }, [answersMap, sessionId]);

  const questionsList = React.useMemo(() => responseData?.session?.questionsServed || [], [responseData?.session?.questionsServed]);
  const activeQuestionId = typeof questionsList[currentIndex]?.questionId === 'object'
    ? (questionsList[currentIndex]?.questionId as any)?._id
    : questionsList[currentIndex]?.questionId;

  const courseTitle = React.useMemo(() => {
    const c = responseData?.session?.courseId;
    if (typeof c === 'object' && c !== null) {
      return (c as any).title || (c as any).name || 'Mock Examination';
    }
    return 'Mock Examination';
  }, [responseData?.session?.courseId]);

  const sessionMode = (responseData?.session as any)?.mode || (questionsList.length >= 40 ? 'mock' : 'quick');
  const isMockMode = sessionMode === 'mock';

  // Offline PWA & Local Queue Synchronization
  const [isOnline, setIsOnline] = React.useState<boolean>(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [hasOfflineSyncPending, setHasOfflineSyncPending] = React.useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(`pending_exam_submission_${sessionId}`));
    } catch {
      return false;
    }
  });

  const triggerOfflineSync = React.useCallback(() => {
    try {
      const pendingRaw = localStorage.getItem(`pending_exam_submission_${sessionId}`);
      if (!pendingRaw) return;
      const payload = JSON.parse(pendingRaw);
      toast.info("Syncing cached exam answers with server...");
      submitBatchAnswers(payload, {
        onSuccess: () => {
          localStorage.removeItem(`pending_exam_submission_${sessionId}`);
          localStorage.removeItem(`exam_answers_${sessionId}`);
          setHasOfflineSyncPending(false);
          toast.success("Exam synced and submitted successfully!");
          navigate({ to: `/practice/$sessionId/review`, params: { sessionId } });
        },
        onError: (err: any) => {
          const message = err?.response?.data?.message || err?.message || "Failed to sync offline answers.";
          toast.error(`${message} Click 'Retry Sync' to try again.`);
        },
      });
    } catch {
      // ignore
    }
  }, [sessionId, submitBatchAnswers, navigate]);

  React.useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success("Network connection restored");
      triggerOfflineSync();
    };
    const handleOffline = () => {
      setIsOnline(false);
      toast.warning("You are currently offline. Your answers are safely stored locally on this device.");
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [triggerOfflineSync]);

  const answeredCount = React.useMemo(() => {
    return questionsList.filter((q: any) => {
      const qId = typeof q.questionId === 'object' ? q.questionId?._id : q.questionId;
      return !!answersMap[qId]?.selectedAnswer || !!answersMap[qId]?.writtenAnswer;
    }).length;
  }, [questionsList, answersMap]);

  const [hasStartedExam, setHasStartedExam] = React.useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem(`exam_answers_${sessionId}`);
        if (saved && Object.keys(JSON.parse(saved)).length > 0) return true;
        return sessionStorage.getItem(`exam_started_${sessionId}`) === 'true';
      }
    } catch {
      // fallback
    }
    return false;
  });

  const [bypassFullscreenOverlay, setBypassFullscreenOverlay] = React.useState(false);

  const handleStartExam = React.useCallback((fullscreenGranted?: boolean) => {
    try {
      sessionStorage.setItem(`exam_started_${sessionId}`, 'true');
    } catch {
      // ignore
    }
    if (fullscreenGranted === false) {
      setBypassFullscreenOverlay(true);
    }
    setHasStartedExam(true);
  }, [sessionId]);

  const {
    isFullscreen,
    requestFullscreen,
    exitFullscreen,
    lastViolationType,
    clearViolation,
    isProtectionFlashing,
    flushEvents: flushAntiCheatEvents,
  } = useAntiCheat(
    sessionId,
    isMonitoring && hasStartedExam && !showSubmittedModal,
    theoryTextareaRef,
    activeQuestionId
  );

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      if (document.fullscreenElement) {
        setBypassFullscreenOverlay(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Automatically exit fullscreen when exam finishes, is terminated, or component unmounts
  const sessionStatus = responseData?.session?.status;
  React.useEffect(() => {
    if (
      sessionStatus &&
      sessionStatus !== 'active'
    ) {
      void exitFullscreen();
    }
  }, [sessionStatus, exitFullscreen]);

  React.useEffect(() => {
    return () => {
      void exitFullscreen();
    };
  }, [exitFullscreen]);

  // Extract full question object
  const activeQuestionObj = React.useMemo(() => questionsList[currentIndex]?.questionId as unknown as Question, [questionsList, currentIndex]);

  const difficultyLabel = React.useMemo<'EASY' | 'MEDIUM' | 'HARD' | undefined>(() => {
    if (!activeQuestionObj) return undefined;
    if (typeof activeQuestionObj.difficulty === 'number') {
      if (activeQuestionObj.difficulty <= 2) return 'EASY';
      if (activeQuestionObj.difficulty <= 4) return 'MEDIUM';
      return 'HARD';
    }
    if (typeof activeQuestionObj.eloRating === 'number') {
      if (activeQuestionObj.eloRating < 1200) return 'EASY';
      if (activeQuestionObj.eloRating <= 1600) return 'MEDIUM';
      return 'HARD';
    }
    return undefined;
  }, [activeQuestionObj]);

  const currentAnswer = answersMap[activeQuestionId] || { timeTaken: 0 };
  const questionStartTimeRef = React.useRef<number>(0);

  React.useEffect(() => {
    questionStartTimeRef.current = Date.now();
  }, [activeQuestionId]);

  const getQuestionElapsedSeconds = React.useCallback(() => {
    const start = questionStartTimeRef.current || Date.now();
    const elapsed = Math.max(1, Math.round((Date.now() - start) / 1000));
    questionStartTimeRef.current = Date.now();
    return elapsed;
  }, []);

  const handleOptionSelect = React.useCallback((optionId: string) => {
    setAnswersMap(prev => ({
      ...prev,
      [activeQuestionId]: {
        ...prev[activeQuestionId],
        selectedAnswer: optionId,
        timeTaken: (prev[activeQuestionId]?.timeTaken || 0) + getQuestionElapsedSeconds()
      }
    }));
  }, [activeQuestionId, getQuestionElapsedSeconds]);

  const handleWrittenAnswerChange = React.useCallback((text: string) => {
    setAnswersMap(prev => ({
      ...prev,
      [activeQuestionId]: {
        ...prev[activeQuestionId],
        writtenAnswer: text,
      }
    }));
  }, [activeQuestionId]);

  const flushCurrentDraft = React.useCallback(() => {
    if (activeQuestionId && theoryTextareaRef.current && activeQuestionObj?.type === 'THEORY') {
      const currentText = theoryTextareaRef.current.value;
      setAnswersMap(prev => {
        if (prev[activeQuestionId]?.writtenAnswer === currentText) return prev;
        const updated = {
          ...prev,
          [activeQuestionId]: {
            ...prev[activeQuestionId],
            writtenAnswer: currentText,
          }
        };
        try {
          localStorage.setItem(`exam_answers_${sessionId}`, JSON.stringify(updated));
        } catch {
          // Ignore storage write failure
        }
        return updated;
      });
    }
  }, [activeQuestionId, activeQuestionObj, sessionId]);

  // Synchronously persist draft to localStorage on tab switch or page close
  React.useEffect(() => {
    const handleBeforeUnload = () => {
      flushCurrentDraft();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushCurrentDraft();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [flushCurrentDraft]);

  const saveCurrentTime = React.useCallback(() => {
    if (activeQuestionId) {
      setAnswersMap(prev => ({
        ...prev,
        [activeQuestionId]: {
          ...prev[activeQuestionId],
          timeTaken: (prev[activeQuestionId]?.timeTaken || 0) + getQuestionElapsedSeconds()
        }
      }));
    }
  }, [activeQuestionId, getQuestionElapsedSeconds]);

  const handleNext = React.useCallback(() => {
    flushCurrentDraft();
    saveCurrentTime();
    if (currentIndex < questionsList.length - 1) {
      questionStartTimeRef.current = Date.now();
      setCurrentIndex(currentIndex + 1);
    }
  }, [currentIndex, questionsList.length, saveCurrentTime, flushCurrentDraft]);

  const handlePrev = React.useCallback(() => {
    flushCurrentDraft();
    saveCurrentTime();
    if (currentIndex > 0) {
      questionStartTimeRef.current = Date.now();
      setCurrentIndex(currentIndex - 1);
    }
  }, [currentIndex, saveCurrentTime, flushCurrentDraft]);

  const handleJumpToQuestion = React.useCallback((index: number) => {
    flushCurrentDraft();
    saveCurrentTime();
    questionStartTimeRef.current = Date.now();
    setCurrentIndex(index);
  }, [saveCurrentTime, flushCurrentDraft]);

  // Keyboard navigation & quick option selection (1-4 or A-D)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable)) {
        return;
      }
      if (isSubmitting || isSubmittingLocal) return;

      const key = e.key.toUpperCase();
      if (activeQuestionObj?.type === 'MULTIPLE_CHOICE' && Array.isArray(activeQuestionObj.options)) {
        let optionLetter = key;
        if (key === '1') optionLetter = 'A';
        else if (key === '2') optionLetter = 'B';
        else if (key === '3') optionLetter = 'C';
        else if (key === '4') optionLetter = 'D';

        const matchedOption = activeQuestionObj.options.find(
          (opt: any) => opt.id?.toUpperCase() === optionLetter
        );
        if (matchedOption) {
          e.preventDefault();
          handleOptionSelect(matchedOption.id);
        }
      }

      if (e.key === 'ArrowRight' && currentIndex < questionsList.length - 1) {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault();
        handlePrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeQuestionObj, handleOptionSelect, handleNext, handlePrev, currentIndex, questionsList.length, isSubmitting, isSubmittingLocal]);

  const processSubmission = React.useCallback((answersToSubmit: Record<string, AnswerState>) => {
    // Strict Double-Click Prevention Guard
    if (isSubmittingRef.current || isSubmitting || isSubmittingLocal) {
      return;
    }
    isSubmittingRef.current = true;
    setIsSubmittingLocal(true);

    const payload = {
      answers: questionsList.map((q: any) => {
        const qId = typeof q.questionId === 'object' ? q.questionId?._id : q.questionId;
        const ans = answersToSubmit[qId] || {};
        return {
          questionId: String(qId),
          selectedAnswer: ans.selectedAnswer || undefined,
          writtenAnswer: ans.writtenAnswer || undefined,
          subPartAnswers: ans.subPartAnswers || undefined,
          timeTaken: Math.max(0, Math.round(ans.timeTaken || 0)),
        };
      })
    };

    flushAntiCheatEvents();

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      try {
        localStorage.setItem(`pending_exam_submission_${sessionId}`, JSON.stringify(payload));
        setHasOfflineSyncPending(true);
      } catch {
        // ignore
      }
      setIsSubmittingLocal(false);
      isSubmittingRef.current = false;
      toast.warning("You are currently offline. Your exam has been safely preserved locally and will automatically submit as soon as internet reconnects.");
      return;
    }

    submitBatchAnswers(payload, {
      onSuccess: () => {
        try {
          localStorage.removeItem(`exam_answers_${sessionId}`);
          localStorage.removeItem(`pending_exam_submission_${sessionId}`);
          setHasOfflineSyncPending(false);
        } catch {
          // Ignore storage cleanup failure
        }
        setIsSubmittingLocal(false);
        isSubmittingRef.current = false;

        // Register pending exam score so background notifier in AppLayout can notify the user anywhere
        registerPendingExamScore({
          sessionId,
          courseTitle,
          submittedAt: Date.now(),
        });

        toast.success("Exam submitted successfully! Results are being calculated.");
        setShowSubmittedModal(true);
        void exitFullscreen();
      },
      onError: (err: any) => {
        setIsSubmittingLocal(false);
        isSubmittingRef.current = false;
        const message = err?.response?.data?.message || err?.message || "Failed to submit exam. Please try again.";
        toast.error(message);
      }
    });
  }, [questionsList, submitBatchAnswers, sessionId, flushAntiCheatEvents, isSubmitting, isSubmittingLocal, courseTitle, exitFullscreen]);

  const handleSubmit = React.useCallback(() => {
    flushCurrentDraft();
    saveCurrentTime();

    // Process submit using functional state update to guarantee we have the freshly flushed state
    setAnswersMap(currentAnswersMap => {
      // Ensure the latest text in theory textarea is included even if focused
      if (activeQuestionObj?.type === 'THEORY' && theoryTextareaRef.current) {
        const liveVal = theoryTextareaRef.current.value;
        if (currentAnswersMap[activeQuestionId]?.writtenAnswer !== liveVal) {
          currentAnswersMap = {
            ...currentAnswersMap,
            [activeQuestionId]: {
              ...currentAnswersMap[activeQuestionId],
              writtenAnswer: liveVal,
            }
          };
          try {
            localStorage.setItem(`exam_answers_${sessionId}`, JSON.stringify(currentAnswersMap));
          } catch {
            // Ignore storage write failure
          }
        }
      }

      const answeredCount = Object.keys(currentAnswersMap).filter(id => currentAnswersMap[id].selectedAnswer || currentAnswersMap[id].writtenAnswer).length;

      if (answeredCount < questionsList.length) {
        setConfirmState({
          isOpen: true,
          message: `You have ${questionsList.length - answeredCount} unanswered questions. Are you sure you want to submit?`
        });
        return currentAnswersMap;
      }

      processSubmission(currentAnswersMap);
      return currentAnswersMap;
    });
  }, [activeQuestionObj, activeQuestionId, questionsList.length, saveCurrentTime, processSubmission, flushCurrentDraft, sessionId]);

  const isPendingGrading = responseData?.session?.status === 'PENDING_GRADING';
  React.useEffect(() => {
    if (isPendingGrading) {
      registerPendingExamScore({
        sessionId,
        courseTitle,
        submittedAt: Date.now(),
      });
    }
  }, [isPendingGrading, sessionId, courseTitle]);

  if (isLoading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-background)' }}>
        <Skeleton style={{ width: 400, height: 400, borderRadius: 'var(--radius-xl)' }} />
      </div>
    );
  }

  if (error || !responseData?.session) {
    const errorMsg = (error as any)?.response?.data?.message || "We couldn't load your mock exam. Please check your connection.";
    return (
      <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--color-background)', gap: 16, padding: '0 20px' }}>
        <ErrorState
          message={errorMsg}
          onRetry={() => window.location.reload()}
        />
        <Button variant="outline" onClick={() => navigate({ to: '/exam-prep' })}>
          Return to Exam Prep
        </Button>
      </div>
    );
  }

  if (responseData.session.status === 'completed') {
    navigate({ to: `/practice/$sessionId/review`, params: { sessionId }, replace: true });
    return null;
  }

  if (responseData.session.status === 'TERMINATED_BY_PROCTOR') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-danger/10 text-danger flex items-center justify-center mb-4 ring-8 ring-danger/5 shadow-xs">
          <ShieldAlert size={32} />
        </div>
        <h2 className="font-heading text-2xl font-bold mb-2 text-danger">
          Exam Terminated by Invigilator
        </h2>
        <p className="text-text-secondary text-sm sm:text-base max-w-md mb-6 leading-relaxed">
          {responseData.session.terminatedReason || 'This exam was forcibly terminated by the proctor for integrity non-compliance or repeated unauthorized tab switching.'}
        </p>
        <Button variant="primary" onClick={() => navigate({ to: '/dashboard' })}>
          Return to Dashboard
        </Button>
      </div>
    );
  }

  if (responseData.session.status === 'PENDING_GRADING') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-5 ring-8 ring-primary/5">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
        <h2 className="font-heading text-2xl font-bold mb-2 text-text-primary">Calculating Your Results...</h2>
        <p className="text-text-secondary text-sm sm:text-base max-w-md mb-6 leading-relaxed">
          Your answers have been securely recorded. Grading and adaptive mastery updates are being computed. You do not need to wait on this screen!
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Button variant="primary" onClick={() => navigate({ to: '/dashboard' })}>
            <Home size={16} className="mr-2" /> Return to Dashboard
          </Button>
          <Button variant="outline" onClick={() => navigate({ to: `/practice/${sessionId}/review` })}>
            Check Live Review
          </Button>
        </div>
      </div>
    );
  }

  if (responseData.session.status === 'FAILED') {
    const handleRetryGrading = () => {
      const payload = {
        answers: responseData.session.questionsServed.map((q: any) => ({
          questionId: q.questionId?._id || q.questionId,
          selectedAnswer: q.selectedAnswer,
          writtenAnswer: q.writtenAnswer,
          timeTaken: q.timeTaken
        }))
      };
      submitBatchAnswers(payload, {
        onSuccess: () => {
          toast.success("Retrying grading...");
        },
        onError: () => {
          toast.error("Failed to enqueue retry.");
        }
      });
    };

    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center">
        <ErrorState message="An error occurred while grading your exam. Your answers have been saved." />
        <Button variant="primary" onClick={handleRetryGrading} isLoading={isSubmitting} className="mt-6">
          Retry Grading
        </Button>
      </div>
    );
  }

  if (questionsList.length === 0) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-background)' }}>
        <EmptyState
          title="No Questions in Exam"
          description="This exam session has no questions. Please start a new session."
          actionLabel="Return to Exam Prep"
          onAction={() => navigate({ to: '/exam-prep' })}
        />
      </div>
    );
  }

  const clampedMessage = (() => {
    try {
      return sessionStorage.getItem(`exam_clamped_message_${sessionId}`);
    } catch {
      return null;
    }
  })();

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--color-background)',
        display: 'flex',
        flexDirection: 'column',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
    >
      {/* Blackout Flash Screen on Screenshot Attempt */}
      {isProtectionFlashing && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999999,
            backgroundColor: '#000000',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Pre-Exam Anti-Cheat Notice & Gatekeeper Modal */}
      <ExamNoticeModal
        isOpen={!hasStartedExam && isMonitoring}
        onStartExam={handleStartExam}
        onRequestFullscreen={requestFullscreen}
        onExitExam={() => {
          void exitFullscreen();
          navigate({ to: '/exam-prep' });
        }}
        courseTitle={
          typeof responseData?.session?.courseId === 'object'
            ? (responseData?.session?.courseId as any)?.title
            : 'Assessment'
        }
        questionCount={questionsList.length}
      />

      {/* Forensic Diagonal Security Watermark */}
      <ExamWatermark studentName={user?.name} studentEmail={user?.email} sessionId={sessionId} />

      {/* Strict Fullscreen Enforcer Overlay during Exam */}
      <FullscreenEnforcerOverlay
        isVisible={hasStartedExam && isMonitoring && !showSubmittedModal && !isFullscreen && !bypassFullscreenOverlay}
        onRequestFullscreen={async () => {
          const success = await requestFullscreen();
          if (success) {
            setBypassFullscreenOverlay(false);
          }
          return success;
        }}
        onContinueWindowed={() => {
          setBypassFullscreenOverlay(true);
        }}
        onExitExam={() => {
          void exitFullscreen();
          navigate({ to: '/exam-prep' });
        }}
      />

      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-border shadow-1 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Left: Course title and status cluster */}
        <div className="flex items-center gap-3 min-w-0">
          <h1
            className="text-sm sm:text-base font-semibold text-text-primary tracking-tight truncate max-w-[160px] sm:max-w-[240px] lg:max-w-sm m-0"
            title={courseTitle}
          >
            {courseTitle}
          </h1>

          <div className="flex items-center gap-1.5 shrink-0">
            {isMockMode ? (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                title="Mock Examination Simulation"
              >
                <Timer size={12} />
                <span className="hidden sm:inline">Mock Exam</span>
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary-border"
                title="Adaptive Practice Session"
              >
                <span>Practice</span>
              </span>
            )}

            {isMonitoring && (
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                title="Proctored Session"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] hidden sm:inline">Proctored</span>
              </span>
            )}
          </div>
        </div>

        {/* Center: Current question badge & compact progress indicator */}
        <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-surface-1 border border-border text-xs font-medium text-text-secondary tabular-nums">
          <span className="font-semibold text-text-primary">Question {currentIndex + 1} of {questionsList.length}</span>
          <span className="w-1 h-1 rounded-full bg-border" />
          <span className="text-text-muted">{answeredCount} answered</span>
        </div>

        {/* Right: Tools & Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Simple On-Screen Calculator Toggle */}
          <button
            type="button"
            onClick={() => setIsCalculatorOpen(prev => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              isCalculatorOpen
                ? "bg-primary text-white border-primary shadow-xs"
                : "bg-surface-1 border-border text-text-primary hover:bg-surface-hover"
            }`}
            title="Toggle On-Screen Calculator"
          >
            <Calculator size={14} className={isCalculatorOpen ? "text-white" : "text-primary"} />
            <span className="hidden md:inline">Calculator</span>
          </button>

          {/* Fullscreen Button */}
          <button
            type="button"
            onClick={isFullscreen ? undefined : requestFullscreen}
            disabled={isFullscreen}
            title={isFullscreen ? "Fullscreen active" : "Enable full screen"}
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              isFullscreen
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 cursor-default"
                : "bg-surface-1 text-text-secondary border-border hover:bg-surface-hover cursor-pointer"
            }`}
          >
            <Maximize2 size={13} />
            <span className="text-[11px] hidden lg:inline">{isFullscreen ? "Fullscreen" : "Full Screen"}</span>
          </button>

          {/* Exam Timer */}
          <ExamTimer ref={timerRef} />

          {/* Mobile Palette Drawer Toggle */}
          <button
            type="button"
            onClick={() => setIsMobilePaletteOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface-1 border border-border text-text-primary hover:bg-surface-hover transition-colors cursor-pointer"
            title="View Question Palette"
          >
            <Menu size={14} />
            <span className="text-xs font-mono tabular-nums">{currentIndex + 1}/{questionsList.length}</span>
          </button>

          {/* Direct Submit Button in Header */}
          <Button
            variant="accent"
            size="sm"
            onClick={handleSubmit}
            disabled={isSubmitting || isSubmittingLocal}
            isLoading={isSubmitting || isSubmittingLocal}
            className="hidden sm:inline-flex font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs text-xs px-3.5"
          >
            Submit
          </Button>
        </div>
      </header>

      {/* Offline Status & Local Queue Sync Banner */}
      {!isOnline && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <WifiOff size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>Offline Mode Active:</strong> Answers are safely saved locally on this device. Submissions will automatically sync when reconnected.
            </span>
          </div>
          {hasOfflineSyncPending && (
            <Button size="sm" variant="accent" onClick={triggerOfflineSync} isLoading={isSubmitting}>
              Retry Sync Now
            </Button>
          )}
        </div>
      )}

      {/* 2-Column Workstation Layout */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 gap-6 lg:gap-8">
        {/* Main Question Workstation (Left/Center) */}
        <main className="flex-1 min-w-0 py-8 sm:py-10 lg:py-12 pb-16 flex flex-col items-center justify-center">
          <div className="w-full max-w-3xl space-y-6 my-auto">
            {/* Live Proctor Warning Banner */}
            {responseData?.session?.proctorWarning && (
              <div
                role="alert"
                className="flex items-center gap-3 p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-xs sm:text-sm shadow-1"
              >
                <AlertTriangle size={20} className="shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="flex-1 leading-relaxed">
                  <strong className="block text-[11px] uppercase font-bold tracking-wider mb-0.5">
                    Official Invigilator Warning
                  </strong>
                  <span>{responseData.session.proctorWarning}</span>
                </div>
              </div>
            )}

            {/* Anti-Cheat Fullscreen Requirement Banner */}
            {isMonitoring && !isFullscreen && (
              <div
                role="alert"
                className="flex items-center justify-between gap-4 px-4 py-3 rounded-2xl bg-surface border border-amber-500/30 text-text-secondary text-xs sm:text-sm shadow-1"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <ShieldAlert size={16} />
                  </div>
                  <div className="leading-snug">
                    <strong className="block text-xs font-semibold text-text-primary">Anti-Cheat Proctoring Active</strong>
                    <span className="text-xs text-text-secondary">
                      Full screen is recommended. Leaving this window or switching tabs is recorded.
                    </span>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={requestFullscreen} className="text-xs shrink-0">
                  <Maximize2 size={13} className="mr-1.5" /> Full Screen
                </Button>
              </div>
            )}

            {/* Integrity Violation Warning Banner */}
            {lastViolationType && (
              <IntegrityWarningBanner
                violationType={lastViolationType}
                onDismiss={clearViolation}
              />
            )}

            {clampedMessage && (
              <div
                role="alert"
                className="flex items-center gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs sm:text-sm shadow-1 leading-relaxed"
              >
                <AlertTriangle size={18} className="shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{clampedMessage}</span>
              </div>
            )}

            {activeQuestionObj && (
              <QuestionCard
                question={activeQuestionObj}
                difficulty={difficultyLabel}
                selectedOptionId={currentAnswer.selectedAnswer || null}
                onOptionSelect={handleOptionSelect}
                writtenAnswer={currentAnswer.writtenAnswer || ""}
                onWrittenAnswerChange={handleWrittenAnswerChange}
                subPartAnswers={currentAnswer.subPartAnswers || []}
                onSubPartAnswersChange={(subParts) => {
                  setAnswersMap((prev) => {
                    const updated = {
                      ...prev,
                      [activeQuestionId]: {
                        ...prev[activeQuestionId],
                        timeTaken: prev[activeQuestionId]?.timeTaken || 0,
                        subPartAnswers: subParts,
                        writtenAnswer: subParts.map((sp) => `**${sp.label}:**\n${sp.writtenAnswer}`).join('\n\n'),
                      },
                    };
                    try {
                      localStorage.setItem(`exam_answers_${sessionId}`, JSON.stringify(updated));
                    } catch {
                      // ignore
                    }
                    return updated;
                  });
                }}
                theoryTextareaRef={theoryTextareaRef}
                onSubmit={handleSubmit}
                hideSubmit={true}
                onSecurityViolation={(violation) => {
                  practiceApi.logAntiCheatEvents(sessionId, {
                    events: [
                      {
                        type: (violation.type as any) || 'MULTIPLE_VOICES_DETECTED',
                        questionId: activeQuestionId,
                        timestamp: new Date().toISOString(),
                        metadata: { details: violation.details },
                      },
                    ],
                  }).catch(() => { });
                }}
                isSubmitting={isSubmitting}
                disabled={isSubmitting}
              />
            )}

            {/* Bottom Question Controls & Modern Floating Action Dock */}
            <div className="sticky bottom-5 z-20 mt-8 rounded-2xl bg-surface/95 backdrop-blur-md border border-border px-4 py-3.5 sm:px-5 sm:py-4 shadow-2 flex items-center justify-between gap-3 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIndex === 0 || isSubmitting || isSubmittingLocal}
                onClick={handlePrev}
                className="h-10 px-4 text-xs sm:text-sm font-semibold"
              >
                <ChevronLeft size={15} className="mr-1" /> Previous
              </Button>

              <div className="flex items-center gap-3">
                <span className="text-xs sm:text-sm font-semibold text-text-secondary tabular-nums">
                  {currentIndex + 1} / {questionsList.length}
                  <span className="hidden sm:inline text-text-muted ml-1.5 font-normal">
                    ({answeredCount} answered)
                  </span>
                </span>
                <button
                  type="button"
                  disabled={isSubmitting || isSubmittingLocal}
                  onClick={() => toggleFlag(activeQuestionId)}
                  title={flaggedIds.has(activeQuestionId) ? "Remove flag" : "Flag question for review"}
                  className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    flaggedIds.has(activeQuestionId)
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 shadow-xs"
                      : "bg-surface-1 text-text-secondary border-border hover:bg-surface-hover hover:text-text-primary"
                  }`}
                >
                  <Flag size={12} className={flaggedIds.has(activeQuestionId) ? "fill-amber-500 text-amber-500" : ""} />
                  <span>{flaggedIds.has(activeQuestionId) ? "Flagged" : "Flag"}</span>
                </button>
              </div>

              {currentIndex < questionsList.length - 1 ? (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={isSubmitting || isSubmittingLocal}
                  onClick={handleNext}
                  className="h-10 px-5 text-xs sm:text-sm font-semibold"
                >
                  Next <ChevronRight size={15} className="ml-1" />
                </Button>
              ) : (
                <Button
                  variant="accent"
                  size="sm"
                  disabled={isSubmitting || isSubmittingLocal}
                  isLoading={isSubmitting || isSubmittingLocal}
                  onClick={handleSubmit}
                  className="h-10 px-5 text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-500/30 shadow-md flex items-center gap-1.5"
                >
                  <CheckCircle2 size={15} />
                  <span>Submit Assessment</span>
                </Button>
              )}
            </div>

            {/* Submission Confirmation Dialog */}
            <ConfirmDialog
              isOpen={confirmState.isOpen}
              title="Submit Assessment?"
              message={confirmState.message}
              confirmText="Submit Now"
              cancelText="Keep Working"
              onCancel={() => setConfirmState(s => ({ ...s, isOpen: false }))}
              onConfirm={() => {
                setConfirmState(s => ({ ...s, isOpen: false }));
                processSubmission(answersMap);
              }}
              isPending={isSubmitting || isSubmittingLocal}
            />

            {/* Post-Submission "Check Score Later" or "View Live" Dialog */}
            {showSubmittedModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                <div className="bg-surface-0 border border-border rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl text-center space-y-5 animate-in zoom-in-95 duration-200">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center ring-8 ring-emerald-500/5 shadow-xs">
                    <CheckCircle2 size={36} />
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-text-primary">
                      Assessment Submitted!
                    </h3>
                    <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                      Great work! Your answers are submitted safely. Your scores, detailed feedback, and mastery updates are being prepared in the background.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-surface-1 border border-border text-xs text-text-secondary leading-relaxed text-left flex items-start gap-2.5">
                    <Sparkles size={16} className="text-primary shrink-0 mt-0.5" />
                    <span>
                      <strong>No need to wait:</strong> You can return to your dashboard now. A notification popup will alert you the moment your score is ready!
                    </span>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <Button
                      variant="primary"
                      size="md"
                      className="w-full flex items-center justify-center gap-2 font-bold py-2.5"
                      onClick={() => navigate({ to: '/dashboard' as any })}
                    >
                      <Home size={16} />
                      <span>Return to Dashboard (Check Score Later)</span>
                    </Button>

                    <Button
                      variant="outline"
                      size="md"
                      className="w-full flex items-center justify-center gap-2 text-xs font-semibold py-2.5"
                      onClick={() => navigate({ to: `/practice/${sessionId}/review` as any })}
                    >
                      <span>View Live Score & Review</span>
                      <ChevronRight size={15} />
                    </Button>

                    <button
                      type="button"
                      className="text-xs text-text-tertiary hover:text-text-primary transition-colors pt-1 inline-flex items-center gap-1 font-medium cursor-pointer"
                      onClick={() => navigate({ to: '/practice/history' as any })}
                    >
                      <History size={13} />
                      <span>View in Practice History</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Dedicated Desktop Question Palette Sidebar (Right) */}
        <aside className="hidden lg:flex flex-col w-80 shrink-0 my-8 rounded-2xl border border-border bg-surface p-5 shadow-1 sticky top-[88px] h-[calc(100vh-120px)] overflow-hidden">
          <QuestionPalette
            questionsList={questionsList}
            currentIndex={currentIndex}
            answersMap={answersMap}
            flaggedIds={flaggedIds}
            onJumpToQuestion={handleJumpToQuestion}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting || isSubmittingLocal}
          />
        </aside>
      </div>

      {/* Mobile / Tablet Question Palette Drawer (< lg) */}
      {isMobilePaletteOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobilePaletteOpen(false)}
          />
          <div className="relative w-80 max-w-full bg-surface-0 border-l border-border shadow-2xl p-4 flex flex-col z-10 h-full animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-border mb-2">
              <span className="font-heading font-bold text-sm text-text-primary">Question Navigator</span>
              <button
                type="button"
                onClick={() => setIsMobilePaletteOpen(false)}
                className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-1"
                aria-label="Close question palette"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <QuestionPalette
                questionsList={questionsList}
                currentIndex={currentIndex}
                answersMap={answersMap}
                flaggedIds={flaggedIds}
                onJumpToQuestion={handleJumpToQuestion}
                onSubmit={handleSubmit}
                isSubmitting={isSubmitting || isSubmittingLocal}
                onCloseMobile={() => setIsMobilePaletteOpen(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Simple Accessible Built-in Calculator */}
      <SimpleCalculator
        isOpen={isCalculatorOpen}
        onClose={() => setIsCalculatorOpen(false)}
      />
    </div>
  );
}
