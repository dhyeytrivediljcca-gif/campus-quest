-- OPTIONAL SAMPLE EVENT TEMPLATE (For Testing Before Funday)
-- Replace questions, accepted answers, and secret codes from the Admin Dashboard (/admin)
-- before launching the live event!
--
-- Note: Secret code hashes below use the default fallback pepper:
--   'campus-quest-ljcca-2026-default-pepper-change-in-prod'
-- If you set a custom CODE_HASH_PEPPER in Supabase Edge Function secrets,
-- simply update each checkpoint's secret code directly in /admin/checkpoints!

DO $$
DECLARE
  v_q1 uuid;
  v_q2 uuid;
  v_q3 uuid;
  v_q4 uuid;
  v_c1 uuid;
  v_c2 uuid;
  v_c3 uuid;
  v_c4 uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.game_stages) THEN
    RAISE NOTICE 'Stages already exist; skipping sample seed.';
    RETURN;
  END IF;

  INSERT INTO public.questions (title, question_text, accepted_answers, hint, difficulty)
  VALUES (
    'Stage 1 Riddle — Quiet Archives',
    'I hold thousands of pages, silent minds, and knowledge on shelves in the left-hand corner of the Ground Floor. Where should you look?',
    '["library", "the library", "ljcca library"]'::jsonb,
    'Look at the left-hand corner of the Ground Floor map.',
    'easy'
  ) RETURNING id INTO v_q1;

  INSERT INTO public.questions (title, question_text, accepted_answers, hint, difficulty)
  VALUES (
    'Stage 2 Riddle — Distance Learning Hub',
    'Walk across the Large Open Space toward the right-hand side of the Ground Floor. Which national open university office sits there?',
    '["ignou", "ignou office"]'::jsonb,
    'Check the right-hand wing opposite the Library.',
    'easy'
  ) RETURNING id INTO v_q2;

  INSERT INTO public.questions (title, question_text, accepted_answers, hint, difficulty)
  VALUES (
    'Stage 3 Riddle — Beyond the Two Turns',
    'Climb past the Central Staircase, take two consecutive 90-degree turns, pass the Second Staircase, and enter the Inner Corridor. Which computer lab sits first on your left?',
    '["lab 18", "lab18", "18"]'::jsonb,
    'Check the left-hand side of the Inner Corridor on the map.',
    'medium'
  ) RETURNING id INTO v_q3;

  INSERT INTO public.questions (title, question_text, accepted_answers, hint, difficulty)
  VALUES (
    'Stage 4 Riddle — Final Treasure Chamber',
    'Right across from the Inner Corridor labs, past the Staff Room and Classes 15 and 16, stands the final classroom on the right. Name it to reveal the final treasure spot.',
    '["class 17", "class17", "17"]'::jsonb,
    'Look at the farthest classroom on the right-hand side of the Inner Corridor.',
    'medium'
  ) RETURNING id INTO v_q4;

  INSERT INTO public.checkpoints (name, description, floor, map_position, navigation_instructions, secret_code_hash, secret_code_masked)
  VALUES (
    'Library — Left Corner',
    'Ground Floor left-hand corner Library entrance desk.',
    'ground',
    '{"x": 2.4, "y": 14.5, "roomId": "gf-library"}'::jsonb,
    'Walk from the main foyer toward the left-hand corner Library entrance and locate the hidden paper chit.',
    encode(digest('campus-quest-ljcca-2026-default-pepper-change-in-prod:clue:SAMPLE-LIB-101', 'sha256'), 'hex'),
    'SA**********01'
  ) RETURNING id INTO v_c1;

  INSERT INTO public.checkpoints (name, description, floor, map_position, navigation_instructions, secret_code_hash, secret_code_masked)
  VALUES (
    'IGNOU Office — Right Wing',
    'Ground Floor right-hand side outside the IGNOU Office.',
    'ground',
    '{"x": 16.0, "y": 4.4, "roomId": "gf-ignou-office"}'::jsonb,
    'Cross the Large Open Space toward the right-hand side IGNOU Office.',
    encode(digest('campus-quest-ljcca-2026-default-pepper-change-in-prod:clue:SAMPLE-IGN-202', 'sha256'), 'hex'),
    'SA**********02'
  ) RETURNING id INTO v_c2;

  INSERT INTO public.checkpoints (name, description, floor, map_position, navigation_instructions, secret_code_hash, secret_code_masked)
  VALUES (
    'Lab 18 — Inner Corridor Left',
    'Inner Corridor left-hand side near Lab 18.',
    'ground',
    '{"x": 6.4, "y": 10.2, "roomId": "gf-lab-18"}'::jsonb,
    'Head from the Central Staircase through two 90-degree turns to the Second Staircase, then enter the Inner Corridor.',
    encode(digest('campus-quest-ljcca-2026-default-pepper-change-in-prod:clue:SAMPLE-L18-303', 'sha256'), 'hex'),
    'SA**********03'
  ) RETURNING id INTO v_c3;

  INSERT INTO public.checkpoints (name, description, floor, map_position, navigation_instructions, secret_code_hash, secret_code_masked)
  VALUES (
    'Class 17 — Final Treasure',
    'Inner Corridor right-hand side at Class 17.',
    'ground',
    '{"x": 11.9, "y": 14.42, "roomId": "gf-class-17"}'::jsonb,
    'Continue down the Inner Corridor past Staff Room, Class 15, and Class 16 to reach Class 17.',
    encode(digest('campus-quest-ljcca-2026-default-pepper-change-in-prod:clue:SAMPLE-C17-404', 'sha256'), 'hex'),
    'SA**********04'
  ) RETURNING id INTO v_c4;

  INSERT INTO public.game_stages (stage_number, title, description, question_id, checkpoint_id, is_active)
  VALUES
    (1, 'The Silent Archive', 'Solve the first riddle and locate the Library chit.', v_q1, v_c1, true),
    (2, 'Across the Open Space', 'Navigate the main foyer toward the right wing.', v_q2, v_c2, true),
    (3, 'Through the Two Turns', 'Follow the Central Staircase 90-degree route into the Inner Corridor.', v_q3, v_c3, true),
    (4, 'The Final Treasure', 'Reach the end of the Inner Corridor to claim victory.', v_q4, v_c4, true);
END $$;
