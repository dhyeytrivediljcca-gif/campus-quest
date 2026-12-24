import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-ref') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

/**
 * Active only during `npm run dev` when Supabase .env credentials are not configured yet.
 * Never active in production builds (`vite build`).
 */
export const isLocalSandboxActive = !isSupabaseConfigured && import.meta.env.DEV;

const LOCAL_ADMIN_TOKEN_KEY = 'cq_local_dev_admin_token';

export function getLocalAdminToken(): string | null {
  if (!isLocalSandboxActive) return null;
  try {
    return localStorage.getItem(LOCAL_ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setLocalAdminToken(token: string): void {
  if (!isLocalSandboxActive) return;
  try {
    localStorage.setItem(LOCAL_ADMIN_TOKEN_KEY, token);
  } catch {
    // Ignore
  }
}

export function clearLocalAdminToken(): void {
  try {
    localStorage.removeItem(LOCAL_ADMIN_TOKEN_KEY);
  } catch {
    // Ignore
  }
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);
