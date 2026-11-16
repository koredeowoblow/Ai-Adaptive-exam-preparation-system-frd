import * as React from 'react';
import { toast } from 'sonner';
import { useNavigate } from '@tanstack/react-router';
import { practiceApi } from '../api/practice.api';

export interface PendingExamScore {
  sessionId: string;
  courseTitle: string;
  submittedAt: number;
}

const STORAGE_KEY = 'pending_exam_scores';

export function registerPendingExamScore(session: PendingExamScore) {
  try {
    const existingRaw = localStorage.getItem(STORAGE_KEY);
    const existing: PendingExamScore[] = existingRaw ? JSON.parse(existingRaw) : [];
    // Filter duplicates and append
    const updated = [...existing.filter(s => s.sessionId !== session.sessionId), session];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Failed to register pending exam score in localStorage:', err);
  }
}

export const ScoreReadyNotifier: React.FC = () => {
  const navigate = useNavigate();

  React.useEffect(() => {
    let timerId: any = null;
    let isCancelled = false;

    const checkPendingScores = async () => {
      let pending: PendingExamScore[] = [];
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) pending = JSON.parse(raw);
      } catch {
        pending = [];
      }

      if (pending.length === 0) return;

      const remaining: PendingExamScore[] = [];

      for (const item of pending) {
        if (isCancelled) break;

        // Discard items older than 24 hours to prevent stale polling
        if (Date.now() - item.submittedAt > 24 * 60 * 60 * 1000) {
          continue;
        }

        try {
          const res = await practiceApi.getSession(item.sessionId);
          const session = res?.data?.session || (res as any)?.session;

          if (session && session.status === 'completed') {
            const scorePct = Math.round(session.score ?? 0);
            const courseName = item.courseTitle || 'Your Exam';

            toast.success(`Exam Results Ready! ${courseName}`, {
              description: `Scored ${scorePct}% • Your complete performance breakdown and review are now ready.`,
              duration: 15000,
              action: {
                label: 'View Score',
                onClick: () => {
                  navigate({ to: `/practice/$sessionId/review`, params: { sessionId: item.sessionId } });
                },
              },
            });
            // Item resolved, do not add to remaining
          } else {
            // Still pending grading
            remaining.push(item);
          }
        } catch {
          // If network fails temporarily, keep in remaining
          remaining.push(item);
        }
      }

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
      } catch {
        // ignore
      }
    };

    // Initial check after 2 seconds
    timerId = setTimeout(() => {
      checkPendingScores();
      // Then check every 4 seconds
      timerId = setInterval(checkPendingScores, 4000);
    }, 2000);

    return () => {
      isCancelled = true;
      if (timerId) clearInterval(timerId);
    };
  }, [navigate]);

  return null;
};
