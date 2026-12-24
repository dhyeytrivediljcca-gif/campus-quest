import { getPlayerSessionToken } from '@/utils/session';
import {
  getLocalAdminToken,
  isLocalSandboxActive,
  isSupabaseConfigured,
  supabase,
} from './supabase';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string) || '';
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || '';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function callEdgeFunction<T>(
  functionName: string,
  options: {
    method?: 'GET' | 'POST';
    body?: unknown;
    query?: Record<string, string>;
    useAdminAuth?: boolean;
    usePlayerToken?: boolean;
  } = {}
): Promise<T> {
  const useLocal = isLocalSandboxActive;

  if (!isSupabaseConfigured && !useLocal) {
    throw new ApiError(
      'Supabase environment variables are not configured yet.',
      503,
      'CONFIG_MISSING'
    );
  }

  const method = options.method ?? (options.body !== undefined ? 'POST' : 'GET');
  const url = useLocal
    ? new URL(`${window.location.origin}/__local_api/${functionName}`)
    : new URL(`${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/${functionName}`);
  if (options.query) {
    for (const [k, v] of Object.entries(options.query)) {
      if (v) url.searchParams.set(k, v);
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (!useLocal) {
    headers.apikey = SUPABASE_ANON_KEY;
  }

  if (options.useAdminAuth) {
    if (useLocal) {
      const localToken = getLocalAdminToken();
      if (!localToken) {
        throw new ApiError('Admin session expired. Please sign in again.', 401, 'UNAUTHORIZED');
      }
      headers.Authorization = `Bearer ${localToken}`;
    } else {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new ApiError('Admin session expired. Please sign in again.', 401, 'UNAUTHORIZED');
      }
      headers.Authorization = `Bearer ${session.access_token}`;
    }
  } else if (!useLocal) {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }

  if (options.usePlayerToken) {
    const token = getPlayerSessionToken();
    if (token) {
      headers['x-player-token'] = token;
    }
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Network connection interrupted. Please check your internet and try again.',
      0,
      'NETWORK_ERROR'
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      data?.error || 'Request failed. Please try again.',
      response.status,
      data?.code
    );
  }

  return data as T;
}

export const playerApi = {
  register: (name: string) =>
    callEdgeFunction<{
      sessionToken: string;
      player: { id: string; name: string; currentStageNumber: number; startedAt: string };
    }>('register-player', {
      method: 'POST',
      body: { name },
    }),

  getGameState: () =>
    callEdgeFunction<import('@/types/game').GameStateResponse>('get-game-state', {
      method: 'GET',
      usePlayerToken: true,
    }),

  submitAnswer: (stageId: string, answer: string) =>
    callEdgeFunction<{
      correct: boolean;
      alreadyVerified?: boolean;
      message: string;
      checkpoint?: import('@/types/game').PublicCheckpoint | null;
    }>('submit-answer', {
      method: 'POST',
      body: { stageId, answer },
      usePlayerToken: true,
    }),

  verifyClue: (stageId: string, secretCode: string) =>
    callEdgeFunction<{
      valid: boolean;
      completed?: boolean;
      alreadyCompleted?: boolean;
      next_stage_number?: number;
      next_stage_title?: string;
      completed_at?: string;
      elapsed_seconds?: number;
      message: string;
    }>('verify-clue', {
      method: 'POST',
      body: { stageId, secretCode },
      usePlayerToken: true,
    }),

  getCompletion: () =>
    callEdgeFunction<{
      completed: boolean;
      player: { id: string; name: string };
      startedAt: string;
      completedAt: string;
      elapsedSeconds: number;
      rank: number | null;
      leaderboardEnabled: boolean;
    }>('complete-hunt', {
      method: 'GET',
      usePlayerToken: true,
    }),

  getLeaderboard: () =>
    callEdgeFunction<import('@/types/game').LeaderboardResponse>('get-leaderboard', {
      method: 'GET',
    }),
};

export const adminApi = {
  // Students
  listStudents: () =>
    callEdgeFunction<{ students: import('@/types/game').AdminStudentRecord[] }>(
      'admin-manage-students',
      { method: 'GET', useAdminAuth: true }
    ),
  getStudentDetail: (playerId: string) =>
    callEdgeFunction<{
      student: import('@/types/game').AdminStudentRecord;
      progress: Record<string, unknown> | null;
      completions: Array<Record<string, unknown>>;
      attempts: Array<Record<string, unknown>>;
    }>('admin-manage-students', {
      method: 'GET',
      query: { playerId },
      useAdminAuth: true,
    }),
  mutateStudent: (payload: Record<string, unknown>) =>
    callEdgeFunction<{ success: boolean; playerId?: string }>('admin-manage-students', {
      method: 'POST',
      body: payload,
      useAdminAuth: true,
    }),

  // Questions
  listQuestions: () =>
    callEdgeFunction<{ questions: import('@/types/game').AdminQuestionRecord[] }>(
      'admin-manage-questions',
      { method: 'GET', useAdminAuth: true }
    ),
  mutateQuestion: (payload: Record<string, unknown>) =>
    callEdgeFunction<{ success: boolean; question?: import('@/types/game').AdminQuestionRecord }>(
      'admin-manage-questions',
      { method: 'POST', body: payload, useAdminAuth: true }
    ),

  // Checkpoints
  listCheckpoints: () =>
    callEdgeFunction<{ checkpoints: import('@/types/game').AdminCheckpointRecord[] }>(
      'admin-manage-checkpoints',
      { method: 'GET', useAdminAuth: true }
    ),
  mutateCheckpoint: (payload: Record<string, unknown>) =>
    callEdgeFunction<{
      success: boolean;
      checkpoint?: import('@/types/game').AdminCheckpointRecord;
    }>('admin-manage-checkpoints', {
      method: 'POST',
      body: payload,
      useAdminAuth: true,
    }),

  // Stages
  listStages: () =>
    callEdgeFunction<{ stages: import('@/types/game').AdminStageRecord[] }>(
      'admin-manage-stages',
      { method: 'GET', useAdminAuth: true }
    ),
  mutateStage: (payload: Record<string, unknown>) =>
    callEdgeFunction<{ success: boolean; stage?: import('@/types/game').AdminStageRecord }>(
      'admin-manage-stages',
      { method: 'POST', body: payload, useAdminAuth: true }
    ),

  // Analytics
  getAnalytics: () =>
    callEdgeFunction<import('@/types/game').AdminAnalyticsResponse>('admin-get-analytics', {
      method: 'GET',
      useAdminAuth: true,
    }),

  // Settings
  getSettings: () =>
    callEdgeFunction<{
      settings: import('@/types/game').EventSettings;
      admin: import('@/types/game').AdminUser;
    }>('admin-manage-settings', { method: 'GET', useAdminAuth: true }),
  mutateSettings: (payload: Record<string, unknown>) =>
    callEdgeFunction<{ success: boolean; settings?: import('@/types/game').EventSettings }>(
      'admin-manage-settings',
      { method: 'POST', body: payload, useAdminAuth: true }
    ),

  // Activity logs
  getActivityLogs: (entityType = 'all', limit = 100) =>
    callEdgeFunction<{ logs: import('@/types/game').AdminActivityLog[] }>(
      'admin-get-activity-logs',
      {
        method: 'GET',
        query: { entityType, limit: String(limit) },
        useAdminAuth: true,
      }
    ),

  localDevLogin: (email: string, password: string) =>
    callEdgeFunction<{
      accessToken: string;
      admin: import('@/types/game').AdminUser;
    }>('local-admin-login', {
      method: 'POST',
      body: { email, password },
    }),
};
