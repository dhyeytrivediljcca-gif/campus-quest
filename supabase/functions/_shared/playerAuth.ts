import { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { hashSessionToken } from './crypto.ts';

export interface PlayerContext {
  id: string;
  name: string;
  player_status: 'active' | 'completed' | 'blocked';
  is_blocked: boolean;
}

export async function requirePlayer(
  req: Request,
  supabaseAdmin: SupabaseClient
): Promise<{ player?: PlayerContext; error?: string; status?: number; code?: string }> {
  const rawToken = req.headers.get('x-player-token')?.trim();
  if (!rawToken || rawToken.length < 16) {
    return { error: 'No active player session found.', status: 401, code: 'NO_SESSION' };
  }

  const tokenHash = await hashSessionToken(rawToken);
  const { data: player, error } = await supabaseAdmin
    .from('players')
    .select('id, name, player_status, is_blocked')
    .eq('session_token_hash', tokenHash)
    .maybeSingle();

  if (error || !player) {
    return { error: 'Player session not found or expired.', status: 401, code: 'INVALID_SESSION' };
  }

  if (player.is_blocked || player.player_status === 'blocked') {
    return {
      error: 'Your participation has been paused by an event administrator.',
      status: 403,
      code: 'PLAYER_BLOCKED',
    };
  }

  return { player };
}

export async function checkRateLimit(
  supabaseAdmin: SupabaseClient,
  playerId: string,
  attemptType: 'answer' | 'clue',
  maxPerMinute: number
): Promise<boolean> {
  const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();
  const { count, error } = await supabaseAdmin
    .from('attempt_logs')
    .select('id', { count: 'exact', head: true })
    .eq('player_id', playerId)
    .eq('attempt_type', attemptType)
    .gte('created_at', oneMinuteAgo);

  if (error) return true;
  return (count ?? 0) < maxPerMinute;
}
