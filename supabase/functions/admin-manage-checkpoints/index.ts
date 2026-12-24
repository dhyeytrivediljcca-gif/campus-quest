import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { getSupabaseAdmin } from '../_shared/supabaseAdmin.ts';
import { logAdminAction, requireAdmin } from '../_shared/auth.ts';
import { hashSecretCode, maskSecretCode } from '../_shared/crypto.ts';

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
      // Never return secret_code_hash to frontend
      const { data, error } = await supabaseAdmin
        .from('checkpoints')
        .select(
          'id, name, description, floor, map_position, navigation_instructions, secret_code_masked, is_active, created_at, updated_at'
        )
        .order('created_at', { ascending: false });

      if (error) throw error;
      return jsonResponse({ checkpoints: data ?? [] });
    }

    if (req.method === 'POST') {
      const body = await req.json().catch(() => null);
      const action = body?.action as string;

      if (action === 'create' || action === 'update') {
        const name = typeof body?.name === 'string' ? body.name.trim() : '';
        const description = typeof body?.description === 'string' ? body.description.trim() : '';
        const floor = body?.floor === 'first' ? 'first' : 'ground';
        const navigationInstructions =
          typeof body?.navigationInstructions === 'string' ? body.navigationInstructions.trim() : '';
        const isActive = body?.isActive !== false;
        const mapPosition = {
          x: Number(body?.mapPosition?.x ?? 420),
          y: Number(body?.mapPosition?.y ?? 260),
          roomId: typeof body?.mapPosition?.roomId === 'string' ? body.mapPosition.roomId : '',
        };
        const rawSecretCode = typeof body?.secretCode === 'string' ? body.secretCode.trim() : '';

        if (!name) {
          return errorResponse('Checkpoint name is required.', 400);
        }

        if (action === 'create') {
          if (rawSecretCode.length < 3) {
            return errorResponse(
              'A physical secret code (at least 3 characters) is required for a new checkpoint.',
              400
            );
          }

          const secretHash = await hashSecretCode(rawSecretCode);
          const masked = maskSecretCode(rawSecretCode);

          const { data: created, error } = await supabaseAdmin
            .from('checkpoints')
            .insert({
              name,
              description,
              floor,
              map_position: mapPosition,
              navigation_instructions: navigationInstructions,
              secret_code_hash: secretHash,
              secret_code_masked: masked,
              is_active: isActive,
            })
            .select(
              'id, name, description, floor, map_position, navigation_instructions, secret_code_masked, is_active, created_at, updated_at'
            )
            .single();

          if (error) throw error;

          // Never store plaintext secret code in audit logs!
          await logAdminAction(supabaseAdmin, admin, 'CHECKPOINT_CREATED', 'checkpoint', created.id, {
            name,
            floor,
          });

          return jsonResponse({ success: true, checkpoint: created }, 201);
        } else {
          const checkpointId = body?.checkpointId as string;
          if (!checkpointId) return errorResponse('checkpointId is required.', 400);

          const updatePayload: Record<string, unknown> = {
            name,
            description,
            floor,
            map_position: mapPosition,
            navigation_instructions: navigationInstructions,
            is_active: isActive,
          };

          if (rawSecretCode.length > 0) {
            if (rawSecretCode.length < 3) {
              return errorResponse('Secret code must be at least 3 characters.', 400);
            }
            updatePayload.secret_code_hash = await hashSecretCode(rawSecretCode);
            updatePayload.secret_code_masked = maskSecretCode(rawSecretCode);
          }

          const { data: updated, error } = await supabaseAdmin
            .from('checkpoints')
            .update(updatePayload)
            .eq('id', checkpointId)
            .select(
              'id, name, description, floor, map_position, navigation_instructions, secret_code_masked, is_active, created_at, updated_at'
            )
            .single();

          if (error) throw error;

          await logAdminAction(supabaseAdmin, admin, 'CHECKPOINT_EDITED', 'checkpoint', checkpointId, {
            name,
            floor,
            secretRotated: rawSecretCode.length > 0,
          });

          return jsonResponse({ success: true, checkpoint: updated });
        }
      }

      if (action === 'toggle_active') {
        const checkpointId = body?.checkpointId as string;
        if (!checkpointId) return errorResponse('checkpointId is required.', 400);

        const { error } = await supabaseAdmin
          .from('checkpoints')
          .update({ is_active: Boolean(body?.value) })
          .eq('id', checkpointId);
        if (error) throw error;

        await logAdminAction(supabaseAdmin, admin, 'CHECKPOINT_EDITED', 'checkpoint', checkpointId, {
          is_active: Boolean(body?.value),
        });

        return jsonResponse({ success: true });
      }

      if (action === 'delete') {
        const checkpointId = body?.checkpointId as string;
        if (!checkpointId) return errorResponse('checkpointId is required.', 400);

        const { data: existing } = await supabaseAdmin
          .from('checkpoints')
          .select('name')
          .eq('id', checkpointId)
          .maybeSingle();

        const { error } = await supabaseAdmin.from('checkpoints').delete().eq('id', checkpointId);
        if (error) throw error;

        await logAdminAction(supabaseAdmin, admin, 'CHECKPOINT_DELETED', 'checkpoint', checkpointId, {
          name: existing?.name ?? 'Unknown',
        });

        return jsonResponse({ success: true });
      }

      return errorResponse('Unsupported action.', 400);
    }

    return errorResponse('Method not allowed', 405);
  } catch (err) {
    console.error('admin-manage-checkpoints error:', err);
    return errorResponse('Admin checkpoint operation failed.', 500);
  }
});
