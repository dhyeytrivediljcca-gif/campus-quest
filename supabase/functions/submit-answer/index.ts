import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { getSupabaseAdmin } from '../_shared/supabaseAdmin.ts';
import { checkRateLimit, requirePlayer } from '../_shared/playerAuth.ts';
import { normalizeText } from '../_shared/crypto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405, 'METHOD_NOT_ALLOWED');
  }

  try {
    const body = await req.json().catch(() => null);
    const rawAnswer = typeof body?.answer === 'string' ? body.answer : '';
    const stageId = typeof body?.stageId === 'string' ? body.stageId : '';

    if (!rawAnswer.trim() || !stageId) {
      return errorResponse('Please enter an answer before submitting.', 400, 'MISSING_ANSWER');
    }

    const supabaseAdmin = getSupabaseAdmin();

    const { data: settings } = await supabaseAdmin
      .from('event_settings')
      .select('event_status, max_attempts_per_minute')
      .eq('id', 1)
      .single();

    if (settings?.event_status === 'paused') {
      return errorResponse('The event is currently paused by organizers.', 403, 'EVENT_PAUSED');
    }
    if (settings?.event_status === 'ended') {
      return errorResponse('The event has ended.', 403, 'EVENT_ENDED');
    }

    const auth = await requirePlayer(req, supabaseAdmin);
    if (!auth.player) {
      return errorResponse(auth.error ?? 'Unauthorized', auth.status ?? 401, auth.code);
    }
    const player = auth.player;

    const allowed = await checkRateLimit(
      supabaseAdmin,
      player.id,
      'answer',
      settings?.max_attempts_per_minute ?? 15
    );
    if (!allowed) {
      return errorResponse(
        'Too many answer attempts in a short time. Take a breath and try again in a few seconds.',
        429,
        'RATE_LIMITED'
      );
    }

    const { data: progress } = await supabaseAdmin
      .from('game_progress')
      .select('*')
      .eq('player_id', player.id)
      .single();

    if (!progress) {
      return errorResponse('Player progress not found.', 404, 'PROGRESS_NOT_FOUND');
    }

    if (progress.status === 'completed') {
      return errorResponse('You have already completed the treasure hunt!', 400, 'ALREADY_COMPLETED');
    }

    if (progress.current_stage_id !== stageId) {
      return errorResponse(
        'Your game state has changed. Refreshing your current stage.',
        409,
        'STAGE_MISMATCH'
      );
    }

    const { data: stage } = await supabaseAdmin
      .from('game_stages')
      .select(`
        id,
        stage_number,
        is_active,
        questions (
          id,
          accepted_answers,
          is_active
        ),
        checkpoints (
          id,
          name,
          description,
          floor,
          map_position,
          navigation_instructions
        )
      `)
      .eq('id', stageId)
      .single();

    if (!stage || !stage.is_active) {
      return errorResponse('This stage is not currently active.', 400, 'STAGE_INACTIVE');
    }

    const question = stage.questions as unknown as {
      id: string;
      accepted_answers: string[];
      is_active: boolean;
    } | null;

    if (!question) {
      return errorResponse('No question assigned to this stage.', 500, 'NO_QUESTION');
    }

    // If already verified, return checkpoint without logging duplicate wrong/right
    if (progress.answer_verified) {
      return jsonResponse({
        correct: true,
        alreadyVerified: true,
        message: 'Answer already verified! Visit the checkpoint and enter the secret chit code.',
        checkpoint: stage.checkpoints,
      });
    }

    const normalizedSubmitted = normalizeText(rawAnswer);
    const acceptedList = Array.isArray(question.accepted_answers)
      ? question.accepted_answers.map((a) => normalizeText(String(a)))
      : [];

    const isCorrect = acceptedList.includes(normalizedSubmitted);

    await supabaseAdmin.from('attempt_logs').insert({
      player_id: player.id,
      stage_id: stage.id,
      attempt_type: 'answer',
      is_correct: isCorrect,
    });

    if (!isCorrect) {
      return jsonResponse({
        correct: false,
        message: 'Not quite right! Re-read the clue carefully or check the hint if available.',
      });
    }

    const { error: rpcErr } = await supabaseAdmin.rpc('cq_verify_answer_and_reveal', {
      p_player_id: player.id,
      p_stage_id: stage.id,
    });

    if (rpcErr) {
      throw rpcErr;
    }

    const cp = stage.checkpoints as unknown as {
      id: string;
      name: string;
      description: string;
      floor: 'ground' | 'first';
      map_position: { x: number; y: number; roomId?: string };
      navigation_instructions: string;
    } | null;

    return jsonResponse({
      correct: true,
      message: 'Correct! Physical checkpoint location unlocked on your map.',
      checkpoint: cp
        ? {
            id: cp.id,
            name: cp.name,
            description: cp.description,
            floor: cp.floor,
            mapPosition: cp.map_position,
            navigationInstructions: cp.navigation_instructions,
          }
        : null,
    });
  } catch (err) {
    console.error('submit-answer error:', err);
    return errorResponse('Could not verify your answer. Please check your connection and try again.', 500, 'SERVER_ERROR');
  }
});
