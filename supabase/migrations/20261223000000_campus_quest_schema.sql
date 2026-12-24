-- CAMPUS QUEST — Complete Production Database Schema
-- L J College of Computer Applications (LJCCA), Ahmedabad
-- Strictly enforces server-side game progression, RLS, and zero secret exposure.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. CORE TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 60),
  normalized_name text NOT NULL,
  session_token_hash text NOT NULL UNIQUE,
  player_status text NOT NULL DEFAULT 'active' CHECK (player_status IN ('active', 'completed', 'blocked')),
  is_blocked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_players_normalized_name ON public.players (normalized_name);
CREATE INDEX IF NOT EXISTS idx_players_status ON public.players (player_status, is_blocked);

CREATE TABLE IF NOT EXISTS public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  question_text text NOT NULL CHECK (char_length(trim(question_text)) >= 1),
  accepted_answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  hint text,
  difficulty text NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  is_active boolean NOT NULL DEFAULT true,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.checkpoints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  description text NOT NULL DEFAULT '',
  floor text NOT NULL CHECK (floor IN ('ground', 'first')),
  map_position jsonb NOT NULL DEFAULT '{"x": 0, "y": 0, "roomId": ""}'::jsonb,
  navigation_instructions text NOT NULL DEFAULT '',
  secret_code_hash text NOT NULL,
  secret_code_masked text NOT NULL DEFAULT '****',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.game_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stage_number integer NOT NULL CHECK (stage_number >= 1),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  description text NOT NULL DEFAULT '',
  question_id uuid REFERENCES public.questions(id) ON DELETE SET NULL,
  checkpoint_id uuid REFERENCES public.checkpoints(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_game_stages_stage_number UNIQUE (stage_number) DEFERRABLE INITIALLY DEFERRED
);

CREATE INDEX IF NOT EXISTS idx_game_stages_active_order ON public.game_stages (is_active, stage_number);

CREATE TABLE IF NOT EXISTS public.game_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL UNIQUE REFERENCES public.players(id) ON DELETE CASCADE,
  current_stage_id uuid REFERENCES public.game_stages(id) ON DELETE SET NULL,
  current_stage_number integer NOT NULL DEFAULT 1,
  answer_verified boolean NOT NULL DEFAULT false,
  answer_verified_at timestamptz,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  elapsed_seconds integer,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_game_progress_status_elapsed
  ON public.game_progress (status, elapsed_seconds ASC NULLS LAST, completed_at ASC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_game_progress_stage ON public.game_progress (current_stage_id);

CREATE TABLE IF NOT EXISTS public.stage_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  stage_id uuid NOT NULL REFERENCES public.game_stages(id) ON DELETE CASCADE,
  stage_number integer NOT NULL,
  stage_started_at timestamptz NOT NULL DEFAULT now(),
  answer_verified_at timestamptz,
  checkpoint_verified_at timestamptz,
  completed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_stage_completions_player_stage UNIQUE (player_id, stage_id)
);

CREATE INDEX IF NOT EXISTS idx_stage_completions_player ON public.stage_completions (player_id, stage_number);

CREATE TABLE IF NOT EXISTS public.attempt_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  stage_id uuid REFERENCES public.game_stages(id) ON DELETE SET NULL,
  attempt_type text NOT NULL CHECK (attempt_type IN ('answer', 'clue')),
  is_correct boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_attempt_logs_rate_limit
  ON public.attempt_logs (player_id, attempt_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attempt_logs_stage ON public.attempt_logs (stage_id, attempt_type, is_correct);

CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  display_name text NOT NULL DEFAULT 'Event Admin',
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'moderator')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.event_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  event_name text NOT NULL DEFAULT 'CAMPUS QUEST',
  event_description text NOT NULL DEFAULT 'THE HUNT BEGINS HERE — L J College of Computer Applications (LJCCA), Ahmedabad',
  registration_open boolean NOT NULL DEFAULT true,
  event_status text NOT NULL DEFAULT 'live' CHECK (event_status IN ('upcoming', 'live', 'paused', 'ended')),
  leaderboard_enabled boolean NOT NULL DEFAULT true,
  max_attempts_per_minute integer NOT NULL DEFAULT 15 CHECK (max_attempts_per_minute BETWEEN 3 AND 120),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.event_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid REFERENCES public.admin_users(id) ON DELETE SET NULL,
  admin_email text NOT NULL DEFAULT 'system',
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_created ON public.admin_activity_logs (created_at DESC);

