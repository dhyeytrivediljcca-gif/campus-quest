import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { getSupabaseAdmin } from '../_shared/supabaseAdmin.ts';
import { requireAdmin } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'GET') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const auth = await requireAdmin(req, supabaseAdmin);
    if (!auth.admin) {
      return errorResponse(auth.error ?? 'Unauthorized', auth.status ?? 401);
    }

    const [
      { data: players },
      { data: progress },
      { data: stages },
      { data: completions },
      { data: attempts },
      { data: recentLogs },
    ] = await Promise.all([
      supabaseAdmin.from('players').select('id, name, player_status, is_blocked, created_at'),
      supabaseAdmin
        .from('game_progress')
        .select('player_id, current_stage_id, current_stage_number, status, started_at, completed_at, elapsed_seconds'),
      supabaseAdmin
        .from('game_stages')
        .select('id, stage_number, title, is_active')
        .order('stage_number', { ascending: true }),
      supabaseAdmin
        .from('stage_completions')
        .select('stage_id, stage_number, stage_started_at, completed_at'),
      supabaseAdmin.from('attempt_logs').select('stage_id, attempt_type, is_correct, created_at'),
      supabaseAdmin
        .from('admin_activity_logs')
        .select('id, admin_email, action, entity_type, details, created_at')
        .order('created_at', { ascending: false })
        .limit(10),
    ]);

    const playerList = players ?? [];
    const progressList = progress ?? [];
    const stageList = stages ?? [];
    const completionList = completions ?? [];
    const attemptList = attempts ?? [];

    const totalPlayers = playerList.length;
    const blockedPlayers = playerList.filter((p) => p.is_blocked).length;
    const completedProgress = progressList.filter((p) => p.status === 'completed');
    const activePlayers = progressList.filter((p) => p.status === 'in_progress').length;
    const completedPlayers = completedProgress.length;

    const validElapsed = completedProgress
      .map((p) => p.elapsed_seconds)
      .filter((n): n is number => typeof n === 'number' && n > 0);

    const avgCompletionSeconds =
      validElapsed.length > 0
        ? Math.round(validElapsed.reduce((sum, n) => sum + n, 0) / validElapsed.length)
        : null;

    const fastestCompletionSeconds =
      validElapsed.length > 0 ? Math.min(...validElapsed) : null;

    const playerNameById = new Map(playerList.map((p) => [p.id, p.name]));

    const stageStats = stageList.map((stage) => {
      const playersOnStage = progressList.filter(
        (p) => p.status === 'in_progress' && p.current_stage_id === stage.id
      ).length;

      const stageComps = completionList.filter((c) => c.stage_id === stage.id);
      const stageAttempts = attemptList.filter((a) => a.stage_id === stage.id);
      const answerAttempts = stageAttempts.filter((a) => a.attempt_type === 'answer');
      const clueAttempts = stageAttempts.filter((a) => a.attempt_type === 'clue');

      const correctAnswers = answerAttempts.filter((a) => a.is_correct).length;
      const wrongAnswers = answerAttempts.filter((a) => !a.is_correct).length;
      const correctClues = clueAttempts.filter((a) => a.is_correct).length;
      const wrongClues = clueAttempts.filter((a) => !a.is_correct).length;

      const durations = stageComps
        .map((c) => {
          if (!c.stage_started_at || !c.completed_at) return null;
          const diff =
            (new Date(c.completed_at).getTime() - new Date(c.stage_started_at).getTime()) / 1000;
          return diff > 0 ? Math.round(diff) : null;
        })
        .filter((d): d is number => d !== null);

      const avgStageSeconds =
        durations.length > 0
          ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
          : null;

      const totalAttempts = stageAttempts.length;
      const totalCorrect = correctAnswers + correctClues;
      const successRate =
        totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

      return {
        stageId: stage.id,
        stageNumber: stage.stage_number,
        title: stage.title,
        isActive: stage.is_active,
        playersOnStage,
        completionsCount: stageComps.length,
        correctAnswers,
        wrongAnswers,
        correctClues,
        wrongClues,
        successRate,
        avgStageSeconds,
      };
    });

    const totalIncorrectAnswers = attemptList.filter(
      (a) => a.attempt_type === 'answer' && !a.is_correct
    ).length;
    const totalIncorrectClues = attemptList.filter(
      (a) => a.attempt_type === 'clue' && !a.is_correct
    ).length;

    // Group completions by 15-min bucket for completion trend chart
    const trendBuckets = new Map<string, number>();
    for (const c of completedProgress) {
      if (!c.completed_at) continue;
      const d = new Date(c.completed_at);
      d.setMinutes(Math.floor(d.getMinutes() / 15) * 15, 0, 0);
      const label = d.toISOString();
      trendBuckets.set(label, (trendBuckets.get(label) ?? 0) + 1);
    }
    const completionTrends = Array.from(trendBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([timestamp, count]) => ({ timestamp, count }));

    const topFinishers = completedProgress
      .filter((p) => p.elapsed_seconds !== null)
      .sort((a, b) => (a.elapsed_seconds ?? 0) - (b.elapsed_seconds ?? 0))
      .slice(0, 5)
      .map((p, idx) => ({
        rank: idx + 1,
        playerId: p.player_id,
        playerName: playerNameById.get(p.player_id) ?? 'Unknown',
        elapsedSeconds: p.elapsed_seconds,
        completedAt: p.completed_at,
      }));

    const liveActivity = progressList
      .slice()
      .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())
      .slice(0, 12)
      .map((p) => ({
        playerId: p.player_id,
        playerName: playerNameById.get(p.player_id) ?? 'Unknown',
        currentStageNumber: p.current_stage_number,
        status: p.status,
        startedAt: p.started_at,
        completedAt: p.completed_at,
      }));

    return jsonResponse({
      summary: {
        totalPlayers,
        activePlayers,
        completedPlayers,
        blockedPlayers,
        avgCompletionSeconds,
        fastestCompletionSeconds,
        totalIncorrectAnswers,
        totalIncorrectClues,
      },
      stageStats,
      completionTrends,
      topFinishers,
      liveActivity,
      recentLogs: recentLogs ?? [],
    });
  } catch (err) {
    console.error('admin-get-analytics error:', err);
    return errorResponse('Failed to load analytics.', 500);
  }
});
