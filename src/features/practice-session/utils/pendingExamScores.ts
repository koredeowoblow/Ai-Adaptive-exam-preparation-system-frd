export interface PendingExamScore {
  sessionId: string;
  courseTitle: string;
  submittedAt: number;
}

export const PENDING_EXAM_SCORES_KEY = 'pending_exam_scores';

export function registerPendingExamScore(session: PendingExamScore) {
  try {
    const existingRaw = localStorage.getItem(PENDING_EXAM_SCORES_KEY);
    const existing: PendingExamScore[] = existingRaw ? JSON.parse(existingRaw) : [];
    // Filter duplicates and append
    const updated = [...existing.filter((s) => s.sessionId !== session.sessionId), session];
    localStorage.setItem(PENDING_EXAM_SCORES_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Failed to register pending exam score in localStorage:', err);
  }
}
