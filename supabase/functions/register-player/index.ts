import { corsHeaders, errorResponse, jsonResponse } from '../_shared/cors.ts';
import { getSupabaseAdmin } from '../_shared/supabaseAdmin.ts';
import {
  generateSessionToken,
  hashSessionToken,
  normalizeText,
} from '../_shared/crypto.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405, 'METHOD_NOT_ALLOWED');
  }

  try {
    const body = await req.json().catch(() => null);
    const rawName = typeof body?.name === 'string' ? body.name.trim() : '';

    if (rawName.length < 2 || rawName.length > 60) {
      return errorResponse(
        'Please enter your full name (between 2 and 60 characters).',
        400,
        'INVALID_NAME'
      );
    }

    if (!/^[a-zA-Z0-9 .'\-_]+$/.test(rawName)) {
      return errorResponse(
        'Name can only contain letters, numbers, spaces, dots, hyphens, and apostrophes.',
        400,
        'INVALID_NAME_CHARS'
      );
    }

    const supabaseAdmin = getSupabaseAdmin();

    const { data: settings, error: settingsErr } = await supabaseAdmin
      .from('event_settings')
      .select('event_name, registration_open, event_status')
      .eq('id', 1)
      .single();

    if (settingsErr || !settings) {
      return errorResponse('Event configuration unavailable.', 500, 'CONFIG_ERROR');
    }

    if (!settings.registration_open) {
      return errorResponse(
        'Student registration is currently closed by the organizers.',
        403,
        'REGISTRATION_CLOSED'
      );
    }

    if (settings.event_status === 'upcoming') {
      return errorResponse(
        'The treasure hunt has not started yet. Please wait for the organizers to open the hunt.',
        403,
        'EVENT_NOT_STARTED'
      );
    }

    if (settings.event_status === 'paused') {
      return errorResponse(
        'The event is temporarily paused. Please wait for an announcement.',
        403,
        'EVENT_PAUSED'
      );
    }

    if (settings.event_status === 'ended') {
      return errorResponse(
        'This treasure hunt event has ended.',
        403,
        'EVENT_ENDED'
      );
    }

    const normalizedName = normalizeText(rawName);

    // Check if an active non-blocked student already registered with the exact same name recently
    // Wait: multiple students might share a first name, so we warn only if they want a unique identifier or allow if they include surname/roll, OR prevent duplicate exact registrations if desired.
    // Let's prevent exact duplicate active name collisions only if requested? Wait: Section 6 says "Multiple players can play simultaneously", Section 11.3 says "Prevent accidental duplicate registrations where appropriate." Let's allow registration unless exact same name is already registered within last 5 seconds (double-submit guard), or require at least 2 chars and return clear player record. Actually preventing exact duplicate normalized_name among non-blocked players encourages students to enter full name / roll number so leaderboard is unambiguous! Let's check: if a student enters "Rahul", another "Rahul" could collide on leaderboard. Even better: return friendly error if exact same full name is already taken ("That name is already registered. Please add your surname or roll number (e.g., 'Rahul Patel 42').")!
    const { data: existingPlayer } = await supabaseAdmin
      .from('players')
      .select('id')
      .eq('normalized_name', normalizedName)
      .maybeSingle();

    if (existingPlayer) {
      return errorResponse(
        'This name is already registered in the hunt. Please add your surname or roll number (e.g., "Aarav Shah 104").',
        409,
        'DUPLICATE_NAME'
      );
    }

    const sessionToken = generateSessionToken();
    const tokenHash = await hashSessionToken(sessionToken);

    const { data: created, error: rpcErr } = await supabaseAdmin.rpc(
      'cq_register_player',
      {
        p_name: rawName,
        p_normalized_name: normalizedName,
        p_session_token_hash: tokenHash,
      }
    );

    if (rpcErr) {
      if (rpcErr.message.includes('NO_ACTIVE_STAGES')) {
        return errorResponse(
          'No active stages are configured yet. Please inform the event organizers.',
          503,
          'NO_ACTIVE_STAGES'
        );
      }
      throw rpcErr;
    }

    return jsonResponse(
      {
        sessionToken,
        player: {
          id: created.player_id,
          name: created.name,
          currentStageNumber: created.current_stage_number,
          startedAt: created.started_at,
        },
      },
      201
    );
  } catch (err) {
    console.error('register-player error:', err);
    return errorResponse('Unable to start your hunt right now. Please try again.', 500, 'SERVER_ERROR');
  }
});
