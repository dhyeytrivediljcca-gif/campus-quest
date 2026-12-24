import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, Loader2, RefreshCw, Search } from 'lucide-react';
import { adminApi } from '@/services/api';
import { formatDateTime } from '@/utils/format';

export const AdminActivityLogsPage: React.FC = () => {
  const [entityType, setEntityType] = useState('all');
  const [search, setSearch] = useState('');

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin-activity-logs', entityType],
    queryFn: () => adminApi.getActivityLogs(entityType, 150),
  });

  const logs = data?.logs ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.action.toLowerCase().includes(q) ||
        l.admin_email.toLowerCase().includes(q) ||
        l.entity_type.toLowerCase().includes(q) ||
        JSON.stringify(l.details).toLowerCase().includes(q)
    );
  }, [logs, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-cream">Admin Activity Logs</h1>
          <p className="mt-1 text-xs sm:text-sm text-cream/65">
            Tamper-evident audit trail of administrative changes. Plaintext secret codes are never
            logged.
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

      <div className="quest-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by action, admin email, or details..."
            className="quest-input py-2.5 pl-10 text-sm"
          />
        </div>

        <select
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          className="quest-input w-full sm:w-48 py-2.5 text-sm"
        >
          <option value="all">All Entities</option>
          <option value="player">Students</option>
          <option value="question">Questions</option>
          <option value="checkpoint">Checkpoints</option>
          <option value="game_stage">Stages</option>
          <option value="event_settings">Event Settings</option>
        </select>
      </div>

      <div className="quest-card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-gold" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <ClipboardList className="mx-auto h-10 w-10 text-cream/25" />
            <p className="mt-3 text-sm text-cream/60">No activity logs found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-navy-900/70 text-[11px] font-heading uppercase tracking-wider text-cream/55">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream/10">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-navy-700/20">
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-cream/60">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-3 text-xs text-cream/85">{log.admin_email}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-gold/15 px-2 py-0.5 font-heading text-[11px] font-semibold text-gold">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-emerald">{log.entity_type}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-cream/65">
                      {Object.keys(log.details ?? {}).length > 0
                        ? JSON.stringify(log.details)
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
