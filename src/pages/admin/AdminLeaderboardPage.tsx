import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Loader2, RotateCcw, Search, Trophy } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBanner } from '@/components/common/StatusBanner';
import { adminApi } from '@/services/api';
import type { AdminStudentRecord } from '@/types/game';
import { formatDateTime, formatDuration } from '@/utils/format';

export const AdminLeaderboardPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'completed' | 'active'>('all');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [resetTarget, setResetTarget] = useState<AdminStudentRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: studentsData, isLoading } = useQuery({
    queryKey: ['admin-students'],
    queryFn: () => adminApi.listStudents(),
    refetchInterval: 15000,
  });

  const { data: settingsData } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => adminApi.getSettings(),
  });

  const students = studentsData?.students ?? [];
  const settings = settingsData?.settings;

  const rankedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = students
      .map((s) => ({
        student: s,
        prog: s.game_progress?.[0],
      }))
      .filter(({ student, prog }) => {
        if (filter === 'completed' && prog?.status !== 'completed') return false;
        if (filter === 'active' && prog?.status !== 'in_progress') return false;
        if (q && !student.name.toLowerCase().includes(q)) return false;
        return true;
      });

    // Sort completed first by elapsed_seconds ascending, then active by stage descending
    list.sort((a, b) => {
      const aDone = a.prog?.status === 'completed';
      const bDone = b.prog?.status === 'completed';
      if (aDone && bDone) {
        return (a.prog?.elapsed_seconds ?? 999999) - (b.prog?.elapsed_seconds ?? 999999);
      }
      if (aDone) return -1;
      if (bDone) return 1;
      return (b.prog?.current_stage_number ?? 1) - (a.prog?.current_stage_number ?? 1);
    });

    return list;
  }, [students, search, filter]);

  const handleToggleLeaderboard = async () => {
    if (!settings) return;
    setBusy(true);
    try {
      await adminApi.mutateSettings({
        action: 'update',
        eventName: settings.event_name,
        eventDescription: settings.event_description,
        registrationOpen: settings.registration_open,
        eventStatus: settings.event_status,
        leaderboardEnabled: !settings.leaderboard_enabled,
        maxAttemptsPerMinute: settings.max_attempts_per_minute ?? 15,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      setFeedback({
        type: 'success',
        text: `Public leaderboard ${!settings.leaderboard_enabled ? 'enabled' : 'hidden'}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to toggle leaderboard.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleResetProgress = async () => {
    if (!resetTarget) return;
    setBusy(true);
    try {
      await adminApi.mutateStudent({ action: 'reset_progress', playerId: resetTarget.id });
      setFeedback({ type: 'success', text: `Reset progress for ${resetTarget.name}.` });
      setResetTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-students'] });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Reset failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  let completedRankCounter = 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-cream">Leaderboard Management</h1>
          <p className="mt-1 text-xs sm:text-sm text-cream/65">
            Inspect server-recorded completion timestamps, manage public visibility, or audit/reset
            sessions.
          </p>
        </div>

        {settings && (
          <button
            type="button"
            disabled={busy}
            onClick={handleToggleLeaderboard}
            className={settings.leaderboard_enabled ? 'quest-btn-emerald py-2.5 px-4 text-xs' : 'quest-btn-secondary py-2.5 px-4 text-xs'}
          >
            {settings.leaderboard_enabled ? (
              <>
                <Eye className="h-4 w-4" /> Public Leaderboard: Visible
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4" /> Public Leaderboard: Hidden
              </>
            )}
          </button>
        )}
      </div>

      {feedback && (
        <StatusBanner
          variant={feedback.type}
          message={feedback.text}
          action={
            <button type="button" onClick={() => setFeedback(null)} className="text-xs underline">
              Dismiss
            </button>
          }
        />
      )}

      <div className="quest-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player name..."
            className="quest-input py-2.5 pl-10 text-sm"
          />
        </div>
        <div className="flex gap-1.5">
          {(['all', 'completed', 'active'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-xl px-3 py-2 text-xs font-heading font-semibold capitalize ${
                filter === f ? 'bg-gold text-navy' : 'bg-navy-900 text-cream/70 hover:bg-navy-700'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="quest-card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-gold" />
          </div>
        ) : rankedRows.length === 0 ? (
          <div className="p-12 text-center">
            <Trophy className="mx-auto h-10 w-10 text-cream/25" />
            <p className="mt-3 text-sm text-cream/60">No leaderboard entries match your filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-navy-900/70 text-[11px] font-heading uppercase tracking-wider text-cream/55">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Started</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Elapsed</th>
                  <th className="px-4 py-3 text-right">Reset</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream/10">
                {rankedRows.map(({ student, prog }) => {
                  const isDone = prog?.status === 'completed';
                  if (isDone) completedRankCounter += 1;

                  return (
                    <tr key={student.id} className="hover:bg-navy-700/25">
                      <td className="px-4 py-3 font-heading font-bold text-gold">
                        {isDone ? `#${completedRankCounter}` : '—'}
                      </td>
                      <td className="px-4 py-3 font-medium text-cream">{student.name}</td>
                      <td className="px-4 py-3 text-xs">
                        {isDone ? (
                          <span className="rounded-full bg-emerald/15 px-2.5 py-0.5 font-semibold text-emerald">
                            Completed
                          </span>
                        ) : (
                          <span className="rounded-full bg-gold/15 px-2.5 py-0.5 font-semibold text-gold">
                            Stage {prog?.current_stage_number ?? 1}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-cream/60">
                        {formatDateTime(prog?.started_at)}
                      </td>
                      <td className="px-4 py-3 text-xs text-cream/60">
                        {formatDateTime(prog?.completed_at)}
                      </td>
                      <td className="px-4 py-3 font-heading text-xs font-bold text-emerald">
                        {formatDuration(prog?.elapsed_seconds)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setResetTarget(student)}
                          title="Reset individual progress"
                          className="rounded-lg p-1.5 text-cream/70 hover:bg-navy-700 hover:text-gold"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(resetTarget)}
        danger
        loading={busy}
        title="Reset Player Progress?"
        description={`Reset "${resetTarget?.name}" back to Stage 1? This action is recorded in the admin audit log.`}
        confirmLabel="Reset Progress"
        onConfirm={handleResetProgress}
        onCancel={() => setResetTarget(null)}
      />
    </div>
  );
};
