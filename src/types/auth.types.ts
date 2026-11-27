export interface AuthUser {
  id: string;
  name: string;
  email: string;
  departmentId?: string;
  level?: '100L' | '200L' | '300L' | '400L' | '500L';
  nextExamDate?: string | null;
  courseExamDates?: Record<string, string>;
  isOnboarded?: boolean;
  role?: 'student' | 'admin' | 'superAdmin' | 'lecturer';
}


export interface AuthResponse {
  success: boolean;
  data: {
    user: AuthUser;
    accessToken: string;
  };
}

export interface GetMeResponse {
  success: boolean;
  data: AuthUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}
