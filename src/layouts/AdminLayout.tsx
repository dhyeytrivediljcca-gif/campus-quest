import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Armchair,
  BarChart3,
  ClipboardList,
  Compass,
  ExternalLink,
  HelpCircle,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  Monitor,
  Settings,
  ShieldAlert,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { adminApi } from '@/services/api';
import {
  clearLocalAdminToken,
  getLocalAdminToken,
  isLocalSandboxActive,
  supabase,
} from '@/services/supabase';
import type { AdminUser } from '@/types/game';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/students', label: 'Student Management', icon: Users },
  { to: '/admin/questions', label: 'Question Management', icon: HelpCircle },
  { to: '/admin/checkpoints', label: 'Checkpoint Management', icon: MapPin },
  { to: '/admin/labs', label: 'Indoor Lab Management', icon: Monitor },
  { to: '/admin/classrooms', label: 'Classroom Management', icon: Armchair },
  { to: '/admin/stages', label: 'Stage Management', icon: Layers },
  { to: '/admin/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Event Settings', icon: Settings },
  { to: '/admin/activity-logs', label: 'Activity Logs', icon: ClipboardList },
];

export const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const verifyAdmin = async () => {
      try {
        if (isLocalSandboxActive) {
          if (!getLocalAdminToken()) {
            navigate('/admin/login', { replace: true });
            return;
          }
          const res = await adminApi.getSettings();
          if (!cancelled) {
            setAdminUser(res.admin);
            setAuthError(null);
          }
          return;
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          navigate('/admin/login', { replace: true });
          return;
        }

        // Server-enforced check via Edge Function (checks JWT + admin_users table)
        const res = await adminApi.getSettings();
        if (!cancelled) {
          setAdminUser(res.admin);
          setAuthError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setAuthError(
            err instanceof Error
              ? err.message
              : 'You are not authorized to access the admin dashboard.'
          );
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    };

    verifyAdmin();

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        navigate('/admin/login', { replace: true });
      }
    });

    return () => {
      cancelled = true;
      authListener.subscription.unsubscribe();
    };
  }, [navigate]);

  const handleLogout = async () => {
    clearLocalAdminToken();
    if (!isLocalSandboxActive) {
      await supabase.auth.signOut();
    }
    navigate('/admin/login', { replace: true });
  };

  if (checking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-navy text-cream">
        <Loader2 className="h-9 w-9 animate-spin text-gold" />
        <p className="mt-3 font-heading text-sm text-cream/75">
          Verifying administrator credentials...
        </p>
      </div>
    );
  }

  if (authError || !adminUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy p-4 text-cream">
        <div className="quest-card max-w-md p-7 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-rose-400" />
          <h1 className="mt-4 font-heading text-xl font-bold text-cream">Access Denied</h1>
          <p className="mt-2 text-sm text-cream/70">
            {authError || 'Server-enforced admin authorization failed.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button type="button" onClick={handleLogout} className="quest-btn-primary text-sm">
              Return to Admin Login
            </button>
            <Link to="/" className="quest-btn-secondary text-sm">
              Public Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-1 pb-4 border-b border-cream/10">
          <BrandLogo />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-cream/60 hover:bg-navy-700 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 px-2 text-[11px] font-heading font-semibold uppercase tracking-widest text-gold/80">
          Event Control Panel
        </div>

        <nav className="mt-2 space-y-1" aria-label="Admin navigation">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-heading font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-gold/20 to-gold/5 text-gold border border-gold/30'
                      : 'text-cream/75 hover:bg-navy-700/60 hover:text-cream border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-cream/10 pt-4">
        <Link
          to="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between rounded-xl border border-cream/10 bg-navy-900/70 px-3 py-2 text-xs text-cream/75 hover:border-gold/35 hover:text-gold transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Compass className="h-3.5 w-3.5 text-emerald" />
            Open Player Site
          </span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

        <div className="rounded-xl border border-cream/10 bg-navy-900/80 p-3">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-emerald" />
            <span className="truncate text-xs font-heading font-semibold text-cream">
              {adminUser.displayName}
            </span>
          </div>
          <div className="mt-0.5 truncate text-[11px] text-cream/55">{adminUser.email}</div>
          <div className="mt-2 flex items-center justify-between">
            <span className="rounded-md bg-gold/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-gold">
              {adminUser.role.replace('_', ' ')}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-300 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-navy text-cream">
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-cream/10 bg-navy-800/80 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] overflow-y-auto border-r border-cream/10 bg-navy-800">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-cream/10 bg-navy/90 px-3 py-2.5 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-cream/15 bg-navy-800 text-cream"
            aria-label="Open admin menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-heading text-sm font-bold text-gold">CAMPUS QUEST ADMIN</span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-cream/15 bg-navy-800 text-rose-300"
            aria-label="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-3 sm:p-6 lg:p-8">
          <Outlet context={{ adminUser }} />
        </main>
      </div>
    </div>
  );
};
