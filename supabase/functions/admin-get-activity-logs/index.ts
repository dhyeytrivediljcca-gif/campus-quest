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

    const url = new URL(req.url);
    const limit = Math.min(200, Math.max(10, Number(url.searchParams.get('limit')) || 100));
    const entityType = url.searchParams.get('entityType') || '';

    let query = supabaseAdmin
      .from('admin_activity_logs')
      .select('id, admin_user_id, admin_email, action, entity_type, entity_id, details, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (entityType && entityType !== 'all') {
      query = query.eq('entity_type', entityType);
    }

    const { data, error } = await query;
    if (error) throw error;

    return jsonResponse({ logs: data ?? [] });
  } catch (err) {
    console.error('admin-get-activity-logs error:', err);
    return errorResponse('Failed to load activity logs.', 500);
  }
});
