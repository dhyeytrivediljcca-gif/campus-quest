import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { getSupabaseAdmin } from '../_shared/supabaseAdmin.ts';
import { requirePlayer } from '../_shared/playerAuth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return errorResponse('Method not allowed', 405, 'METHOD_NOT_ALLOWED');
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const auth = await requirePlayer(req, supabaseAdmin);
    if (!auth.player) {
      return errorResponse(auth.error ?? 'Unauthorized', auth.status ?? 401, auth.code);
    }

    const { data: progress, error } = await supabaseAdmin
      .from('game_progress')
      .select('status, started_at, completed_at, elapsed_seconds')
      .eq('player_id', auth.player.id)
      .single();

    if (error || !progress) {
      return errorResponse('Progress not found.', 404, 'PROGRESS_NOT_FOUND');
    }

    if (progress.status !== 'completed') {
      return errorResponse(
        'Hunt is not yet completed. Verify all checkpoints first.',
        403,
        'NOT_COMPLETED'
      );
    }

    const { count } = await supabaseAdmin
      .from('public_leaderboard_feed')
      .select('player_id', { count: 'exact', head: true })
      .eq('status', 'completed')
      .or(
        `elapsed_seconds.lt.${progress.elapsed_seconds},and(elapsed_seconds.eq.${progress.elapsed_seconds},completed_at.lt.${progress.completed_at})`
      );

    const { data: settings } = await supabaseAdmin
      .from('event_settings')
      .select('leaderboard_enabled, event_name')
      .eq('id', 1)
      .single();

    return jsonResponse({
      completed: true,
      player: {
        id: auth.player.id,
        name: auth.player.name,
      },
      startedAt: progress.started_at,
      completedAt: progress.completed_at,
      elapsedSeconds: progress.elapsed_seconds,
      rank: settings?.leaderboard_enabled ? (count ?? 0) + 1 : null,
      leaderboardEnabled: Boolean(settings?.leaderboard_enabled),
    });
  } catch (err) {
    console.error('complete-hunt error:', err);
    return errorResponse('Failed to retrieve completion details.', 500, 'SERVER_ERROR');
  }
});
