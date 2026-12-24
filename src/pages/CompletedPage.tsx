import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Award, Clock, Crown, Home, Loader2, Sparkles, Trophy } from 'lucide-react';
import { PlayerNavbar } from '@/components/common/PlayerNavbar';
import { StatusBanner } from '@/components/common/StatusBanner';
import { playerApi } from '@/services/api';
import { formatDateTime, formatDuration } from '@/utils/format';
import { getPlayerSessionToken } from '@/utils/session';

export const CompletedPage: React.FC = () => {
  const token = getPlayerSessionToken();

  const { data, isLoading, error } = useQuery({
    queryKey: ['hunt-completion', token],
    queryFn: () => playerApi.getCompletion(),
    enabled: Boolean(token),
    retry: 1,
  });

  return (
    <div className="min-h-screen bg-navy bg-quest-radial text-cream pb-16">
      <PlayerNavbar />

      <main className="mx-auto max-w-3xl px-3 sm:px-4 pt-6 sm:pt-10">
        {isLoading ? (
          <div className="quest-card flex flex-col items-center justify-center py-20">
            <Loader2 className="h-9 w-9 animate-spin text-gold" />
            <p className="mt-3 text-sm text-cream/70">Verifying your treasure completion...</p>
          </div>
        ) : error || !data ? (
          <StatusBanner
            variant="warning"
            title="Completion Record Unavailable"
            message="Complete all stages in the active game to unlock the final treasure screen."
            action={
              <Link to="/game" className="quest-btn-primary py-2 px-4 text-xs">
                Go to Game
              </Link>
            }
          />
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="quest-card relative overflow-hidden border-gold/40 p-5 sm:p-10 text-center"
          >
            <div className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-gold/20 blur-3xl" />

            <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-gold/50 bg-gradient-to-br from-gold/25 to-navy-900 shadow-gold-glow">
              <Crown className="h-10 w-10 text-gold" />
            </div>

            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-emerald/40 bg-emerald/15 px-3.5 py-1 text-xs font-heading font-semibold uppercase tracking-widest text-emerald">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Final Treasure Claimed</span>
            </div>

            <h1 className="mt-4 font-heading text-2xl sm:text-4xl font-bold text-cream">
              Congratulations, <span className="text-gold">{data.player.name}</span>!
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-sm text-cream/75 leading-relaxed">
              You solved every riddle, navigated the LJCCA campus, and verified all physical
              checkpoints to complete CAMPUS QUEST.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-cream/10 bg-navy-900/90 p-5">
                <div className="flex items-center justify-center gap-1.5 text-xs font-heading uppercase tracking-wider text-cream/60">
                  <Clock className="h-4 w-4 text-emerald" />
                  <span>Total Elapsed Time</span>
                </div>
                <div className="mt-2 font-heading text-3xl font-bold text-emerald">
                  {formatDuration(data.elapsedSeconds)}
                </div>
                <div className="mt-1 text-[11px] text-cream/45">
                  Finished {formatDateTime(data.completedAt)}
                </div>
              </div>

              <div className="rounded-2xl border border-gold/25 bg-navy-900/90 p-5">
                <div className="flex items-center justify-center gap-1.5 text-xs font-heading uppercase tracking-wider text-cream/60">
                  <Award className="h-4 w-4 text-gold" />
                  <span>Leaderboard Position</span>
                </div>
                <div className="mt-2 font-heading text-3xl font-bold text-gold">
                  {data.leaderboardEnabled && data.rank ? `#${data.rank}` : 'Recorded'}
                </div>
                <div className="mt-1 text-[11px] text-cream/45">
                  {data.leaderboardEnabled
                    ? 'Server-verified official standing'
                    : 'Public leaderboard currently hidden'}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link to="/leaderboard" className="quest-btn-primary px-6 py-3.5">
                <Trophy className="h-5 w-5" />
                View Live Leaderboard
              </Link>
              <Link to="/" className="quest-btn-secondary px-6 py-3.5">
                <Home className="h-4 w-4" />
                Return Home
              </Link>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
};
