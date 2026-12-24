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
      const { data: settings, error } = await supabaseAdmin
        .from('event_settings')
        .select('*')
        .eq('id', 1)
        .single();

      if (error) throw error;
      return jsonResponse({ settings, admin });
    }

    if (req.method === 'POST') {
      const body = await req.json().catch(() => null);
      const action = body?.action as string;

      if (action === 'update') {
        const eventName =
          typeof body?.eventName === 'string' && body.eventName.trim()
            ? body.eventName.trim()
            : 'CAMPUS QUEST';
        const eventDescription =
          typeof body?.eventDescription === 'string' ? body.eventDescription.trim() : '';
        const registrationOpen = Boolean(body?.registrationOpen);
        const leaderboardEnabled = Boolean(body?.leaderboardEnabled);
        const eventStatus = ['upcoming', 'live', 'paused', 'ended'].includes(body?.eventStatus)
          ? body.eventStatus
          : 'live';
        const maxAttemptsPerMinute = Math.min(
          120,
          Math.max(3, Number(body?.maxAttemptsPerMinute) || 15)
        );

        const { data: previous } = await supabaseAdmin
          .from('event_settings')
          .select('event_status')
          .eq('id', 1)
          .single();

        const { data: updated, error } = await supabaseAdmin
          .from('event_settings')
          .update({
            event_name: eventName,
            event_description: eventDescription,
            registration_open: registrationOpen,
            event_status: eventStatus,
            leaderboard_enabled: leaderboardEnabled,
            max_attempts_per_minute: maxAttemptsPerMinute,
          })
          .eq('id', 1)
          .select()
          .single();

        if (error) throw error;

        let logName = 'EVENT_SETTINGS_UPDATED';
        if (previous?.event_status !== eventStatus) {
          if (eventStatus === 'live') logName = 'EVENT_STARTED';
          else if (eventStatus === 'paused') logName = 'EVENT_PAUSED';
          else if (eventStatus === 'ended') logName = 'EVENT_CLOSED';
        }

        await logAdminAction(supabaseAdmin, admin, logName, 'event_settings', '1', {
          eventStatus,
          registrationOpen,
          leaderboardEnabled,
        });

        return jsonResponse({ success: true, settings: updated });
      }

      if (action === 'reset_event') {
        const confirmText = typeof body?.confirmText === 'string' ? body.confirmText.trim() : '';
        if (confirmText !== 'RESET CAMPUS QUEST') {
          return errorResponse(
            'Confirmation phrase mismatch. Type "RESET CAMPUS QUEST" exactly.',
            400
          );
        }

        const { error } = await supabaseAdmin.rpc('cq_reset_event');
        if (error) throw error;

        await logAdminAction(supabaseAdmin, admin, 'EVENT_RESET', 'event_settings', '1', {
          warning: 'All player sessions, progress, and logs cleared',
        });

        return jsonResponse({ success: true });
      }

      return errorResponse('Unsupported action.', 400);
    }

    return errorResponse('Method not allowed', 405);
  } catch (err) {
    console.error('admin-manage-settings error:', err);
    return errorResponse('Admin settings operation failed.', 500);
  }
});
