import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  BarChart3,
  Clock,
  Loader2,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { adminApi } from '@/services/api';
import { formatDuration, formatTimeShort } from '@/utils/format';

export const AdminAnalyticsPage: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => adminApi.getAnalytics(),
    refetchInterval: 20000,
  });

  if (isLoading || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 className="h-9 w-9 animate-spin text-gold" />
        <p className="mt-3 text-sm text-cream/70">Computing live event analytics...</p>
      </div>
    );
  }

  const { summary, stageStats, completionTrends } = data;
  const maxTrend = Math.max(1, ...completionTrends.map((t) => t.count));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-cream">Event Analytics</h1>
        <p className="mt-1 text-xs sm:text-sm text-cream/65">
          Live metrics computed directly from database attempts, stage completions, and progress
          records.
        </p>
      </div>

      {/* Top Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="quest-card p-5">
          <div className="flex items-center justify-between text-xs text-cream/60">
            <span>Total Registrations</span>
            <Users className="h-4 w-4 text-gold" />
          </div>
          <div className="mt-2 font-heading text-3xl font-bold text-cream">
            {summary.totalPlayers}
          </div>
          <div className="mt-1 text-xs text-cream/55">
            {summary.activePlayers} active • {summary.completedPlayers} completed
          </div>
        </div>

        <div className="quest-card p-5">
          <div className="flex items-center justify-between text-xs text-cream/60">
            <span>Avg Total Time</span>
            <Clock className="h-4 w-4 text-emerald" />
          </div>
          <div className="mt-2 font-heading text-3xl font-bold text-emerald">
            {formatDuration(summary.avgCompletionSeconds)}
          </div>
          <div className="mt-1 text-xs text-cream/55">
            Fastest: {formatDuration(summary.fastestCompletionSeconds)}
          </div>
        </div>

        <div className="quest-card p-5">
          <div className="flex items-center justify-between text-xs text-cream/60">
            <span>Wrong Answer Attempts</span>
            <AlertCircle className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-2 font-heading text-3xl font-bold text-rose-300">
            {summary.totalIncorrectAnswers}
          </div>
          <div className="mt-1 text-xs text-cream/55">Across all riddle submissions</div>
        </div>

        <div className="quest-card p-5">
          <div className="flex items-center justify-between text-xs text-cream/60">
            <span>Wrong Chit Code Attempts</span>
            <AlertCircle className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 font-heading text-3xl font-bold text-amber-300">
            {summary.totalIncorrectClues}
          </div>
          <div className="mt-1 text-xs text-cream/55">Across all physical checkpoints</div>
        </div>
      </div>

      {/* Stage-wise Breakdown Table */}
      <div className="quest-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-cream/10 px-5 py-4">
          <BarChart3 className="h-4 w-4 text-gold" />
          <h2 className="font-heading text-base font-bold text-cream">
            Stage-wise Performance & Attempt Breakdown
          </h2>
        </div>

        {stageStats.length === 0 ? (
          <p className="p-8 text-center text-sm text-cream/60">No stages configured.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-navy-900/70 text-[11px] font-heading uppercase tracking-wider text-cream/55">
                <tr>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Active Now</th>
                  <th className="px-4 py-3">Cleared</th>
                  <th className="px-4 py-3">Wrong Answers</th>
                  <th className="px-4 py-3">Wrong Codes</th>
                  <th className="px-4 py-3">Success Rate</th>
                  <th className="px-4 py-3">Avg Stage Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream/10">
                {stageStats.map((st) => (
                  <tr key={st.stageId} className="hover:bg-navy-700/25">
                    <td className="px-4 py-3 font-medium text-cream">
                      Stage {st.stageNumber}: {st.title}
                    </td>
                    <td className="px-4 py-3 text-gold font-semibold">{st.playersOnStage}</td>
                    <td className="px-4 py-3 text-emerald font-semibold">{st.completionsCount}</td>
                    <td className="px-4 py-3 text-rose-300">{st.wrongAnswers}</td>
                    <td className="px-4 py-3 text-amber-300">{st.wrongClues}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-16 overflow-hidden rounded-full bg-navy-900">
                          <div
                            className="h-full bg-emerald"
                            style={{ width: `${st.successRate}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-cream">{st.successRate}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-heading text-xs text-cream/80">
                      {formatDuration(st.avgStageSeconds)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Completion Trends Bar Chart */}
      <div className="quest-card p-5">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-emerald" />
          <h2 className="font-heading text-base font-bold text-cream">
            Completion Trends (15-Minute Intervals)
          </h2>
        </div>

        {completionTrends.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Trophy className="h-8 w-8 text-cream/25" />
            <p className="mt-2 text-xs text-cream/60">
              Completion trend bars will appear once students finish the treasure hunt.
            </p>
          </div>
        ) : (
          <div className="mt-5 flex items-end gap-3 overflow-x-auto pb-2">
            {completionTrends.map((bucket) => {
              const heightPct = Math.max(12, Math.round((bucket.count / maxTrend) * 100));
              return (
                <div key={bucket.timestamp} className="flex min-w-[64px] flex-col items-center gap-2">
                  <span className="text-xs font-heading font-bold text-emerald">{bucket.count}</span>
                  <div className="flex h-32 w-8 items-end rounded-lg bg-navy-900 p-1">
                    <div
                      className="w-full rounded-md bg-gradient-to-t from-emerald to-gold"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-cream/55">
                    {formatTimeShort(bucket.timestamp)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
