import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { getSupabaseAdmin } from '../_shared/supabaseAdmin.ts';
import { logAdminAction, requireAdmin } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const auth = await requireAdmin(req, supabaseAdmin);
    if (!auth.admin) {
      return errorResponse(auth.error ?? 'Unauthorized', auth.status ?? 401);
    }
    const admin = auth.admin;

    if (req.method === 'GET') {
      const [{ data: stages, error: sErr }, { data: progressRows }, { data: completionRows }] =
        await Promise.all([
          supabaseAdmin
            .from('game_stages')
            .select(`
              id,
              stage_number,
              title,
              description,
              question_id,
              checkpoint_id,
              is_active,
              created_at,
              updated_at,
              questions ( id, title, difficulty, is_active ),
              checkpoints ( id, name, floor, is_active )
            `)
            .order('stage_number', { ascending: true }),
          supabaseAdmin
            .from('game_progress')
            .select('current_stage_id')
            .eq('status', 'in_progress'),
          supabaseAdmin.from('stage_completions').select('stage_id'),
        ]);

      if (sErr) throw sErr;

      const activeCount = new Map<string, number>();
      for (const r of progressRows ?? []) {
        if (r.current_stage_id) {
          activeCount.set(r.current_stage_id, (activeCount.get(r.current_stage_id) ?? 0) + 1);
        }
      }

      const compCount = new Map<string, number>();
      for (const r of completionRows ?? []) {
        compCount.set(r.stage_id, (compCount.get(r.stage_id) ?? 0) + 1);
      }

      const enriched = (stages ?? []).map((s) => ({
        ...s,
        playersCurrentlyHere: activeCount.get(s.id) ?? 0,
        totalCompletions: compCount.get(s.id) ?? 0,
      }));

      return jsonResponse({ stages: enriched });
    }

    if (req.method === 'POST') {
      const body = await req.json().catch(() => null);
      const action = body?.action as string;

      if (action === 'create') {
        const title = typeof body?.title === 'string' ? body.title.trim() : '';
        const description = typeof body?.description === 'string' ? body.description.trim() : '';
        const questionId = body?.questionId || null;
        const checkpointId = body?.checkpointId || null;
        const isActive = body?.isActive !== false;

        if (!title) {
          return errorResponse('Stage title is required.', 400);
        }

        const { data: maxStage } = await supabaseAdmin
          .from('game_stages')
          .select('stage_number')
          .order('stage_number', { ascending: false })
          .limit(1)
          .maybeSingle();

        const nextNumber = Number(body?.stageNumber) || (maxStage?.stage_number ?? 0) + 1;

        const { data: created, error } = await supabaseAdmin
          .from('game_stages')
          .insert({
            stage_number: nextNumber,
            title,
            description,
            question_id: questionId,
            checkpoint_id: checkpointId,
            is_active: isActive,
          })
          .select()
          .single();

        if (error) throw error;

        await logAdminAction(supabaseAdmin, admin, 'STAGE_CREATED', 'game_stage', created.id, {
          stage_number: nextNumber,
          title,
        });

        return jsonResponse({ success: true, stage: created }, 201);
      }

      if (action === 'update') {
        const stageId = body?.stageId as string;
        const title = typeof body?.title === 'string' ? body.title.trim() : '';
        const description = typeof body?.description === 'string' ? body.description.trim() : '';
        const questionId = body?.questionId || null;
        const checkpointId = body?.checkpointId || null;
        const isActive = body?.isActive !== false;

        if (!stageId || !title) {
          return errorResponse('stageId and title are required.', 400);
        }

        const { data: updated, error } = await supabaseAdmin
          .from('game_stages')
          .update({
            title,
            description,
            question_id: questionId,
            checkpoint_id: checkpointId,
            is_active: isActive,
          })
          .eq('id', stageId)
          .select()
          .single();

        if (error) throw error;

        await logAdminAction(supabaseAdmin, admin, 'STAGE_CONFIG_CHANGED', 'game_stage', stageId, {
          title,
          isActive,
        });

        return jsonResponse({ success: true, stage: updated });
      }

      if (action === 'reorder') {
        const stageIds = Array.isArray(body?.stageIds) ? body.stageIds : [];
        if (stageIds.length === 0) {
          return errorResponse('stageIds array is required.', 400);
        }

        const { error } = await supabaseAdmin.rpc('cq_reorder_stages', {
          p_stage_ids: stageIds,
        });
        if (error) throw error;

        await logAdminAction(supabaseAdmin, admin, 'STAGE_REORDERED', 'game_stage', null, {
          orderCount: stageIds.length,
        });

        return jsonResponse({ success: true });
      }

      if (action === 'delete') {
        const stageId = body?.stageId as string;
        const force = Boolean(body?.force);
        if (!stageId) return errorResponse('stageId is required.', 400);

        const [{ count: activeHere }, { count: completionsHere }] = await Promise.all([
          supabaseAdmin
            .from('game_progress')
            .select('id', { count: 'exact', head: true })
            .eq('current_stage_id', stageId),
          supabaseAdmin
            .from('stage_completions')
            .select('id', { count: 'exact', head: true })
            .eq('stage_id', stageId),
        ]);

        if (((activeHere ?? 0) > 0 || (completionsHere ?? 0) > 0) && !force) {
          return errorResponse(
            `This stage has player activity (${activeHere ?? 0} active, ${completionsHere ?? 0} completed). Confirm forced deletion or deactivate it instead.`,
            409,
            'STAGE_IN_USE'
          );
        }

        const { error } = await supabaseAdmin.from('game_stages').delete().eq('id', stageId);
        if (error) throw error;

        await logAdminAction(supabaseAdmin, admin, 'STAGE_DELETED', 'game_stage', stageId, {
          forced: force,
        });

        return jsonResponse({ success: true });
      }

      return errorResponse('Unsupported action.', 400);
    }

    return errorResponse('Method not allowed', 405);
  } catch (err) {
    console.error('admin-manage-stages error:', err);
    return errorResponse('Admin stage operation failed.', 500);
  }
});
