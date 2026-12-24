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

    const { data: settings } = await supabaseAdmin
      .from('event_settings')
      .select('event_name, event_description, registration_open, event_status, leaderboard_enabled')
      .eq('id', 1)
      .single();

    // Allow public config fetch when no player token is provided
    const hasToken = Boolean(req.headers.get('x-player-token')?.trim());
    if (!hasToken) {
      return jsonResponse({
        authenticated: false,
        eventSettings: settings ?? null,
      });
    }

    const auth = await requirePlayer(req, supabaseAdmin);
    if (!auth.player) {
      return jsonResponse(
        {
          authenticated: false,
          error: auth.error,
          code: auth.code,
          eventSettings: settings ?? null,
        },
        auth.status ?? 401
      );
    }

    const player = auth.player;

    const { data: progress, error: progErr } = await supabaseAdmin
      .from('game_progress')
      .select('*')
      .eq('player_id', player.id)
      .single();

    if (progErr || !progress) {
      return errorResponse('Game progress record not found.', 404, 'PROGRESS_NOT_FOUND');
    }

    const { data: activeStages } = await supabaseAdmin
      .from('game_stages')
      .select('id, stage_number, title, description, is_active')
      .eq('is_active', true)
      .order('stage_number', { ascending: true });

    const totalStages = activeStages?.length ?? 0;

    const { data: completions } = await supabaseAdmin
      .from('stage_completions')
      .select(`
        stage_id,
        stage_number,
        answer_verified_at,
        checkpoint_verified_at,
        completed_at,
        game_stages (
          title,
          checkpoints (
            id,
            name,
            floor,
            map_position
          )
        )
      `)
      .eq('player_id', player.id)
      .order('stage_number', { ascending: true });

    let currentStagePayload: Record<string, unknown> | null = null;
    let revealedCheckpoint: Record<string, unknown> | null = null;

    if (progress.status !== 'completed' && progress.current_stage_id) {
      const { data: stageRow } = await supabaseAdmin
        .from('game_stages')
        .select(`
          id,
          stage_number,
          title,
          description,
          question_id,
          checkpoint_id,
          questions (
            id,
            title,
            question_text,
            hint,
            difficulty,
            is_active,
            is_published
          ),
          checkpoints (
            id,
            name,
            description,
            floor,
            map_position,
            navigation_instructions,
            is_active
          )
        `)
        .eq('id', progress.current_stage_id)
        .single();

      if (stageRow) {
        const question = stageRow.questions as unknown as {
          id: string;
          title: string;
          question_text: string;
          hint: string | null;
          difficulty: string;
          is_active: boolean;
          is_published: boolean;
        } | null;

        const checkpoint = stageRow.checkpoints as unknown as {
          id: string;
          name: string;
          description: string;
          floor: 'ground' | 'first';
          map_position: { x: number; y: number; roomId?: string };
          navigation_instructions: string;
          is_active: boolean;
        } | null;

        // SECURITY: Never return accepted_answers or secret_code_hash!
        // SECURITY: Only reveal checkpoint details AFTER answer_verified is true!
        currentStagePayload = {
          id: stageRow.id,
          stageNumber: stageRow.stage_number,
          title: stageRow.title,
          description: stageRow.description,
          question: question
            ? {
                id: question.id,
                title: question.title,
                questionText: question.question_text,
                hint: question.hint,
                difficulty: question.difficulty,
              }
            : null,
        };

        if (progress.answer_verified && checkpoint) {
          revealedCheckpoint = {
            id: checkpoint.id,
            name: checkpoint.name,
            description: checkpoint.description,
            floor: checkpoint.floor,
            mapPosition: checkpoint.map_position,
            navigationInstructions: checkpoint.navigation_instructions,
          };
        }
      }
    }

    // Compute player's current rank if completed
    let rank: number | null = null;
    if (progress.status === 'completed' && progress.elapsed_seconds !== null) {
      const { count } = await supabaseAdmin
        .from('public_leaderboard_feed')
        .select('player_id', { count: 'exact', head: true })
        .eq('status', 'completed')
        .or(
          `elapsed_seconds.lt.${progress.elapsed_seconds},and(elapsed_seconds.eq.${progress.elapsed_seconds},completed_at.lt.${progress.completed_at})`
        );
      rank = (count ?? 0) + 1;
    }

    return jsonResponse({
      authenticated: true,
      eventSettings: settings ?? null,
      player: {
        id: player.id,
        name: player.name,
        status: player.player_status,
      },
      progress: {
        status: progress.status,
        currentStageId: progress.current_stage_id,
        currentStageNumber: progress.current_stage_number,
        answerVerified: progress.answer_verified,
        answerVerifiedAt: progress.answer_verified_at,
        startedAt: progress.started_at,
        completedAt: progress.completed_at,
        elapsedSeconds: progress.elapsed_seconds,
        totalStages,
        completedCount: completions?.length ?? 0,
        rank,
      },
      currentStage: currentStagePayload,
      revealedCheckpoint,
      completedCheckpoints: (completions ?? []).map((c: Record<string, unknown>) => {
        const gs = c.game_stages as { title?: string; checkpoints?: Record<string, unknown> } | null;
        return {
          stageId: c.stage_id,
          stageNumber: c.stage_number,
          stageTitle: gs?.title ?? `Stage ${c.stage_number}`,
          completedAt: c.completed_at,
          checkpoint: gs?.checkpoints ?? null,
        };
      }),
    });
  } catch (err) {
    console.error('get-game-state error:', err);
    return errorResponse('Failed to load game state.', 500, 'SERVER_ERROR');
  }
});
