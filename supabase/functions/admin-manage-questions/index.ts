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
      const [{ data: questions, error: qErr }, { data: stages }] = await Promise.all([
        supabaseAdmin
          .from('questions')
          .select('*')
          .order('created_at', { ascending: false }),
        supabaseAdmin
          .from('game_stages')
          .select('id, stage_number, title, question_id')
          .order('stage_number', { ascending: true }),
      ]);

      if (qErr) throw qErr;

      const stageByQuestion = new Map<string, { id: string; stage_number: number; title: string }>();
      for (const s of stages ?? []) {
        if (s.question_id) stageByQuestion.set(s.question_id, s);
      }

      const enriched = (questions ?? []).map((q) => ({
        ...q,
        assignedStage: stageByQuestion.get(q.id) ?? null,
      }));

      return jsonResponse({ questions: enriched });
    }

    if (req.method === 'POST') {
      const body = await req.json().catch(() => null);
      const action = body?.action as string;

      if (action === 'create' || action === 'update') {
        const title = typeof body?.title === 'string' ? body.title.trim() : '';
        const questionText = typeof body?.questionText === 'string' ? body.questionText.trim() : '';
        const hint = typeof body?.hint === 'string' ? body.hint.trim() || null : null;
        const difficulty = ['easy', 'medium', 'hard'].includes(body?.difficulty)
          ? body.difficulty
          : 'medium';
        const isActive = body?.isActive !== false;
        const isPublished = body?.isPublished !== false;
        const rawAnswers = Array.isArray(body?.acceptedAnswers) ? body.acceptedAnswers : [];
        const acceptedAnswers = rawAnswers
          .map((a: unknown) => String(a).trim())
          .filter((a: string) => a.length > 0);

        if (!title || !questionText || acceptedAnswers.length === 0) {
          return errorResponse(
            'Title, question text, and at least one accepted answer are required.',
            400
          );
        }

        if (action === 'create') {
          const { data: created, error } = await supabaseAdmin
            .from('questions')
            .insert({
              title,
              question_text: questionText,
              accepted_answers: acceptedAnswers,
              hint,
              difficulty,
              is_active: isActive,
              is_published: isPublished,
            })
            .select()
            .single();

          if (error) throw error;

          // Optional direct stage assignment
          if (body?.stageId) {
            await supabaseAdmin
              .from('game_stages')
              .update({ question_id: created.id })
              .eq('id', body.stageId);
          }

          await logAdminAction(supabaseAdmin, admin, 'QUESTION_CREATED', 'question', created.id, {
            title,
            difficulty,
          });

          return jsonResponse({ success: true, question: created }, 201);
        } else {
          const questionId = body?.questionId as string;
          if (!questionId) return errorResponse('questionId is required.', 400);

          const { data: updated, error } = await supabaseAdmin
            .from('questions')
            .update({
              title,
              question_text: questionText,
              accepted_answers: acceptedAnswers,
              hint,
              difficulty,
              is_active: isActive,
              is_published: isPublished,
            })
            .eq('id', questionId)
            .select()
            .single();

          if (error) throw error;

          if (body?.stageId !== undefined) {
            // Unassign from old stage if reassigned
            await supabaseAdmin
              .from('game_stages')
              .update({ question_id: null })
              .eq('question_id', questionId);
            if (body.stageId) {
              await supabaseAdmin
                .from('game_stages')
                .update({ question_id: questionId })
                .eq('id', body.stageId);
            }
          }

          await logAdminAction(supabaseAdmin, admin, 'QUESTION_EDITED', 'question', questionId, {
            title,
            difficulty,
          });

          return jsonResponse({ success: true, question: updated });
        }
      }

      if (action === 'toggle_active' || action === 'toggle_publish') {
        const questionId = body?.questionId as string;
        if (!questionId) return errorResponse('questionId is required.', 400);

        const field = action === 'toggle_active' ? 'is_active' : 'is_published';
        const value = Boolean(body?.value);

        const { error } = await supabaseAdmin
          .from('questions')
          .update({ [field]: value })
          .eq('id', questionId);
        if (error) throw error;

        await logAdminAction(supabaseAdmin, admin, 'QUESTION_EDITED', 'question', questionId, {
          [field]: value,
        });

        return jsonResponse({ success: true });
      }

      if (action === 'delete') {
        const questionId = body?.questionId as string;
        if (!questionId) return errorResponse('questionId is required.', 400);

        const { data: existing } = await supabaseAdmin
          .from('questions')
          .select('title')
          .eq('id', questionId)
          .maybeSingle();

        const { error } = await supabaseAdmin.from('questions').delete().eq('id', questionId);
        if (error) throw error;

        await logAdminAction(supabaseAdmin, admin, 'QUESTION_DELETED', 'question', questionId, {
          title: existing?.title ?? 'Unknown',
        });

        return jsonResponse({ success: true });
      }

      return errorResponse('Unsupported action.', 400);
    }

    return errorResponse('Method not allowed', 405);
  } catch (err) {
    console.error('admin-manage-questions error:', err);
    return errorResponse('Admin question operation failed.', 500);
  }
});
