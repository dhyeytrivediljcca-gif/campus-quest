import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { getSupabaseAdmin } from '../_shared/supabaseAdmin.ts';
import { checkRateLimit, requirePlayer } from '../_shared/playerAuth.ts';
import { hashSecretCode } from '../_shared/crypto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405, 'METHOD_NOT_ALLOWED');
  }

  try {
    const body = await req.json().catch(() => null);
    const rawCode = typeof body?.secretCode === 'string' ? body.secretCode : '';
    const stageId = typeof body?.stageId === 'string' ? body.stageId : '';

    if (!rawCode.trim() || !stageId) {
      return errorResponse('Please enter the secret code printed on the paper chit.', 400, 'MISSING_CODE');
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
      'clue',
      settings?.max_attempts_per_minute ?? 15
    );
    if (!allowed) {
      return errorResponse(
        'Too many code attempts. Please wait a few seconds before trying again.',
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
      return jsonResponse({
        valid: true,
        completed: true,
        alreadyCompleted: true,
        completedAt: progress.completed_at,
        elapsedSeconds: progress.elapsed_seconds,
      });
    }

    if (progress.current_stage_id !== stageId) {
      return errorResponse('Stage mismatch detected. Refreshing your game state.', 409, 'STAGE_MISMATCH');
    }

    if (!progress.answer_verified) {
      return errorResponse(
        'You must solve the current stage question before verifying the checkpoint code.',
        403,
        'ANSWER_NOT_VERIFIED'
      );
    }

    const { data: stage } = await supabaseAdmin
      .from('game_stages')
      .select(`
        id,
        stage_number,
        checkpoints (
          id,
          name,
          secret_code_hash,
          is_active
        )
      `)
      .eq('id', stageId)
      .single();

    const checkpoint = stage?.checkpoints as unknown as {
      id: string;
      name: string;
      secret_code_hash: string;
      is_active: boolean;
    } | null;

    if (!checkpoint) {
      return errorResponse('Checkpoint configuration missing for this stage.', 500, 'NO_CHECKPOINT');
    }

    const submittedHash = await hashSecretCode(rawCode);
    const isValid = submittedHash === checkpoint.secret_code_hash;

    await supabaseAdmin.from('attempt_logs').insert({
      player_id: player.id,
      stage_id: stageId,
      attempt_type: 'clue',
      is_correct: isValid,
    });

    if (!isValid) {
      return jsonResponse({
        valid: false,
        message: 'Invalid secret code. Double-check the characters on the paper chit at this location.',
      });
    }

    const { data: advanceResult, error: rpcErr } = await supabaseAdmin.rpc(
      'cq_verify_clue_and_advance',
      {
        p_player_id: player.id,
        p_stage_id: stageId,
      }
    );

    if (rpcErr) {
      throw rpcErr;
    }

    return jsonResponse({
      valid: true,
      ...advanceResult,
      message: advanceResult.completed
        ? 'Final Treasure Unlocked! Congratulations!'
        : `Checkpoint verified! Stage ${advanceResult.next_stage_number} is now unlocked.`,
    });
  } catch (err) {
    console.error('verify-clue error:', err);
    return errorResponse('Failed to verify checkpoint code. Please try again.', 500, 'SERVER_ERROR');
  }
});
