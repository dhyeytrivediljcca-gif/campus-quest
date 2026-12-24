import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  CheckCircle2,
  Edit2,
  Eye,
  Loader2,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBanner } from '@/components/common/StatusBanner';
import { adminApi } from '@/services/api';
import type { AdminStudentRecord } from '@/types/game';
import { formatDateTime, formatDuration } from '@/utils/format';

export const AdminStudentsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed' | 'blocked'>('all');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<AdminStudentRecord | null>(null);
  const [studentName, setStudentName] = useState('');
  const [saving, setSaving] = useState(false);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    action: 'delete' | 'reset_progress';
    student: AdminStudentRecord | null;
  }>({ open: false, action: 'delete', student: null });

  const [detailStudentId, setDetailStudentId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-students'],
    queryFn: () => adminApi.listStudents(),
  });

  const { data: detailData, isLoading: loadingDetail } = useQuery({
    queryKey: ['admin-student-detail', detailStudentId],
    queryFn: () => adminApi.getStudentDetail(detailStudentId!),
    enabled: Boolean(detailStudentId),
  });

  const students = data?.students ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (statusFilter !== 'all' && s.player_status !== statusFilter) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
    });
  }, [students, search, statusFilter]);

  const openCreate = () => {
    setEditingStudent(null);
    setStudentName('');
    setFormOpen(true);
  };

  const openEdit = (s: AdminStudentRecord) => {
    setEditingStudent(s);
    setStudentName(s.name);
    setFormOpen(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      if (editingStudent) {
        await adminApi.mutateStudent({
          action: 'update',
          playerId: editingStudent.id,
          name: studentName.trim(),
        });
        setFeedback({ type: 'success', text: 'Student details updated.' });
      } else {
        await adminApi.mutateStudent({
          action: 'create',
          name: studentName.trim(),
        });
        setFeedback({ type: 'success', text: 'Student manually registered.' });
      }
      setFormOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['admin-students'] });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save student.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBlock = async (s: AdminStudentRecord) => {
    setFeedback(null);
    try {
      await adminApi.mutateStudent({
        action: s.is_blocked ? 'unblock' : 'block',
        playerId: s.id,
      });
      setFeedback({
        type: 'success',
        text: s.is_blocked ? `${s.name} has been unblocked.` : `${s.name} has been blocked.`,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-students'] });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Action failed.',
      });
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState.student) return;
    setSaving(true);
    try {
      await adminApi.mutateStudent({
        action: confirmState.action,
        playerId: confirmState.student.id,
      });
      setFeedback({
        type: 'success',
        text:
          confirmState.action === 'delete'
            ? `Deleted ${confirmState.student.name}.`
            : `Reset progress for ${confirmState.student.name}.`,
      });
      setConfirmState({ open: false, action: 'delete', student: null });
      await queryClient.invalidateQueries({ queryKey: ['admin-students'] });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Operation failed.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-cream">Student Management</h1>
          <p className="mt-1 text-xs sm:text-sm text-cream/65">
            Register, edit, monitor, reset, block, or remove participating students.
          </p>
        </div>

        <button type="button" onClick={openCreate} className="quest-btn-primary py-2.5 px-4 text-sm">
          <UserPlus className="h-4 w-4" />
          Add Student
        </button>
      </div>

      {feedback && (
        <StatusBanner
          variant={feedback.type}
          message={feedback.text}
          action={
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs underline opacity-75"
            >
              Dismiss
            </button>
          }
        />
      )}

      {/* Search & Filters */}
      <div className="quest-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name or player ID..."
            className="quest-input py-2.5 pl-10 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'active', 'completed', 'blocked'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-2 text-xs font-heading font-semibold capitalize transition-colors ${
                statusFilter === st
                  ? 'bg-gold text-navy'
                  : 'bg-navy-900 text-cream/70 hover:bg-navy-700'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Students Table */}
      <div className="quest-card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-gold" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-cream/60">
            No students match your current filter.
          </div>
        ) : (
          <>
            {/* Mobile Student Cards (< 640px) */}
            <div className="divide-y divide-cream/10 sm:hidden">
              {filtered.map((s) => {
                const prog = s.game_progress?.[0];
                return (
                  <div key={s.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-medium text-cream">{s.name}</div>
                        <div className="mt-0.5 text-xs text-cream/60">
                          {prog?.status === 'completed'
                            ? `Completed • ${formatDuration(prog?.elapsed_seconds)}`
                            : `Stage ${prog?.current_stage_number ?? 1}${
                                prog?.answer_verified ? ' (Clue Phase)' : ''
                              }`}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          s.is_blocked
                            ? 'bg-rose-500/20 text-rose-300'
                            : s.player_status === 'completed'
                              ? 'bg-emerald/20 text-emerald'
                              : 'bg-gold/20 text-gold'
                        }`}
                      >
                        {s.is_blocked ? 'blocked' : s.player_status}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetailStudentId(s.id)}
                        title="View activity"
                        aria-label={`View activity for ${s.name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cream/10 bg-navy-900 text-cream/80"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        title="Edit student"
                        aria-label={`Edit ${s.name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cream/10 bg-navy-900 text-cream/80"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBlock(s)}
                        title={s.is_blocked ? 'Unblock student' : 'Block student'}
                        aria-label={s.is_blocked ? `Unblock ${s.name}` : `Block ${s.name}`}
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cream/10 bg-navy-900 ${
                          s.is_blocked ? 'text-emerald' : 'text-amber-400'
                        }`}
                      >
                        {s.is_blocked ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Ban className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({ open: true, action: 'reset_progress', student: s })
                        }
                        title="Reset progress"
                        aria-label={`Reset progress for ${s.name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cream/10 bg-navy-900 text-cream/80"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({ open: true, action: 'delete', student: s })
                        }
                        title="Delete student"
                        aria-label={`Delete ${s.name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop & Tablet Table (>= 640px) */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-900/70 text-[11px] font-heading uppercase tracking-wider text-cream/55">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Stage</th>
                    <th className="px-4 py-3">Elapsed Time</th>
                    <th className="px-4 py-3">Registered</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream/10">
                  {filtered.map((s) => {
                    const prog = s.game_progress?.[0];
                    return (
                      <tr key={s.id} className="hover:bg-navy-700/25">
                        <td className="px-4 py-3">
                          <div className="font-medium text-cream">{s.name}</div>
                          <div className="font-mono text-[10px] text-cream/40">{s.id}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              s.is_blocked
                                ? 'bg-rose-500/20 text-rose-300'
                                : s.player_status === 'completed'
                                  ? 'bg-emerald/20 text-emerald'
                                  : 'bg-gold/20 text-gold'
                            }`}
                          >
                            {s.is_blocked ? 'blocked' : s.player_status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-cream/80">
                          {prog?.status === 'completed'
                            ? 'Completed'
                            : `Stage ${prog?.current_stage_number ?? 1}${
                                prog?.answer_verified ? ' (Clue Phase)' : ''
                              }`}
                        </td>
                        <td className="px-4 py-3 font-heading text-xs font-semibold text-emerald">
                          {formatDuration(prog?.elapsed_seconds)}
                        </td>
                        <td className="px-4 py-3 text-xs text-cream/55">
                          {formatDateTime(s.created_at)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailStudentId(s.id)}
                              title="View activity"
                              className="rounded-lg p-1.5 text-cream/70 hover:bg-navy-700 hover:text-gold"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(s)}
                              title="Edit student"
                              className="rounded-lg p-1.5 text-cream/70 hover:bg-navy-700 hover:text-gold"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleBlock(s)}
                              title={s.is_blocked ? 'Unblock student' : 'Block student'}
                              className={`rounded-lg p-1.5 hover:bg-navy-700 ${
                                s.is_blocked ? 'text-emerald' : 'text-amber-400'
                              }`}
                            >
                              {s.is_blocked ? (
                                <CheckCircle2 className="h-4 w-4" />
                              ) : (
                                <Ban className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({ open: true, action: 'reset_progress', student: s })
                              }
                              title="Reset progress"
                              className="rounded-lg p-1.5 text-cream/70 hover:bg-navy-700 hover:text-gold"
                            >
                              <RotateCcw className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({ open: true, action: 'delete', student: s })
                              }
                              title="Delete student"
                              className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Student Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="quest-card w-full max-w-md p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-cream">
                {editingStudent ? 'Edit Student' : 'Manually Add Student'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-cream/60 hover:bg-navy-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStudent} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-cream/75">
                  Student Full Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="e.g., Diya Mehta (BCA-18)"
                  className="quest-input"
                />
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="quest-btn-secondary py-2 px-4 text-sm"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="quest-btn-primary py-2 px-4 text-sm">
                  {saving ? 'Saving...' : editingStudent ? 'Save Changes' : 'Register Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Activity Modal */}
      {detailStudentId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="quest-card max-h-[85vh] w-full max-w-xl overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-cream/10 pb-3">
              <h2 className="font-heading text-lg font-bold text-cream">Student Activity Detail</h2>
              <button
                type="button"
                onClick={() => setDetailStudentId(null)}
                className="rounded-lg p-1 text-cream/60 hover:bg-navy-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {loadingDetail || !detailData ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-7 w-7 animate-spin text-gold" />
              </div>
            ) : (
              <div className="mt-4 space-y-5 text-xs">
                <div className="rounded-xl border border-cream/10 bg-navy-900/70 p-3.5">
                  <div className="text-sm font-heading font-bold text-cream">
                    {detailData.student.name}
                  </div>
                  <div className="mt-1 text-cream/60">
                    Registered: {formatDateTime(detailData.student.created_at)}
                  </div>
                </div>

                <div>
                  <h3 className="font-heading font-semibold uppercase tracking-wider text-gold">
                    Stage Completions ({detailData.completions.length})
                  </h3>
                  {detailData.completions.length === 0 ? (
                    <p className="mt-2 text-cream/55">No stages completed yet.</p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {detailData.completions.map((c) => (
                        <div
                          key={String(c.id)}
                          className="flex items-center justify-between rounded-xl border border-cream/10 bg-navy-900/60 px-3 py-2"
                        >
                          <span className="font-semibold text-emerald">
                            Stage {String(c.stage_number)} Cleared
                          </span>
                          <span className="text-cream/60">
                            {formatDateTime(String(c.completed_at))}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="font-heading font-semibold uppercase tracking-wider text-gold">
                    Recent Submission Attempts ({detailData.attempts.length})
                  </h3>
                  {detailData.attempts.length === 0 ? (
                    <p className="mt-2 text-cream/55">No attempts recorded yet.</p>
                  ) : (
                    <div className="mt-2 space-y-1.5">
                      {detailData.attempts.map((a) => (
                        <div
                          key={String(a.id)}
                          className="flex items-center justify-between rounded-lg bg-navy-900/50 px-3 py-1.5"
                        >
                          <span className="capitalize text-cream/80">
                            {String(a.attempt_type)} submission
                          </span>
                          <div className="flex items-center gap-3">
                            <span
                              className={a.is_correct ? 'text-emerald font-semibold' : 'text-rose-400'}
                            >
                              {a.is_correct ? 'Correct' : 'Incorrect'}
                            </span>
                            <span className="text-cream/45">
                              {formatDateTime(String(a.created_at))}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmState.open}
        danger
        loading={saving}
        title={
          confirmState.action === 'delete' ? 'Delete Student Record?' : 'Reset Student Progress?'
        }
        description={
          confirmState.action === 'delete'
            ? `Permanently delete "${confirmState.student?.name}" and all their progress records? This cannot be undone.`
            : `Reset "${confirmState.student?.name}" back to Stage 1 with a fresh server start time?`
        }
        confirmLabel={confirmState.action === 'delete' ? 'Delete Student' : 'Reset Progress'}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState({ open: false, action: 'delete', student: null })}
      />
    </div>
  );
};
