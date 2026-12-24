-- ============================================================================
-- CAMPUS QUEST — Complete Dummy Seed Data for Local Testing
-- ============================================================================
-- Populates:
--   • 4 Questions (easy/medium)
--   • 4 Physical Checkpoints (Library, IGNOU Office, Lab 18, Class 17)
--   • 4 Active Stages
--   • 6 Dummy Students (3 Completed, 2 Active, 1 Blocked)
--   • Stage Completions, Attempt Logs (for Analytics), and Admin Activity Logs
--   • Public Leaderboard Feed (auto-synced by database triggers)
--
-- DUMMY ANSWERS & CHIT CODES FOR LOCAL PLAYTESTING:
--   Stage 1: Answer = "library"      | Chit Code = "TEST-LIB-101"
--   Stage 2: Answer = "ignou office" | Chit Code = "TEST-IGN-202"
--   Stage 3: Answer = "lab 18"       | Chit Code = "TEST-L18-303"
--   Stage 4: Answer = "class 17"     | Chit Code = "TEST-C17-404"
--
-- NOTE: Before your live Funday event, run "Reset Event Data" in /admin/settings
--       and replace these dummy questions & codes with real ones!
-- ============================================================================

DO $$
DECLARE
  v_q1 uuid := '11111111-1111-4111-8111-000000000001';
  v_q2 uuid := '11111111-1111-4111-8111-000000000002';
  v_q3 uuid := '11111111-1111-4111-8111-000000000003';
  v_q4 uuid := '11111111-1111-4111-8111-000000000004';

  v_c1 uuid := '22222222-2222-4222-8222-000000000001';
  v_c2 uuid := '22222222-2222-4222-8222-000000000002';
  v_c3 uuid := '22222222-2222-4222-8222-000000000003';
  v_c4 uuid := '22222222-2222-4222-8222-000000000004';

  v_s1 uuid := '33333333-3333-4333-8333-000000000001';
  v_s2 uuid := '33333333-3333-4333-8333-000000000002';
  v_s3 uuid := '33333333-3333-4333-8333-000000000003';
  v_s4 uuid := '33333333-3333-4333-8333-000000000004';

  v_p1 uuid := '44444444-4444-4444-8444-000000000001';
  v_p2 uuid := '44444444-4444-4444-8444-000000000002';
  v_p3 uuid := '44444444-4444-4444-8444-000000000003';
  v_p4 uuid := '44444444-4444-4444-8444-000000000004';
  v_p5 uuid := '44444444-4444-4444-8444-000000000005';
  v_p6 uuid := '44444444-4444-4444-8444-000000000006';

  v_now timestamptz := now();
