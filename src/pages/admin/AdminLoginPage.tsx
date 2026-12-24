import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { StatusBanner } from '@/components/common/StatusBanner';
import { adminApi } from '@/services/api';
import {
  clearLocalAdminToken,
  getLocalAdminToken,
  isLocalSandboxActive,
  isSupabaseConfigured,
  setLocalAdminToken,
  supabase,
} from '@/services/supabase';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkExisting = async () => {
      if (isLocalSandboxActive) {
        if (getLocalAdminToken()) {
          try {
            await adminApi.getSettings();
            navigate('/admin', { replace: true });
          } catch {
            clearLocalAdminToken();
          }
        }
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        try {
          await adminApi.getSettings();
          navigate('/admin', { replace: true });
        } catch {
          // Not an admin, stay on login
        }
      }
    };
    if (isSupabaseConfigured || isLocalSandboxActive) checkExisting();
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLocalSandboxActive) {
        const res = await adminApi.localDevLogin(email.trim(), password);
        setLocalAdminToken(res.accessToken);
        navigate('/admin', { replace: true });
        return;
      }

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError || !data.session) {
        setError(signInError?.message || 'Invalid email or password.');
        setLoading(false);
        return;
      }

      // Server-side authorization verification
      await adminApi.getSettings();
      navigate('/admin', { replace: true });
    } catch (err) {
      if (!isLocalSandboxActive) {
        await supabase.auth.signOut();
      }
      setError(
        err instanceof Error
          ? err.message
          : 'This account is not provisioned as a CAMPUS QUEST administrator.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-navy bg-quest-radial px-4 py-12 text-cream">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo />
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-cream/65 hover:text-gold">
            <ArrowLeft className="h-3.5 w-3.5" />
            Player Site
          </Link>
        </div>

        {!isSupabaseConfigured && !isLocalSandboxActive && (
          <StatusBanner
            variant="warning"
            title="Supabase Not Configured"
            message="Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env before signing in."
          />
        )}

        {isLocalSandboxActive && (
          <StatusBanner
            variant="info"
            title="Local Dev Mode Credentials"
            message="Email: admin@ljcca.edu.in  •  Password: admin123"
          />
        )}

        <div className="quest-card border-gold/25 p-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[11px] font-heading font-semibold uppercase tracking-widest text-gold">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Authorized Organizers Only</span>
          </div>

          <h1 className="mt-4 font-heading text-2xl font-bold text-cream">Admin Portal Login</h1>
          <p className="mt-1 text-xs text-cream/65 leading-relaxed">
            Sign in with your provisioned LJCCA organizer account. Public admin sign-ups are
            disabled.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="mb-1.5 block text-xs font-medium text-cream/75">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@ljcca.edu.in"
                  className="quest-input pl-10"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-medium text-cream/75"
              >
                Password
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/70" />
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="quest-input pl-10"
                  disabled={loading}
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="quest-btn-primary w-full py-3">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying Access...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Sign In to Dashboard
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
