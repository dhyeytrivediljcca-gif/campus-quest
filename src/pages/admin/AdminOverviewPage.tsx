import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Award,
  Clock,
  Loader2,
  RefreshCw,
  Timer,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { adminApi } from '@/services/api';
import { formatDateTime, formatDuration } from '@/utils/format';

export const AdminOverviewPage: React.FC = () => {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => adminApi.getAnalytics(),
    refetchInterval: 15000,
  });

  if (isLoading || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 className="h-9 w-9 animate-spin text-gold" />
        <p className="mt-3 text-sm text-cream/70">Loading live event telemetry...</p>
      </div>
    );
  }

  const { summary, stageStats, topFinishers, liveActivity, recentLogs } = data;

  const statCards = [
    {
      label: 'Total Registered',
      value: summary.totalPlayers,
      sub: `${summary.blockedPlayers} blocked`,
      icon: Users,
      accent: 'text-cream',
    },
    {
      label: 'Active Hunters',
      value: summary.activePlayers,
      sub: 'Currently in progress',
      icon: UserCheck,
      accent: 'text-gold',
    },
    {
      label: 'Completed Hunts',
      value: summary.completedPlayers,
      sub: 'Final treasure claimed',
      icon: Trophy,
      accent: 'text-emerald',
    },
    {
      label: 'Fastest Time',
      value: formatDuration(summary.fastestCompletionSeconds),
      sub: `Avg: ${formatDuration(summary.avgCompletionSeconds)}`,
      icon: Timer,
      accent: 'text-gold',
    },
  ];

  const maxOnStage = Math.max(1, ...stageStats.map((s) => s.playersOnStage + s.completionsCount));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-cream sm:text-3xl">
            Event Command Overview
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-cream/65">
            Real-time student participation, stage distribution, and server-verified standings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="quest-btn-secondary py-2 px-4 text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin text-gold' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="quest-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-heading uppercase tracking-wider text-cream/55">
                  {card.label}
                </span>
                <Icon className={`h-5 w-5 ${card.accent}`} />
              </div>
              <div className={`mt-3 font-heading text-3xl font-bold ${card.accent}`}>
                {card.value}
              </div>
              <div className="mt-1 text-xs text-cream/55">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Stage Distribution & Top Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="quest-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-cream">
              Stage-wise Player Funnel & Success Rate
            </h2>
            <Link to="/admin/analytics" className="text-xs text-gold hover:underline">
              Full Analytics →
            </Link>
          </div>

          {stageStats.length === 0 ? (
            <p className="mt-6 text-sm text-cream/60">
              No stages configured yet. Create stages in Stage Management.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {stageStats.map((st) => {
                const activePct = Math.round((st.playersOnStage / maxOnStage) * 100);
                const compPct = Math.round((st.completionsCount / maxOnStage) * 100);
                return (
                  <div key={st.stageId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-heading font-semibold text-cream">
                        Stage {st.stageNumber}: {st.title}
                      </span>
                      <span className="text-cream/65">
                        {st.playersOnStage} active • {st.completionsCount} cleared •{' '}
                        <span className="text-emerald">{st.successRate}% acc</span>
                      </span>
                    </div>
                    <div className="flex h-3 overflow-hidden rounded-full bg-navy-900">
                      <div
                        className="bg-emerald transition-all"
                        style={{ width: `${compPct}%` }}
                        title={`${st.completionsCount} cleared`}
                      />
                      <div
                        className="bg-gold transition-all"
                        style={{ width: `${activePct}%` }}
                        title={`${st.playersOnStage} currently here`}
                      />
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center gap-4 pt-2 text-[11px] text-cream/55">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald" /> Completed Stage
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-gold" /> Currently On Stage
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="quest-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-cream">Top Finishers</h2>
            <Link to="/admin/leaderboard" className="text-xs text-gold hover:underline">
              Manage →
            </Link>
          </div>

          {topFinishers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Award className="h-8 w-8 text-cream/25" />
              <p className="mt-2 text-xs text-cream/60">No completed hunts recorded yet.</p>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {topFinishers.map((f) => (
                <div
                  key={f.playerId}
                  className="flex items-center justify-between rounded-xl border border-cream/10 bg-navy-900/70 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-heading text-sm font-bold text-gold">#{f.rank}</span>
                    <span className="truncate text-sm font-medium text-cream">{f.playerName}</span>
                  </div>
                  <span className="font-heading text-xs font-bold text-emerald">
                    {formatDuration(f.elapsedSeconds)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Player Activity & Recent Admin Actions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="quest-card p-5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald" />
            <h2 className="font-heading text-base font-bold text-cream">Live Player Activity</h2>
          </div>

          {liveActivity.length === 0 ? (
            <p className="mt-6 text-xs text-cream/60">No student activity yet.</p>
          ) : (
            <div className="mt-4 space-y-2 max-h-72 overflow-y-auto pr-1">
              {liveActivity.map((item) => (
                <div
                  key={item.playerId}
                  className="flex items-center justify-between rounded-xl border border-cream/10 bg-navy-900/60 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-medium text-cream">{item.playerName}</div>
                    <div className="text-[11px] text-cream/50">
                      Started {formatDateTime(item.startedAt)}
                    </div>
                  </div>
                  <span
                    className={`rounded-lg px-2.5 py-1 font-heading font-semibold ${
                      item.status === 'completed'
                        ? 'bg-emerald/15 text-emerald'
                        : 'bg-gold/15 text-gold'
                    }`}
                  >
                    {item.status === 'completed' ? 'Completed' : `Stage ${item.currentStageNumber}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="quest-card p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gold" />
              <h2 className="font-heading text-base font-bold text-cream">Recent Admin Actions</h2>
            </div>
            <Link to="/admin/activity-logs" className="text-xs text-gold hover:underline">
              All Logs →
            </Link>
          </div>

          {recentLogs.length === 0 ? (
            <p className="mt-6 text-xs text-cream/60">No admin actions logged yet.</p>
          ) : (
            <div className="mt-4 space-y-2 max-h-72 overflow-y-auto pr-1">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-cream/10 bg-navy-900/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading font-semibold text-gold">{log.action}</span>
                    <span className="text-[11px] text-cream/45">
                      {formatDateTime(log.created_at)}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-cream/65">
                    By {log.admin_email} • {log.entity_type}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
