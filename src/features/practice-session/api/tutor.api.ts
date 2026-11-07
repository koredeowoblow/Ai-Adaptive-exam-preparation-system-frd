import { apiClient } from '../../../shared/api-client/client';

export type TutorMode = 'standard' | 'simpler' | 'steps' | 'similar_question';

export interface TutorExplanationPayload {
  questionId: string;
  mode?: TutorMode;
  studentAnswer?: string;
}

export interface TutorExplanationData {
  source: 'ai' | 'cache' | 'fallback';
  explanation: string;
  keyTakeaway?: string;
  steps?: string[];
  similarQuestion?: {
    questionText: string;
    options: Array<{ id: string; text: string }>;
    correctAnswer: string;
    explanation: string;
  };
  mistakePatternTip?: string;
  remainingDailyQuota: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const tutorApi = {
  getExplanation: async (payload: TutorExplanationPayload): Promise<ApiResponse<TutorExplanationData>> => {
    return apiClient.post('/tutor/explain', payload);
  },

  getMistakeTip: async (): Promise<ApiResponse<{ tip: string }>> => {
    return apiClient.get('/tutor/mistake-tip');
  },
};

