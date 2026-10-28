import * as React from 'react';
import { createLazyFileRoute } from '@tanstack/react-router';
import { AppLayout } from '../shared/components/layout/AppLayout';
import { useDocumentTitle } from '../shared/hooks/useDocumentTitle';
import { useAIChat } from '../features/ai-study/hooks/useAIStudy';
import type { ChatMessage } from '../features/ai-study/api/ai.api';
import { useAuth } from '../features/auth/hooks/useAuth';
import { useDepartmentCourses, useCourseTopics } from '../features/curriculum/hooks/useCurriculum';
import { ChatMessageRenderer } from '../features/ai-study/components/ChatMessageRenderer';
import { ConfirmDialog } from '../shared/components/ConfirmDialog';
import { Button } from '../shared/components/Button';
import { Skeleton } from '../shared/components/Skeleton';
import { ErrorState } from '../shared/components/ErrorState';
import { 
  Bot, 
  Send, 
  User as UserIcon, 
  RefreshCw, 
  AlertCircle,
  BookOpen,
  Sparkles,
  Plus,
  Compass,
} from 'lucide-react';
import type { Course } from '../types/course.types';
import type { Topic } from '../types/topic.types';
import { TypingIndicator } from '../features/ai-study/components/TypingIndicator';

export const Route = createLazyFileRoute('/ai-chat')({
  component: AIChatRoute,
});

