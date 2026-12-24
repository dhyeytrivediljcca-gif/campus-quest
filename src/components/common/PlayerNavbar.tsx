import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass, Map, Menu, Play, Trophy, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { getPlayerSessionToken } from '@/utils/session';

export const PlayerNavbar: React.FC = () => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const hasSession = Boolean(getPlayerSessionToken());

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const navItems = [
    { to: '/', label: 'Home', icon: Compass },
    ...(hasSession ? [{ to: '/game', label: 'Hunt', icon: Play }] : []),
    { to: '/map', label: 'Campus Map', icon: Map },
    { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-cream/10 bg-navy/90 backdrop-blur-lg">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3">
        <Link
          to="/"
          className="min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          <BrandLogo />
        </Link>

        {/* Desktop & Tablet Navigation */}
        <nav className="hidden sm:flex items-center gap-1.5" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-heading font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                  active
                    ? 'bg-gold/15 text-gold border border-gold/30'
                    : 'text-cream/75 hover:bg-navy-800 hover:text-cream border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Mobile Quick Actions + Hamburger */}
        <div className="flex items-center gap-1.5 sm:hidden">
          <Link
            to={hasSession ? '/game' : '/map'}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-gold/30 bg-gold/15 px-3 py-1.5 text-xs font-heading font-semibold text-gold"
          >
            {hasSession ? <Play className="h-3.5 w-3.5" /> : <Map className="h-3.5 w-3.5" />}
            <span>{hasSession ? 'Hunt' : 'Map'}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-cream/15 bg-navy-800 text-cream hover:border-gold/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            aria-label="Mobile navigation"
            className="overflow-hidden border-t border-cream/10 bg-navy-900/95 sm:hidden"
          >
            <div className="space-y-1.5 px-3 py-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.to === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-heading font-medium transition-colors ${
                      active
                        ? 'bg-gold/15 text-gold border border-gold/30'
                        : 'text-cream/85 hover:bg-navy-800 border border-transparent'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
