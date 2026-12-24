import { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

export interface AdminContext {
  adminUserId: string;
  authUserId: string;
  email: string;
  displayName: string;
  role: 'super_admin' | 'admin' | 'moderator';
}

export async function requireAdmin(
  req: Request,
  supabaseAdmin: SupabaseClient
): Promise<{ admin?: AdminContext; error?: string; status?: number }> {
  const authHeader = req.headers.get('Authorization') || req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { error: 'Missing admin authorization token.', status: 401 };
  }

  const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!jwt) {
    return { error: 'Invalid authorization header.', status: 401 };
  }

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(jwt);
  if (userError || !userData?.user) {
    return { error: 'Invalid or expired admin session.', status: 401 };
  }

  const { data: adminRow, error: adminError } = await supabaseAdmin
    .from('admin_users')
    .select('id, auth_user_id, email, display_name, role')
    .eq('auth_user_id', userData.user.id)
    .maybeSingle();

  if (adminError || !adminRow) {
    return { error: 'Forbidden: account is not an authorized event administrator.', status: 403 };
  }

  return {
    admin: {
      adminUserId: adminRow.id,
      authUserId: adminRow.auth_user_id,
      email: adminRow.email,
      displayName: adminRow.display_name,
      role: adminRow.role,
    },
  };
}

export async function logAdminAction(
  supabaseAdmin: SupabaseClient,
  admin: AdminContext,
  action: string,
  entityType: string,
  entityId: string | null,
  details: Record<string, unknown> = {}
) {
  await supabaseAdmin.from('admin_activity_logs').insert({
    admin_user_id: admin.adminUserId,
    admin_email: admin.email,
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
  });
}
