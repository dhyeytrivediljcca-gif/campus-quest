import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { getSupabaseAdmin } from '../_shared/supabaseAdmin.ts';
import { logAdminAction, requireAdmin } from '../_shared/auth.ts';
import {
  generateSessionToken,
  hashSessionToken,
  normalizeText,
} from '../_shared/crypto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const auth = await requireAdmin(req, supabaseAdmin);
    if (!auth.admin) {
      return errorResponse(auth.error ?? 'Unauthorized', auth.status ?? 401, 'UNAUTHORIZED');
    }
    const admin = auth.admin;

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const playerId = url.searchParams.get('playerId');

      if (playerId) {
        const [{ data: player }, { data: progress }, { data: completions }, { data: attempts }] =
          await Promise.all([
            supabaseAdmin
              .from('players')
              .select('id, name, player_status, is_blocked, created_at, updated_at')
              .eq('id', playerId)
              .single(),
            supabaseAdmin
              .from('game_progress')
              .select('*')
              .eq('player_id', playerId)
              .single(),
            supabaseAdmin
              .from('stage_completions')
              .select('id, stage_id, stage_number, answer_verified_at, checkpoint_verified_at, completed_at')
              .eq('player_id', playerId)
              .order('stage_number', { ascending: true }),
            supabaseAdmin
              .from('attempt_logs')
              .select('id, stage_id, attempt_type, is_correct, created_at')
              .eq('player_id', playerId)
              .order('created_at', { ascending: false })
              .limit(50),
          ]);

        if (!player) {
          return errorResponse('Student not found.', 404, 'NOT_FOUND');
        }

        return jsonResponse({
          student: player,
          progress,
          completions: completions ?? [],
          attempts: attempts ?? [],
        });
      }

      const { data: players, error: pErr } = await supabaseAdmin
        .from('players')
        .select(`
          id,
          name,
          player_status,
          is_blocked,
          created_at,
          updated_at,
          game_progress (
            current_stage_id,
            current_stage_number,
            answer_verified,
            status,
            started_at,
            completed_at,
            elapsed_seconds
          )
        `)
        .order('created_at', { ascending: false });

      if (pErr) throw pErr;

      return jsonResponse({ students: players ?? [] });
    }

    if (req.method === 'POST') {
      const body = await req.json().catch(() => null);
      const action = body?.action as string;

      if (action === 'create') {
        const name = typeof body?.name === 'string' ? body.name.trim() : '';
        if (name.length < 2 || name.length > 60) {
          return errorResponse('Student name must be 2-60 characters.', 400, 'INVALID_NAME');
        }
        const normalizedName = normalizeText(name);
        const { data: existing } = await supabaseAdmin
          .from('players')
          .select('id')
          .eq('normalized_name', normalizedName)
          .maybeSingle();

        if (existing) {
          return errorResponse('A student with this exact name is already registered.', 409, 'DUPLICATE_NAME');
        }

        const sessionToken = generateSessionToken();
        const tokenHash = await hashSessionToken(sessionToken);

        const { data: created, error: rpcErr } = await supabaseAdmin.rpc('cq_register_player', {
          p_name: name,
          p_normalized_name: normalizedName,
          p_session_token_hash: tokenHash,
        });
        if (rpcErr) throw rpcErr;

        await logAdminAction(supabaseAdmin, admin, 'STUDENT_ADDED', 'player', created.player_id, {
          name,
        });

        return jsonResponse({ success: true, playerId: created.player_id }, 201);
      }

      if (action === 'update') {
        const playerId = body?.playerId as string;
        const name = typeof body?.name === 'string' ? body.name.trim() : '';
        if (!playerId || name.length < 2 || name.length > 60) {
          return errorResponse('Valid playerId and name (2-60 chars) are required.', 400);
        }

        const normalizedName = normalizeText(name);
        const { data: dup } = await supabaseAdmin
          .from('players')
          .select('id')
          .eq('normalized_name', normalizedName)
          .neq('id', playerId)
          .maybeSingle();
        if (dup) {
          return errorResponse('Another student already uses that name.', 409);
        }

        const { error: uErr } = await supabaseAdmin
          .from('players')
          .update({ name, normalized_name: normalizedName })
          .eq('id', playerId);
        if (uErr) throw uErr;

        await logAdminAction(supabaseAdmin, admin, 'STUDENT_EDITED', 'player', playerId, {
          name,
        });

        return jsonResponse({ success: true });
      }

      if (action === 'block' || action === 'unblock') {
        const playerId = body?.playerId as string;
        if (!playerId) return errorResponse('playerId is required.', 400);

        const shouldBlock = action === 'block';
        const { data: prog } = await supabaseAdmin
          .from('game_progress')
          .select('status')
          .eq('player_id', playerId)
          .maybeSingle();

        const nextStatus = shouldBlock
          ? 'blocked'
          : prog?.status === 'completed'
            ? 'completed'
            : 'active';

        const { error: bErr } = await supabaseAdmin
          .from('players')
          .update({ is_blocked: shouldBlock, player_status: nextStatus })
          .eq('id', playerId);
        if (bErr) throw bErr;

        await logAdminAction(
          supabaseAdmin,
          admin,
          shouldBlock ? 'STUDENT_BLOCKED' : 'STUDENT_UNBLOCKED',
          'player',
          playerId
        );

        return jsonResponse({ success: true });
      }

      if (action === 'reset_progress') {
        const playerId = body?.playerId as string;
        if (!playerId) return errorResponse('playerId is required.', 400);

        const { error: rErr } = await supabaseAdmin.rpc('cq_reset_player_progress', {
          p_player_id: playerId,
        });
        if (rErr) throw rErr;

        await logAdminAction(supabaseAdmin, admin, 'STUDENT_PROGRESS_RESET', 'player', playerId);
        return jsonResponse({ success: true });
      }

      if (action === 'delete') {
        const playerId = body?.playerId as string;
        if (!playerId) return errorResponse('playerId is required.', 400);

        const { data: existing } = await supabaseAdmin
          .from('players')
          .select('name')
          .eq('id', playerId)
          .maybeSingle();

        const { error: dErr } = await supabaseAdmin.from('players').delete().eq('id', playerId);
        if (dErr) throw dErr;

        await logAdminAction(supabaseAdmin, admin, 'STUDENT_DELETED', 'player', playerId, {
          name: existing?.name ?? 'Unknown',
        });

        return jsonResponse({ success: true });
      }

      return errorResponse('Unsupported action.', 400);
    }

    return errorResponse('Method not allowed', 405);
  } catch (err) {
    console.error('admin-manage-students error:', err);
    return errorResponse('Admin student operation failed.', 500);
  }
});
