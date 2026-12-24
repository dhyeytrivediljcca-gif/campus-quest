import React, { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Clock, Crown, EyeOff, Loader2, Medal, RefreshCw, Trophy, Users } from 'lucide-react';
import { PlayerNavbar } from '@/components/common/PlayerNavbar';
import { StatusBanner } from '@/components/common/StatusBanner';
import { playerApi } from '@/services/api';
import { isLocalSandboxActive, isSupabaseConfigured, supabase } from '@/services/supabase';
import { formatDateTime, formatDuration } from '@/utils/format';

export const LeaderboardPage: React.FC = () => {
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['public-leaderboard'],
    queryFn: () => playerApi.getLeaderboard(),
    enabled: isSupabaseConfigured || isLocalSandboxActive,
    refetchInterval: 15000,
  });

  // Real-time live leaderboard sync via safe public_leaderboard_feed table
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const channel = supabase
      .channel('public-leaderboard-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'public_leaderboard_feed' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['public-leaderboard'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const completed = data?.completedEntries ?? [];
  const active = data?.activeEntries ?? [];
  const topThree = completed.slice(0, 3);

  return (
    <div className="min-h-screen bg-navy bg-quest-radial text-cream pb-16">
      <PlayerNavbar />

      <main className="mx-auto max-w-5xl px-3 sm:px-4 pt-5 sm:pt-8 space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-widest text-gold">
              <Trophy className="h-4 w-4 shrink-0" />
              <span>Official Server-Verified Rankings</span>
            </div>
            <h1 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-cream">
              Live Leaderboard
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-cream/65">
              Ranked by fastest server-recorded completion time from start to final treasure.
            </p>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            className="quest-btn-secondary w-full sm:w-auto py-2 px-4 text-xs sm:text-sm"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin text-gold' : ''}`} />
            Refresh
          </button>
        </div>

        {!isSupabaseConfigured && !isLocalSandboxActive && (
          <StatusBanner
            variant="warning"
            title="Supabase Not Connected"
            message="Configure your Supabase environment variables to view the live leaderboard."
          />
        )}

        {error && (
          <StatusBanner
            variant="error"
            title="Unable to Load Leaderboard"
            message="Could not reach the leaderboard service. Please tap Refresh."
          />
        )}

        {isLoading ? (
          <div className="quest-card flex flex-col items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-gold" />
            <p className="mt-3 text-sm text-cream/70">Fetching live standings...</p>
          </div>
        ) : data && !data.enabled ? (
          <div className="quest-card flex flex-col items-center justify-center p-12 text-center">
            <EyeOff className="h-12 w-12 text-gold/70" />
            <h2 className="mt-4 font-heading text-xl font-bold text-cream">
              Leaderboard Currently Hidden
            </h2>
            <p className="mt-2 max-w-md text-sm text-cream/70">
              Event organizers have temporarily hidden public leaderboard standings. Keep hunting —
              your server times are still being recorded!
            </p>
          </div>
        ) : (
          <>
            {/* Top 3 Podium Cards */}
            {topThree.length > 0 && (
              <section className="grid gap-4 sm:grid-cols-3">
                {topThree.map((entry, index) => {
                  const badgeStyles =
                    index === 0
                      ? 'border-gold/60 bg-gradient-to-b from-gold/20 to-navy-800 shadow-gold-glow'
                      : index === 1
                        ? 'border-cream/30 bg-navy-800/95'
                        : 'border-amber-700/50 bg-navy-800/90';

                  const Icon = index === 0 ? Crown : index === 1 ? Medal : Award;
                  const iconColor =
                    index === 0
                      ? 'text-gold'
                      : index === 1
                        ? 'text-slate-200'
                        : 'text-amber-500';

                  return (
                    <div
                      key={entry.playerId}
                      className={`quest-card relative overflow-hidden p-5 ${badgeStyles}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-heading text-xs font-bold uppercase tracking-wider text-cream/65">
                          Rank #{entry.rank}
                        </span>
                        <Icon className={`h-6 w-6 ${iconColor}`} />
                      </div>
                      <h3 className="mt-3 truncate font-heading text-xl font-bold text-cream">
                        {entry.playerName}
                      </h3>
                      <div className="mt-2 flex items-center gap-1.5 font-heading text-lg font-bold text-emerald">
                        <Clock className="h-4 w-4" />
                        <span>{formatDuration(entry.elapsedSeconds)}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-cream/50">
                        Finished {formatDateTime(entry.completedAt)}
                      </p>
                    </div>
                  );
                })}
              </section>
            )}

            {/* Completed Players Table / Mobile Cards */}
            <section className="quest-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-cream/10 px-5 py-4">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-gold" />
                  <h2 className="font-heading text-base font-bold text-cream">
                    Completed Explorers ({completed.length})
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald">
                  <span className="h-2 w-2 rounded-full bg-emerald animate-pulse" />
                  Live
                </span>
              </div>

              {completed.length === 0 ? (
                <div className="p-10 text-center">
                  <Trophy className="mx-auto h-10 w-10 text-cream/25" />
                  <p className="mt-3 font-heading text-base font-semibold text-cream">
                    No one has claimed the final treasure yet!
                  </p>
                  <p className="mt-1 text-xs text-cream/60">
                    The first explorer to verify the final checkpoint will claim Rank #1.
                  </p>
                </div>
              ) : (
                <>
                  {/* Mobile Card Layout (< 640px) */}
                  <div className="divide-y divide-cream/10 sm:hidden">
                    {completed.map((row) => (
                      <div key={row.playerId} className="flex items-center justify-between gap-3 px-4 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold/15 font-heading text-xs font-bold text-gold">
                            #{row.rank}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-cream">
                              {row.playerName}
                            </div>
                            <div className="text-[11px] text-cream/50">
                              {formatDateTime(row.completedAt)}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-heading text-sm font-bold tabular-nums text-emerald">
                            {formatDuration(row.elapsedSeconds)}
                          </div>
                          <span className="text-[10px] font-semibold text-emerald/80">
                            Completed
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop & Tablet Table (>= 640px) */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-navy-900/70 text-[11px] font-heading uppercase tracking-wider text-cream/55">
                        <tr>
                          <th className="px-5 py-3">Rank</th>
                          <th className="px-5 py-3">Explorer</th>
                          <th className="px-5 py-3">Elapsed Time</th>
                          <th className="px-5 py-3">Completed At</th>
                          <th className="px-5 py-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cream/10">
                        {completed.map((row) => (
                          <tr key={row.playerId} className="hover:bg-navy-700/30 transition-colors">
                            <td className="px-5 py-3.5 font-heading font-bold text-gold">
                              #{row.rank}
                            </td>
                            <td className="px-5 py-3.5 font-medium text-cream">{row.playerName}</td>
                            <td className="px-5 py-3.5 font-heading font-semibold tabular-nums text-emerald">
                              {formatDuration(row.elapsedSeconds)}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-cream/60">
                              {formatDateTime(row.completedAt)}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <span className="inline-flex rounded-full bg-emerald/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald">
                                Completed
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>

            {/* Currently Hunting Players */}
            {active.length > 0 && (
              <section className="quest-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-cream/10 px-5 py-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-emerald" />
                    <h2 className="font-heading text-base font-bold text-cream">
                      Currently On The Hunt ({active.length})
                    </h2>
                  </div>
                  <span className="text-xs text-cream/55">
                    {data?.totalStages || 4} Total Stages
                  </span>
                </div>

                <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                  {active.map((hunter) => (
                    <div
                      key={hunter.playerId}
                      className="flex items-center justify-between rounded-xl border border-cream/10 bg-navy-900/70 px-3.5 py-3"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="truncate text-sm font-medium text-cream">
                          {hunter.playerName}
                        </div>
                        <div className="text-[11px] text-cream/50">In Progress</div>
                      </div>
                      <span className="shrink-0 rounded-lg border border-gold/30 bg-gold/10 px-2.5 py-1 text-xs font-heading font-semibold text-gold">
                        Stage {hunter.currentStageNumber}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
};
