export type EventStatus = 'upcoming' | 'live' | 'paused' | 'ended';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type FloorId = 'ground' | 'first';

export interface EventSettings {
  id?: number;
  event_name: string;
  event_description: string;
  registration_open: boolean;
  event_status: EventStatus;
  leaderboard_enabled: boolean;
  max_attempts_per_minute?: number;
  updated_at?: string;
}

export interface MapPosition {
  x: number;
  y: number;
  roomId?: string;
}

export interface PublicQuestion {
  id: string;
  title: string;
  questionText: string;
  hint: string | null;
  difficulty: DifficultyLevel;
}

export interface PublicCheckpoint {
  id: string;
  name: string;
  description: string;
  floor: FloorId;
  mapPosition: MapPosition;
  navigationInstructions: string;
}

export interface GameStateResponse {
  authenticated: boolean;
  error?: string;
  code?: string;
  eventSettings: EventSettings | null;
  player?: {
    id: string;
    name: string;
    status: 'active' | 'completed' | 'blocked';
  };
  progress?: {
    status: 'in_progress' | 'completed';
    currentStageId: string | null;
    currentStageNumber: number;
    answerVerified: boolean;
    answerVerifiedAt: string | null;
    startedAt: string;
    completedAt: string | null;
    elapsedSeconds: number | null;
    totalStages: number;
    completedCount: number;
    rank: number | null;
  };
  currentStage?: {
    id: string;
    stageNumber: number;
    title: string;
    description: string;
    question: PublicQuestion | null;
  } | null;
  revealedCheckpoint?: PublicCheckpoint | null;
  completedCheckpoints?: Array<{
    stageId: string;
    stageNumber: number;
    stageTitle: string;
    completedAt: string;
    checkpoint: {
      id: string;
      name: string;
      floor: FloorId;
      map_position: MapPosition;
    } | null;
  }>;
}

export interface LeaderboardCompletedEntry {
  rank: number;
  playerId: string;
  playerName: string;
  elapsedSeconds: number;
  completedAt: string;
  status: string;
}

export interface LeaderboardActiveEntry {
  playerId: string;
  playerName: string;
  currentStageNumber: number;
  startedAt: string;
  status: string;
}

export interface LeaderboardResponse {
  enabled: boolean;
  eventName: string;
  eventStatus?: EventStatus;
  totalStages: number;
  completedEntries: LeaderboardCompletedEntry[];
  activeEntries: LeaderboardActiveEntry[];
}

export interface AdminUser {
  adminUserId: string;
  authUserId: string;
  email: string;
  displayName: string;
  role: 'super_admin' | 'admin' | 'moderator';
}

export interface AdminStudentRecord {
  id: string;
  name: string;
  player_status: 'active' | 'completed' | 'blocked';
  is_blocked: boolean;
  created_at: string;
  updated_at: string;
  game_progress: Array<{
    current_stage_id: string | null;
    current_stage_number: number;
    answer_verified: boolean;
    status: 'in_progress' | 'completed';
    started_at: string;
    completed_at: string | null;
    elapsed_seconds: number | null;
  }> | null;
}

export interface AdminQuestionRecord {
  id: string;
  title: string;
  question_text: string;
  accepted_answers: string[];
  hint: string | null;
  difficulty: DifficultyLevel;
  is_active: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  assignedStage?: {
    id: string;
    stage_number: number;
    title: string;
  } | null;
}

export interface AdminCheckpointRecord {
  id: string;
  name: string;
  description: string;
  floor: FloorId;
  map_position: MapPosition;
  navigation_instructions: string;
  secret_code_masked: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminStageRecord {
  id: string;
  stage_number: number;
  title: string;
  description: string;
  question_id: string | null;
  checkpoint_id: string | null;
  is_active: boolean;
  playersCurrentlyHere: number;
  totalCompletions: number;
  questions: {
    id: string;
    title: string;
    difficulty: DifficultyLevel;
    is_active: boolean;
  } | null;
  checkpoints: {
    id: string;
    name: string;
    floor: FloorId;
    is_active: boolean;
  } | null;
}

export interface AdminAnalyticsResponse {
  summary: {
    totalPlayers: number;
    activePlayers: number;
    completedPlayers: number;
    blockedPlayers: number;
    avgCompletionSeconds: number | null;
    fastestCompletionSeconds: number | null;
    totalIncorrectAnswers: number;
    totalIncorrectClues: number;
  };
  stageStats: Array<{
    stageId: string;
    stageNumber: number;
    title: string;
    isActive: boolean;
    playersOnStage: number;
    completionsCount: number;
    correctAnswers: number;
    wrongAnswers: number;
    correctClues: number;
    wrongClues: number;
    successRate: number;
    avgStageSeconds: number | null;
  }>;
  completionTrends: Array<{ timestamp: string; count: number }>;
  topFinishers: Array<{
    rank: number;
    playerId: string;
    playerName: string;
    elapsedSeconds: number;
    completedAt: string;
  }>;
  liveActivity: Array<{
    playerId: string;
    playerName: string;
    currentStageNumber: number;
    status: string;
    startedAt: string;
    completedAt: string | null;
  }>;
  recentLogs: AdminActivityLog[];
}

export interface AdminActivityLog {
  id: string;
  admin_user_id: string | null;
  admin_email: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}