function AIChatRoute() {
  useDocumentTitle('AI Tutor - EduAdapt');

  const { user } = useAuth();
  const { data: coursesData, isLoading: isCoursesLoading, error: coursesError, refetch: refetchCourses } = useDepartmentCourses(user?.departmentId || '');
  
  const courses: Course[] = React.useMemo(() => {
    if (!coursesData?.pages) return [];
    return coursesData.pages
      .flatMap((p: any) => (Array.isArray(p) ? p : p?.items || []))
      .filter((c: any): c is Course => Boolean(c && c._id));
  }, [coursesData]);

  // Selected course state
  const [userSelectedCourseId, setUserSelectedCourseId] = React.useState<string>('');
  const [pendingCourseId, setPendingCourseId] = React.useState<string | null>(null);

  const selectedCourseId = userSelectedCourseId || (courses.length > 0 ? courses[0]._id : '');

  const selectedCourse: Course | undefined = React.useMemo(() => {
    return courses.find((c) => c._id === selectedCourseId) || courses[0];
  }, [courses, selectedCourseId]);

  // Fetch topics for the selected course
  const { data: topicsData } = useCourseTopics(selectedCourse?._id || '');
  const courseTopics: Topic[] = React.useMemo(() => {
    if (!topicsData?.pages) return [];
    return topicsData.pages
      .flatMap((p: any) => (Array.isArray(p) ? p : p?.items || []))
      .filter((t: any): t is Topic => Boolean(t && (t._id || t.name)));
  }, [topicsData]);

  const initialGreeting = React.useMemo(() => {
    if (!selectedCourse) {
      return "Hi! I'm your EduAdapt AI Tutor. Ask me any questions about your coursework, formulas, or concepts.";
    }
    return `Hi! I'm your EduAdapt tutor for **${selectedCourse.code}: ${selectedCourse.title}**.\n\nAsk me to break down concepts, work through practice calculations, or prepare exam review questions.`;
  }, [selectedCourse]);

  // Messages beyond the initial greeting
  const [chatHistory, setChatHistory] = React.useState<ChatMessage[]>([]);

  // Derive full messages
  const messages: ChatMessage[] = React.useMemo(() => {
    return [{ role: 'assistant', content: initialGreeting }, ...chatHistory];
  }, [initialGreeting, chatHistory]);

  // Dynamic 4 suggestion chips derived from syllabus topics
  const suggestionChips = React.useMemo(() => {
    if (!selectedCourse) {
      return [
        'Core Principles & Definitions',
        'Step-by-Step Problem Solving',
        'Practice Exam Questions',
        'Key Formulas & Review',
      ];
    }

    const topicNames = courseTopics.map((t) => t.name).filter(Boolean);
    const chips: string[] = [];

    for (let i = 0; i < Math.min(4, topicNames.length); i++) {
      chips.push(`Explain ${topicNames[i]}`);
    }

    if (chips.length < 1) chips.push('Overview & Fundamentals');
    if (chips.length < 2) chips.push('Core Theories & Principles');
    if (chips.length < 3) chips.push('Step-by-step Practice Example');
    if (chips.length < 4) chips.push('Common Exam Pitfalls & Formulas');

    return chips.slice(0, 4);
  }, [selectedCourse, courseTopics]);

  const [input, setInput] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [failedMessage, setFailedMessage] = React.useState<string | null>(null);

  const bottomRef = React.useRef<HTMLDivElement>(null);
  const composerRef = React.useRef<HTMLTextAreaElement>(null);

  const { mutate: sendToAI, isPending } = useAIChat();

  // Scroll to bottom when messages update
  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isPending]);

  const handleCourseSelect = (newCourseId: string) => {
    if (newCourseId === selectedCourseId) return;

    if (chatHistory.length > 0) {
      setPendingCourseId(newCourseId);
    } else {
      setUserSelectedCourseId(newCourseId);
    }
  };

  const confirmCourseSwitch = () => {
    if (pendingCourseId) {
      setUserSelectedCourseId(pendingCourseId);
      setPendingCourseId(null);
      setErrorMessage(null);
      setFailedMessage(null);
      setChatHistory([]);
    }
  };

  const handleNewChat = () => {
    if (chatHistory.length > 0) {
      setPendingCourseId(selectedCourseId);
    } else {
      setChatHistory([]);
      setErrorMessage(null);
      setFailedMessage(null);
    }
  };

  const executeSend = (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isPending) return;

    const userMsg: ChatMessage = { role: 'user', content: trimmed };
    const nextHistory = [...chatHistory, userMsg];

    setChatHistory(nextHistory);
    setInput('');
    setErrorMessage(null);
    setFailedMessage(null);

    if (composerRef.current) {
      composerRef.current.style.height = 'auto';
    }

    const payload = {
      messages: nextHistory,
      courseId: selectedCourse?._id || undefined,
    };

    sendToAI(payload, {
      onSuccess: (res) => {
        setChatHistory((prev) => [...prev, { role: 'assistant', content: res.data.reply }]);
        setErrorMessage(null);
        setFailedMessage(null);
        composerRef.current?.focus();
      },
      onError: (err: any) => {
        const msg = err?.response?.data?.message || "We couldn't connect to the AI Tutor. Please try again.";
        setErrorMessage(msg);
        setFailedMessage(trimmed);
        setInput(trimmed);
        composerRef.current?.focus();
      },
    });
  };

  const handleSend = () => {
    executeSend(input);
  };

  const handleRetry = () => {
    if (failedMessage) {
      executeSend(failedMessage);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleChipClick = (promptText: string) => {
    executeSend(promptText);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const target = e.target;
    target.style.height = 'auto';
    target.style.height = `${Math.min(target.scrollHeight, 140)}px`;
  };

  const isConversationEmpty = messages.length <= 1;

  return (
    <AppLayout userName={user?.name || "Student"}>
      <div className="w-full max-w-[1440px] mx-auto h-[calc(100vh-80px)] flex flex-col pb-4">
        
        {/* Two-Pane Workspace Layout */}
        <div className="flex-1 flex gap-5 min-h-0 overflow-hidden">
          
          {/* ── LEFT PANE: Narrow Panel (Course, Topics, History) ── */}
          <aside className="w-72 shrink-0 hidden lg:flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-1 overflow-y-auto">
            
            {/* New Session Button */}
            <Button
              variant="primary"
              size="sm"
              onClick={handleNewChat}
              className="w-full justify-center shadow-xs"
            >
              <Plus size={15} className="mr-1.5" />
              New Study Session
            </Button>

            {/* Course Selector Section */}
            <div className="space-y-1.5 pt-1">
              <label htmlFor="course-select-pane" className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <BookOpen size={13} /> Course Curriculum
              </label>
              
              <select
                id="course-select-pane"
                value={selectedCourse?._id || ''}
                onChange={(e) => handleCourseSelect(e.target.value)}
                className="w-full h-9 px-2.5 text-xs font-semibold rounded-lg border border-border bg-surface-raised text-text-primary hover:border-border-hover focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer truncate"
              >
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.code}: {c.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Topic Quick Suggestions */}
            <div className="flex-1 space-y-2 pt-2 border-t border-border/70 min-h-0">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <Compass size={13} /> Syllabus Topics
              </span>

              <div className="space-y-1.5 overflow-y-auto max-h-60 pr-1">
                {courseTopics.length > 0 ? (
                  courseTopics.slice(0, 8).map((topic) => (
                    <button
                      key={topic._id || topic.name}
                      onClick={() => handleChipClick(`Explain ${topic.name} in detail with exam examples`)}
                      className="w-full text-left p-2 rounded-lg text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-raised transition-colors truncate block border border-transparent hover:border-border"
                      title={topic.name}
                    >
                      • {topic.name}
                    </button>
                  ))
                ) : (
                  <p className="text-xs text-text-muted italic px-2 py-1">
                    Select a course to view available topics.
                  </p>
                )}
              </div>
            </div>

            {/* Tutor Mode Info Card */}
            <div className="rounded-lg bg-surface-raised/60 border border-border/80 p-3 space-y-1 text-xs text-text-secondary mt-auto">
              <div className="flex items-center gap-1.5 font-semibold text-text-primary">
                <Sparkles size={13} className="text-primary" /> Adaptive Mode Active
              </div>
              <p className="text-[11px] text-text-muted leading-tight m-0">
                Responses adapt to your Elo level and enrolled curriculum.
              </p>
            </div>
          </aside>

          {/* ── RIGHT PANE: Chat Area (Fills full height) ── */}
          <main className="flex-1 flex flex-col min-w-0 rounded-xl border border-border bg-surface shadow-1 overflow-hidden relative">
            
            {/* Pane Header: Current course + Active indicator + Mobile Course Switcher */}
            <div className="shrink-0 px-4 sm:px-5 py-3 border-b border-border bg-surface flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                  <Bot size={17} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-text-primary m-0 truncate">
                      {selectedCourse ? `${selectedCourse.code} · ${selectedCourse.title}` : 'AI Study Tutor'}
                    </h2>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success bg-success-light px-2 py-0.2 rounded-full border border-success/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" /> Online
                    </span>
                  </div>
                  <p className="text-[11px] text-text-muted m-0 truncate hidden sm:block">
                    Interactive concept tutor and practice question assistant
                  </p>
                </div>
              </div>

              {/* Mobile controls */}
              <div className="flex items-center gap-2 lg:hidden">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleNewChat}
                  className="h-8 px-2.5 text-xs text-text-secondary"
                >
                  <RefreshCw size={13} className="mr-1" /> New
                </Button>
              </div>
            </div>

            {/* Chat Body */}
            {isCoursesLoading ? (
              <div className="flex-1 flex flex-col justify-center items-center p-8 space-y-3">
                <Skeleton className="w-12 h-12 rounded-full" />
                <Skeleton className="h-4 w-48 rounded" />
                <Skeleton className="h-3 w-64 rounded" />
              </div>
            ) : coursesError ? (
              <div className="flex-1 flex items-center justify-center p-6">
                <ErrorState
                  message="Failed to load your course curriculum. Please verify your connection."
                  onRetry={() => refetchCourses()}
                />
              </div>
            ) : (
              <div className="flex-1 flex flex-col min-h-0 relative">
                
                {/* Scrollable Message Stream */}
                <div
                  role="log"
                  aria-live="polite"
                  aria-atomic="false"
                  className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"
                >
                  {isConversationEmpty ? (
                    /* Centered Empty State with 2x2 Suggestion Chips */
                    <div className="h-full flex flex-col items-center justify-center text-center p-4 max-w-xl mx-auto my-auto space-y-4">
                      <div className="w-12 h-12 rounded-2xl bg-primary-light text-primary flex items-center justify-center shadow-1">
                        <Bot size={24} />
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-base font-semibold text-text-primary m-0">
                          What would you like to explore?
                        </h3>
                        <p className="text-xs text-text-secondary m-0 max-w-md">
                          Ask questions, break down formulas, or test your recall for {selectedCourse?.code || 'this course'}.
                        </p>
                      </div>

                      {/* 4 suggestion chips in 2x2 grid */}
                      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-left">
                        {suggestionChips.map((chip, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleChipClick(chip)}
                            className="p-3 rounded-xl border border-border bg-surface-raised hover:border-primary/40 hover:bg-surface hover:-translate-y-0.5 transition-all text-left text-xs font-medium text-text-primary cursor-pointer shadow-1 flex items-center justify-between group"
                          >
                            <span className="line-clamp-2">{chip}</span>
                            <Sparkles size={13} className="text-primary opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-1.5" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    /* Populated Messages Stream */
                    <div className="space-y-4 max-w-3xl mx-auto w-full">
                      {messages.map((msg, i) => {
                        const isUser = msg.role === 'user';
                        return (
                          <div
                            key={i}
                            className={`flex gap-3 items-start ${
                              isUser ? 'flex-row-reverse ml-auto max-w-lg' : 'mr-auto max-w-2xl'
                            }`}
                          >
                            {/* Avatar */}
                            <div
                              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-xs font-semibold ${
                                isUser
                                  ? 'bg-surface-raised text-text-secondary border border-border'
                                  : 'bg-primary-light text-primary'
                              }`}
                              aria-hidden="true"
                            >
                              {isUser ? <UserIcon size={14} /> : <Bot size={14} />}
                            </div>

                            {/* Message Bubble */}
                            <div
                              className={`p-3.5 sm:p-4 rounded-xl shadow-xs ${
                                isUser
                                  ? 'bg-primary-light text-text-primary border border-primary/20 rounded-tr-xs'
                                  : 'bg-surface text-text-primary border border-border rounded-tl-xs'
                              }`}
                            >
                              {isUser ? (
                                <p className="text-sm whitespace-pre-wrap leading-relaxed break-words m-0">
                                  {msg.content}
                                </p>
                              ) : (
                                <ChatMessageRenderer content={msg.content} />
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Typing indicator */}
                      {isPending && <TypingIndicator />}

                      {/* Inline error with retry */}
                      {errorMessage && (
                        <div
                          role="alert"
                          className="flex items-center justify-between gap-3 p-3 rounded-lg border border-danger/30 bg-danger-light text-danger text-xs max-w-md mr-auto"
                        >
                          <div className="flex items-center gap-2">
                            <AlertCircle size={15} className="shrink-0" />
                            <span>{errorMessage}</span>
                          </div>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={handleRetry}
                            className="h-6 px-2 text-xs font-semibold shrink-0"
                          >
                            Retry
                          </Button>
                        </div>
                      )}

                      <div ref={bottomRef} className="h-1" />
                    </div>
                  )}
                </div>

                {/* ── Pinned Composer at Bottom ── */}
                <div className="shrink-0 p-3 sm:p-4 border-t border-border bg-surface">
                  <div className="max-w-3xl mx-auto w-full space-y-1.5">
                    <div className="relative flex items-end gap-2 bg-surface-raised border border-border focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 rounded-xl p-2 transition-all shadow-xs">
                      <textarea
                        ref={composerRef}
                        value={input}
                        onChange={handleInputChange}
                        onKeyDown={handleKeyDown}
                        placeholder={selectedCourse ? `Ask anything about ${selectedCourse.code}... (Enter to send)` : 'Ask a question...'}
                        rows={1}
                        disabled={isPending}
                        className="w-full px-2.5 py-1.5 bg-transparent text-sm text-text-primary placeholder:text-text-muted resize-none focus:outline-none min-h-9 max-h-32 leading-relaxed scrollbar-none disabled:opacity-60"
                      />

                      <button
                        type="button"
                        onClick={handleSend}
                        disabled={!input.trim() || isPending}
                        aria-label="Send message to AI Tutor"
                        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all shrink-0 ${
                          input.trim() && !isPending
                            ? 'bg-primary text-white hover:bg-primary-hover shadow-xs active:scale-95 cursor-pointer'
                            : 'bg-surface text-text-muted cursor-not-allowed opacity-50 border border-border'
                        }`}
                      >
                        <Send size={15} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-text-muted px-1">
                      <span>Shift+Enter for newline</span>
                      <span className="hidden sm:inline">Calibrated to LASUSTECH syllabus</span>
                    </div>
                  </div>
                </div>

              </div>
            )}

          </main>

        </div>

        {/* Confirmation modal on course switch */}
        <ConfirmDialog
          isOpen={!!pendingCourseId}
          title="Switch Course Context?"
          message="Switching courses will start a new conversation tuned to the selected course curriculum."
          confirmText="Switch Course"
          cancelText="Stay Here"
          onConfirm={confirmCourseSwitch}
          onCancel={() => setPendingCourseId(null)}
        />

      </div>
    </AppLayout>
  );
}