BEGIN
  IF EXISTS (SELECT 1 FROM public.game_stages) THEN
    RAISE NOTICE 'Seed data already present; skipping.';
    RETURN;
  END IF;

  -- 1. Event Settings
  INSERT INTO public.event_settings (
    id, event_name, event_description, registration_open, event_status, leaderboard_enabled, max_attempts_per_minute
  ) VALUES (
    1,
    'CAMPUS QUEST',
    'THE HUNT BEGINS HERE — L J College of Computer Applications (LJCCA), Ahmedabad',
    true,
    'live',
    true,
    15
  )
  ON CONFLICT (id) DO UPDATE SET
    registration_open = true,
    event_status = 'live',
    leaderboard_enabled = true;

  -- 2. Dummy Questions
  INSERT INTO public.questions (id, title, question_text, accepted_answers, hint, difficulty, is_active, is_published)
  VALUES
    (
      v_q1,
      'The Silent Archive',
      'I hold thousands of pages, silent minds, and knowledge on shelves in the left-hand corner of the Ground Floor. Where should you look?',
      '["library", "the library", "ljcca library"]'::jsonb,
      'Look at the left-hand corner of the Ground Floor map.',
      'easy', true, true
    ),
    (
      v_q2,
      'Across the Open Space',
      'Walk across the Large Open Space toward the right-hand side of the Ground Floor. Which national open university office sits there?',
      '["ignou", "ignou office"]'::jsonb,
      'Check the right-hand wing opposite the Library.',
      'easy', true, true
    ),
    (
      v_q3,
      'Beyond the Two 90° Turns',
      'Climb the Central Staircase, take two consecutive 90-degree turns on the mid-landing, climb the Second Staircase into the elevated Inner Corridor. Which computer lab sits first on your left?',
      '["lab 18", "lab18", "18"]'::jsonb,
      'Look at the left-hand side of the elevated Inner Corridor on the map.',
      'medium', true, true
    ),
    (
      v_q4,
      'The Final Treasure Room',
      'Across from the labs in the Inner Corridor, past the Staff Room and Classes 15 and 16, stands the last classroom on the right. Name it to reveal the final treasure!',
      '["class 17", "class17", "17"]'::jsonb,
      'Check the farthest classroom on the right-hand side of the Inner Corridor.',
      'medium', true, true
    );

  -- 3. Dummy Physical Checkpoints (hashed with default local pepper)
  INSERT INTO public.checkpoints (
    id, name, description, floor, map_position, navigation_instructions, secret_code_hash, secret_code_masked, is_active
  ) VALUES
    (
      v_c1,
      'Library — Left Corner',
      'Ground Floor left-hand corner Library entrance desk.',
      'ground',
      '{"x": 2.4, "y": 14.5, "roomId": "gf-library"}'::jsonb,
      'Walk from the main foyer toward the left-hand corner Library entrance and locate the paper chit near the notice board.',
      encode(digest('campus-quest-ljcca-2026-default-pepper-change-in-prod:clue:TEST-LIB-101', 'sha256'), 'hex'),
      'TE********01',
      true
    ),
    (
      v_c2,
      'IGNOU Office — Right Wing',
      'Ground Floor right-hand side outside the IGNOU Office.',
      'ground',
      '{"x": 16.0, "y": 4.4, "roomId": "gf-ignou-office"}'::jsonb,
      'Cross the Large Open Space toward the right-hand side IGNOU Office window.',
      encode(digest('campus-quest-ljcca-2026-default-pepper-change-in-prod:clue:TEST-IGN-202', 'sha256'), 'hex'),
      'TE********02',
      true
    ),
    (
      v_c3,
      'Lab 18 — Elevated Inner Corridor',
      'Inner Corridor left-hand side outside Computer Lab 18.',
      'ground',
      '{"x": 6.4, "y": 10.2, "roomId": "gf-lab-18"}'::jsonb,
      'Take the Central Staircase up, make two 90-degree turns on the landing, climb the Second Staircase, and enter Lab 18 wing.',
      encode(digest('campus-quest-ljcca-2026-default-pepper-change-in-prod:clue:TEST-L18-303', 'sha256'), 'hex'),
      'TE********03',
      true
    ),
    (
      v_c4,
      'Class 17 — Final Treasure',
      'Inner Corridor right-hand side at Classroom 17.',
      'ground',
      '{"x": 11.9, "y": 14.42, "roomId": "gf-class-17"}'::jsonb,
      'Walk past Staff Room, Class 15, and Class 16 down the Inner Corridor to reach Class 17.',
      encode(digest('campus-quest-ljcca-2026-default-pepper-change-in-prod:clue:TEST-C17-404', 'sha256'), 'hex'),
      'TE********04',
      true
    );

  -- 4. Dummy Stages
  INSERT INTO public.game_stages (id, stage_number, title, description, question_id, checkpoint_id, is_active)
  VALUES
    (v_s1, 1, 'The Silent Archive', 'Solve the first riddle and find the Library chit.', v_q1, v_c1, true),
    (v_s2, 2, 'Across the Open Space', 'Cross the central hall toward the right wing.', v_q2, v_c2, true),
    (v_s3, 3, 'Through the Two Turns', 'Climb the dog-leg staircase into the elevated Inner Corridor.', v_q3, v_c3, true),
    (v_s4, 4, 'The Final Treasure', 'Unlock the last classroom in the Inner Corridor.', v_q4, v_c4, true);

  -- 5. Dummy Players (with unique dummy session hashes)
  INSERT INTO public.players (id, name, normalized_name, session_token_hash, player_status, is_blocked, created_at)
  VALUES
    (v_p1, 'Aarav Shah (BCA-104)', 'aarav shah (bca-104)', encode(digest('dummy-seed-p1', 'sha256'), 'hex'), 'completed', false, v_now - interval '45 minutes'),
    (v_p2, 'Diya Patel (BCA-219)', 'diya patel (bca-219)', encode(digest('dummy-seed-p2', 'sha256'), 'hex'), 'completed', false, v_now - interval '42 minutes'),
    (v_p3, 'Kabir Mehta (MCA-012)', 'kabir mehta (mca-012)', encode(digest('dummy-seed-p3', 'sha256'), 'hex'), 'completed', false, v_now - interval '38 minutes'),
    (v_p4, 'Riya Joshi (BCA-088)', 'riya joshi (bca-088)', encode(digest('dummy-seed-p4', 'sha256'), 'hex'), 'active', false, v_now - interval '19 minutes'),
    (v_p5, 'Vivaan Desai (BCA-145)', 'vivaan desai (bca-145)', encode(digest('dummy-seed-p5', 'sha256'), 'hex'), 'active', false, v_now - interval '12 minutes'),
    (v_p6, 'Neha Trivedi (BCA-031)', 'neha trivedi (bca-031)', encode(digest('dummy-seed-p6', 'sha256'), 'hex'), 'blocked', true, v_now - interval '25 minutes');

  -- 6. Dummy Game Progress (auto-populates public_leaderboard_feed via trigger)
  INSERT INTO public.game_progress (
    player_id, current_stage_id, current_stage_number, answer_verified, answer_verified_at, status, started_at, completed_at, elapsed_seconds
  ) VALUES
    (v_p1, v_s4, 4, true, v_now - interval '34 minutes', 'completed', v_now - interval '45 minutes', v_now - interval '33 minutes 18 seconds', 702),
    (v_p2, v_s4, 4, true, v_now - interval '28 minutes', 'completed', v_now - interval '42 minutes', v_now - interval '27 minutes 42 seconds', 858),
    (v_p3, v_s4, 4, true, v_now - interval '21 minutes', 'completed', v_now - interval '38 minutes', v_now - interval '19 minutes 55 seconds', 1085),
    (v_p4, v_s3, 3, true, v_now - interval '3 minutes', 'in_progress', v_now - interval '19 minutes', null, null),
    (v_p5, v_s2, 2, false, null, 'in_progress', v_now - interval '12 minutes', null, null),
    (v_p6, v_s1, 1, false, null, 'in_progress', v_now - interval '25 minutes', null, null);

  -- 7. Dummy Stage Completions
  INSERT INTO public.stage_completions (player_id, stage_id, stage_number, stage_started_at, answer_verified_at, checkpoint_verified_at, completed_at)
  VALUES
    -- Aarav (all 4)
    (v_p1, v_s1, 1, v_now - interval '45 minutes', v_now - interval '44 minutes', v_now - interval '42 minutes', v_now - interval '42 minutes'),
    (v_p1, v_s2, 2, v_now - interval '42 minutes', v_now - interval '41 minutes', v_now - interval '39 minutes', v_now - interval '39 minutes'),
    (v_p1, v_s3, 3, v_now - interval '39 minutes', v_now - interval '37 minutes', v_now - interval '35 minutes', v_now - interval '35 minutes'),
    (v_p1, v_s4, 4, v_now - interval '35 minutes', v_now - interval '34 minutes', v_now - interval '33 minutes 18 seconds', v_now - interval '33 minutes 18 seconds'),
    -- Diya (all 4)
    (v_p2, v_s1, 1, v_now - interval '42 minutes', v_now - interval '40 minutes', v_now - interval '38 minutes', v_now - interval '38 minutes'),
    (v_p2, v_s2, 2, v_now - interval '38 minutes', v_now - interval '36 minutes', v_now - interval '34 minutes', v_now - interval '34 minutes'),
    (v_p2, v_s3, 3, v_now - interval '34 minutes', v_now - interval '31 minutes', v_now - interval '30 minutes', v_now - interval '30 minutes'),
    (v_p2, v_s4, 4, v_now - interval '30 minutes', v_now - interval '28 minutes', v_now - interval '27 minutes 42 seconds', v_now - interval '27 minutes 42 seconds'),
    -- Kabir (all 4)
    (v_p3, v_s1, 1, v_now - interval '38 minutes', v_now - interval '36 minutes', v_now - interval '33 minutes', v_now - interval '33 minutes'),
    (v_p3, v_s2, 2, v_now - interval '33 minutes', v_now - interval '30 minutes', v_now - interval '28 minutes', v_now - interval '28 minutes'),
    (v_p3, v_s3, 3, v_now - interval '28 minutes', v_now - interval '25 minutes', v_now - interval '23 minutes', v_now - interval '23 minutes'),
    (v_p3, v_s4, 4, v_now - interval '23 minutes', v_now - interval '21 minutes', v_now - interval '19 minutes 55 seconds', v_now - interval '19 minutes 55 seconds'),
    -- Riya (Stages 1 & 2)
    (v_p4, v_s1, 1, v_now - interval '19 minutes', v_now - interval '16 minutes', v_now - interval '13 minutes', v_now - interval '13 minutes'),
    (v_p4, v_s2, 2, v_now - interval '13 minutes', v_now - interval '10 minutes', v_now - interval '7 minutes', v_now - interval '7 minutes'),
    -- Vivaan (Stage 1)
    (v_p5, v_s1, 1, v_now - interval '12 minutes', v_now - interval '9 minutes', v_now - interval '6 minutes', v_now - interval '6 minutes');

  -- 8. Dummy Attempt Logs (populates Analytics success/failure metrics)
  INSERT INTO public.attempt_logs (player_id, stage_id, attempt_type, is_correct, created_at)
  VALUES
    (v_p1, v_s1, 'answer', true, v_now - interval '44 minutes'),
    (v_p1, v_s1, 'clue', true, v_now - interval '42 minutes'),
    (v_p1, v_s2, 'answer', true, v_now - interval '41 minutes'),
    (v_p1, v_s2, 'clue', true, v_now - interval '39 minutes'),
    (v_p1, v_s3, 'answer', false, v_now - interval '38 minutes'),
    (v_p1, v_s3, 'answer', true, v_now - interval '37 minutes'),
    (v_p1, v_s3, 'clue', true, v_now - interval '35 minutes'),
    (v_p1, v_s4, 'answer', true, v_now - interval '34 minutes'),
    (v_p1, v_s4, 'clue', true, v_now - interval '33 minutes 18 seconds'),
    (v_p2, v_s1, 'answer', true, v_now - interval '40 minutes'),
    (v_p2, v_s1, 'clue', false, v_now - interval '39 minutes'),
    (v_p2, v_s1, 'clue', true, v_now - interval '38 minutes'),
    (v_p3, v_s2, 'answer', false, v_now - interval '31 minutes'),
    (v_p3, v_s2, 'answer', true, v_now - interval '30 minutes'),
    (v_p4, v_s3, 'answer', false, v_now - interval '5 minutes'),
    (v_p4, v_s3, 'answer', true, v_now - interval '3 minutes'),
    (v_p5, v_s2, 'answer', false, v_now - interval '2 minutes');

  -- 9. Dummy Admin Activity Logs
  INSERT INTO public.admin_activity_logs (admin_email, action, entity_type, entity_id, details, created_at)
  VALUES
    ('seed@ljcca.edu.in', 'STAGE_CONFIG_CHANGED', 'game_stage', v_s1::text, '{"stage": 1, "note": "Initial local seed"}'::jsonb, v_now - interval '50 minutes'),
    ('seed@ljcca.edu.in', 'EVENT_STARTED', 'event_settings', '1', '{"eventStatus": "live"}'::jsonb, v_now - interval '48 minutes'),
    ('seed@ljcca.edu.in', 'STUDENT_BLOCKED', 'player', v_p6::text, '{"reason": "Demo blocked account"}'::jsonb, v_now - interval '20 minutes');
END $$;
