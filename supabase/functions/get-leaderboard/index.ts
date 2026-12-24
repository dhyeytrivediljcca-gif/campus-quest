import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { getSupabaseAdmin } from '../_shared/supabaseAdmin.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return errorResponse('Method not allowed', 405, 'METHOD_NOT_ALLOWED');
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();

    const { data: settings } = await supabaseAdmin
      .from('event_settings')
      .select('event_name, leaderboard_enabled, event_status')
      .eq('id', 1)
      .single();

    if (!settings?.leaderboard_enabled) {
      return jsonResponse({
        enabled: false,
        eventName: settings?.event_name ?? 'CAMPUS QUEST',
        completedEntries: [],
        activeEntries: [],
        totalStages: 0,
      });
    }

    const { count: totalStages } = await supabaseAdmin
      .from('game_stages')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true);

    const { data: completedRows, error: compErr } = await supabaseAdmin
      .from('public_leaderboard_feed')
      .select('player_id, player_name, current_stage_number, status, started_at, completed_at, elapsed_seconds')
      .eq('status', 'completed')
      .order('elapsed_seconds', { ascending: true, nullsFirst: false })
      .order('completed_at', { ascending: true, nullsFirst: false })
      .limit(200);

    if (compErr) throw compErr;

    const { data: activeRows, error: actErr } = await supabaseAdmin
      .from('public_leaderboard_feed')
      .select('player_id, player_name, current_stage_number, status, started_at, updated_at')
      .eq('status', 'in_progress')
      .order('current_stage_number', { ascending: false })
      .order('started_at', { ascending: true })
      .limit(100);

    if (actErr) throw actErr;

    // Assign deterministic ranks (tied elapsed_seconds share same rank or dense tie-breaking by completed_at)
    const rankedCompleted = (completedRows ?? []).map((row, idx) => ({
      rank: idx + 1,
      playerId: row.player_id,
      playerName: row.player_name,
      elapsedSeconds: row.elapsed_seconds,
      completedAt: row.completed_at,
      status: row.status,
    }));

    const activeList = (activeRows ?? []).map((row) => ({
      playerId: row.player_id,
      playerName: row.player_name,
      currentStageNumber: row.current_stage_number,
      startedAt: row.started_at,
      status: row.status,
    }));

    return jsonResponse({
      enabled: true,
      eventName: settings.event_name,
      eventStatus: settings.event_status,
      totalStages: totalStages ?? 4,
      completedEntries: rankedCompleted,
      activeEntries: activeList,
    });
  } catch (err) {
    console.error('get-leaderboard error:', err);
    return errorResponse('Failed to load leaderboard.', 500, 'SERVER_ERROR');
  }
});