-- Safe, zero-secret public projection used for Realtime leaderboard updates
CREATE TABLE IF NOT EXISTS public.public_leaderboard_feed (
  player_id uuid PRIMARY KEY REFERENCES public.players(id) ON DELETE CASCADE,
  player_name text NOT NULL,
  current_stage_number integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'in_progress',
  started_at timestamptz NOT NULL,
  completed_at timestamptz,
  elapsed_seconds integer,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_public_leaderboard_ranking
  ON public.public_leaderboard_feed (status, elapsed_seconds ASC NULLS LAST, completed_at ASC NULLS LAST);

-- ============================================================================
-- 2. TRIGGERS FOR TIMESTAMPS AND SAFE LEADERBOARD SYNC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.cq_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_players_updated ON public.players;
CREATE TRIGGER trg_players_updated BEFORE UPDATE ON public.players
  FOR EACH ROW EXECUTE FUNCTION public.cq_set_updated_at();

DROP TRIGGER IF EXISTS trg_questions_updated ON public.questions;
CREATE TRIGGER trg_questions_updated BEFORE UPDATE ON public.questions
  FOR EACH ROW EXECUTE FUNCTION public.cq_set_updated_at();

DROP TRIGGER IF EXISTS trg_checkpoints_updated ON public.checkpoints;
CREATE TRIGGER trg_checkpoints_updated BEFORE UPDATE ON public.checkpoints
  FOR EACH ROW EXECUTE FUNCTION public.cq_set_updated_at();

DROP TRIGGER IF EXISTS trg_game_stages_updated ON public.game_stages;
CREATE TRIGGER trg_game_stages_updated BEFORE UPDATE ON public.game_stages
  FOR EACH ROW EXECUTE FUNCTION public.cq_set_updated_at();

DROP TRIGGER IF EXISTS trg_game_progress_updated ON public.game_progress;
CREATE TRIGGER trg_game_progress_updated BEFORE UPDATE ON public.game_progress
  FOR EACH ROW EXECUTE FUNCTION public.cq_set_updated_at();

DROP TRIGGER IF EXISTS trg_event_settings_updated ON public.event_settings;
CREATE TRIGGER trg_event_settings_updated BEFORE UPDATE ON public.event_settings
  FOR EACH ROW EXECUTE FUNCTION public.cq_set_updated_at();

CREATE OR REPLACE FUNCTION public.cq_sync_leaderboard_from_progress()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_player record;
BEGIN
  SELECT id, name, is_blocked INTO v_player FROM public.players WHERE id = NEW.player_id;
  IF NOT FOUND OR v_player.is_blocked THEN
    DELETE FROM public.public_leaderboard_feed WHERE player_id = NEW.player_id;
    RETURN NEW;
  END IF;

  INSERT INTO public.public_leaderboard_feed (
    player_id, player_name, current_stage_number, status, started_at, completed_at, elapsed_seconds, updated_at
  ) VALUES (
    NEW.player_id, v_player.name, NEW.current_stage_number, NEW.status, NEW.started_at, NEW.completed_at, NEW.elapsed_seconds, now()
  )
  ON CONFLICT (player_id) DO UPDATE SET
    player_name = EXCLUDED.player_name,
    current_stage_number = EXCLUDED.current_stage_number,
    status = EXCLUDED.status,
    started_at = EXCLUDED.started_at,
    completed_at = EXCLUDED.completed_at,
    elapsed_seconds = EXCLUDED.elapsed_seconds,
    updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_leaderboard_progress ON public.game_progress;
CREATE TRIGGER trg_sync_leaderboard_progress
  AFTER INSERT OR UPDATE ON public.game_progress
  FOR EACH ROW EXECUTE FUNCTION public.cq_sync_leaderboard_from_progress();

CREATE OR REPLACE FUNCTION public.cq_sync_leaderboard_from_player()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prog record;
BEGIN
  IF NEW.is_blocked THEN
    DELETE FROM public.public_leaderboard_feed WHERE player_id = NEW.id;
    RETURN NEW;
  END IF;

  SELECT * INTO v_prog FROM public.game_progress WHERE player_id = NEW.id;
  IF FOUND THEN
    INSERT INTO public.public_leaderboard_feed (
      player_id, player_name, current_stage_number, status, started_at, completed_at, elapsed_seconds, updated_at
    ) VALUES (
      NEW.id, NEW.name, v_prog.current_stage_number, v_prog.status, v_prog.started_at, v_prog.completed_at, v_prog.elapsed_seconds, now()
    )
    ON CONFLICT (player_id) DO UPDATE SET
      player_name = EXCLUDED.player_name,
      current_stage_number = EXCLUDED.current_stage_number,
      status = EXCLUDED.status,
      started_at = EXCLUDED.started_at,
      completed_at = EXCLUDED.completed_at,
      elapsed_seconds = EXCLUDED.elapsed_seconds,
      updated_at = now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_leaderboard_player ON public.players;
CREATE TRIGGER trg_sync_leaderboard_player
  AFTER UPDATE OF name, is_blocked ON public.players
  FOR EACH ROW EXECUTE FUNCTION public.cq_sync_leaderboard_from_player();

-- ============================================================================
-- 3. ATOMIC SERVER-SIDE GAME ENGINE RPCS (service_role only)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.cq_register_player(
  p_name text,
  p_normalized_name text,
  p_session_token_hash text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_first_stage record;
  v_player_id uuid;
  v_started_at timestamptz := now();
BEGIN
  SELECT id, stage_number
  INTO v_first_stage
  FROM public.game_stages
  WHERE is_active = true
  ORDER BY stage_number ASC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NO_ACTIVE_STAGES';
  END IF;

  INSERT INTO public.players (name, normalized_name, session_token_hash, player_status, is_blocked)
  VALUES (trim(p_name), p_normalized_name, p_session_token_hash, 'active', false)
  RETURNING id INTO v_player_id;

  INSERT INTO public.game_progress (
    player_id,
    current_stage_id,
    current_stage_number,
    answer_verified,
    status,
    started_at
  ) VALUES (
    v_player_id,
    v_first_stage.id,
    v_first_stage.stage_number,
    false,
    'in_progress',
    v_started_at
  );

  RETURN jsonb_build_object(
    'player_id', v_player_id,
    'name', trim(p_name),
    'current_stage_id', v_first_stage.id,
    'current_stage_number', v_first_stage.stage_number,
    'started_at', v_started_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.cq_verify_answer_and_reveal(
  p_player_id uuid,
  p_stage_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prog record;
  v_now timestamptz := now();
BEGIN
  SELECT * INTO v_prog
  FROM public.game_progress
  WHERE player_id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROGRESS_NOT_FOUND';
  END IF;

  IF v_prog.status = 'completed' THEN
    RAISE EXCEPTION 'HUNT_ALREADY_COMPLETED';
  END IF;

  IF v_prog.current_stage_id IS DISTINCT FROM p_stage_id THEN
    RAISE EXCEPTION 'STAGE_MISMATCH';
  END IF;

  IF NOT v_prog.answer_verified THEN
    UPDATE public.game_progress
    SET answer_verified = true,
        answer_verified_at = v_now
    WHERE id = v_prog.id;
  END IF;

  RETURN jsonb_build_object(
    'answer_verified', true,
    'answer_verified_at', COALESCE(v_prog.answer_verified_at, v_now)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.cq_verify_clue_and_advance(
  p_player_id uuid,
  p_stage_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prog record;
  v_curr_stage record;
  v_next_stage record;
  v_now timestamptz := now();
  v_elapsed integer;
BEGIN
  SELECT * INTO v_prog
  FROM public.game_progress
  WHERE player_id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROGRESS_NOT_FOUND';
  END IF;

  IF v_prog.status = 'completed' THEN
    RETURN jsonb_build_object(
      'completed', true,
      'already_completed', true,
      'completed_at', v_prog.completed_at,
      'elapsed_seconds', v_prog.elapsed_seconds
    );
  END IF;

  IF v_prog.current_stage_id IS DISTINCT FROM p_stage_id THEN
    RAISE EXCEPTION 'STAGE_MISMATCH';
  END IF;

  IF NOT v_prog.answer_verified THEN
    RAISE EXCEPTION 'ANSWER_NOT_VERIFIED';
  END IF;

  SELECT * INTO v_curr_stage
  FROM public.game_stages
  WHERE id = p_stage_id;

  INSERT INTO public.stage_completions (
    player_id,
    stage_id,
    stage_number,
    stage_started_at,
    answer_verified_at,
    checkpoint_verified_at,
    completed_at
  ) VALUES (
    p_player_id,
    p_stage_id,
    v_curr_stage.stage_number,
    COALESCE(v_prog.updated_at, v_prog.started_at),
    v_prog.answer_verified_at,
    v_now,
    v_now
  )
  ON CONFLICT (player_id, stage_id) DO NOTHING;

  SELECT * INTO v_next_stage
  FROM public.game_stages
  WHERE is_active = true
    AND stage_number > v_curr_stage.stage_number
  ORDER BY stage_number ASC
  LIMIT 1;

  IF FOUND THEN
    UPDATE public.game_progress
    SET current_stage_id = v_next_stage.id,
        current_stage_number = v_next_stage.stage_number,
        answer_verified = false,
        answer_verified_at = NULL
    WHERE id = v_prog.id;

    RETURN jsonb_build_object(
      'completed', false,
      'next_stage_id', v_next_stage.id,
      'next_stage_number', v_next_stage.stage_number,
      'next_stage_title', v_next_stage.title
    );
  ELSE
    v_elapsed := GREATEST(1, FLOOR(EXTRACT(EPOCH FROM (v_now - v_prog.started_at)))::integer);

    UPDATE public.game_progress
    SET status = 'completed',
        completed_at = v_now,
        elapsed_seconds = v_elapsed
    WHERE id = v_prog.id;

    UPDATE public.players
    SET player_status = 'completed'
    WHERE id = p_player_id AND is_blocked = false;

    RETURN jsonb_build_object(
      'completed', true,
      'already_completed', false,
      'completed_at', v_now,
      'elapsed_seconds', v_elapsed
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.cq_reset_player_progress(p_player_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_first_stage record;
BEGIN
  SELECT id, stage_number
  INTO v_first_stage
  FROM public.game_stages
  WHERE is_active = true
  ORDER BY stage_number ASC
  LIMIT 1;

  DELETE FROM public.stage_completions WHERE player_id = p_player_id;
  DELETE FROM public.attempt_logs WHERE player_id = p_player_id;

  UPDATE public.players
  SET player_status = CASE WHEN is_blocked THEN 'blocked' ELSE 'active' END
  WHERE id = p_player_id;

  UPDATE public.game_progress
  SET current_stage_id = v_first_stage.id,
      current_stage_number = COALESCE(v_first_stage.stage_number, 1),
      answer_verified = false,
      answer_verified_at = NULL,
      status = 'in_progress',
      started_at = now(),
      completed_at = NULL,
      elapsed_seconds = NULL
  WHERE player_id = p_player_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.cq_reset_event()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.attempt_logs;
  DELETE FROM public.stage_completions;
  DELETE FROM public.game_progress;
  DELETE FROM public.public_leaderboard_feed;
  DELETE FROM public.players;
END;
$$;

CREATE OR REPLACE FUNCTION public.cq_reorder_stages(p_stage_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_idx integer := 1;
  v_id uuid;
BEGIN
  SET CONSTRAINTS uq_game_stages_stage_number DEFERRED;
  FOREACH v_id IN ARRAY p_stage_ids
  LOOP
    UPDATE public.game_stages
    SET stage_number = v_idx
    WHERE id = v_id;
    v_idx := v_idx + 1;
  END LOOP;
END;
$$;

-- Restrict RPC execution strictly to service_role
REVOKE ALL ON FUNCTION public.cq_register_player(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cq_register_player(text, text, text) TO service_role;

REVOKE ALL ON FUNCTION public.cq_verify_answer_and_reveal(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cq_verify_answer_and_reveal(uuid, uuid) TO service_role;

REVOKE ALL ON FUNCTION public.cq_verify_clue_and_advance(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cq_verify_clue_and_advance(uuid, uuid) TO service_role;

REVOKE ALL ON FUNCTION public.cq_reset_player_progress(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cq_reset_player_progress(uuid) TO service_role;

REVOKE ALL ON FUNCTION public.cq_reset_event() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cq_reset_event() TO service_role;

REVOKE ALL ON FUNCTION public.cq_reorder_stages(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cq_reorder_stages(uuid[]) TO service_role;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stage_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempt_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_leaderboard_feed ENABLE ROW LEVEL SECURITY;

-- Public leaderboard feed: readable ONLY when leaderboard_enabled = true
DROP POLICY IF EXISTS "Public leaderboard visible when enabled" ON public.public_leaderboard_feed;
CREATE POLICY "Public leaderboard visible when enabled"
  ON public.public_leaderboard_feed
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.event_settings
      WHERE id = 1 AND leaderboard_enabled = true
    )
  );

-- Admin activity logs: readable by verified admins only (enables Realtime in Admin Dashboard)
DROP POLICY IF EXISTS "Admins can read activity logs" ON public.admin_activity_logs;
CREATE POLICY "Admins can read activity logs"
  ON public.admin_activity_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users
      WHERE auth_user_id = auth.uid()
    )
  );

-- Admin users: authenticated user can check only their own admin_users record
DROP POLICY IF EXISTS "Admins can check own role" ON public.admin_users;
CREATE POLICY "Admins can check own role"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (auth_user_id = auth.uid());

-- All other tables (players, questions, checkpoints, game_stages, game_progress,
-- stage_completions, attempt_logs, event_settings) have NO direct client policies
-- and are accessed exclusively via authenticated/validated Supabase Edge Functions.

-- Enable Realtime on safe live feeds
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.public_leaderboard_feed;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_activity_logs;
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
