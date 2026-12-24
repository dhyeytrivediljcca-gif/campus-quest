import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Edit2,
  Eye,
  Layers,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBanner } from '@/components/common/StatusBanner';
import { adminApi } from '@/services/api';
import type { AdminStageRecord } from '@/types/game';

export const AdminStagesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [previewStage, setPreviewStage] = useState<AdminStageRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminStageRecord | null>(null);
  const [warnEditStage, setWarnEditStage] = useState<AdminStageRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questionId, setQuestionId] = useState('');
  const [checkpointId, setCheckpointId] = useState('');
  const [isActive, setIsActive] = useState(true);

  const { data: stageData, isLoading } = useQuery({
    queryKey: ['admin-stages'],
    queryFn: () => adminApi.listStages(),
  });
  const { data: qData } = useQuery({
    queryKey: ['admin-questions'],
    queryFn: () => adminApi.listQuestions(),
  });
  const { data: cpData } = useQuery({
    queryKey: ['admin-checkpoints'],
    queryFn: () => adminApi.listCheckpoints(),
  });

  const stages = stageData?.stages ?? [];
  const questions = qData?.questions ?? [];
  const checkpoints = cpData?.checkpoints ?? [];

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setQuestionId('');
    setCheckpointId('');
    setIsActive(true);
    setFormOpen(true);
  };

  const openEditConfirmed = (s: AdminStageRecord) => {
    setWarnEditStage(null);
    setEditingId(s.id);
    setTitle(s.title);
    setDescription(s.description);
    setQuestionId(s.question_id ?? '');
    setCheckpointId(s.checkpoint_id ?? '');
    setIsActive(s.is_active);
    setFormOpen(true);
  };

  const handleEditClick = (s: AdminStageRecord) => {
    if (s.playersCurrentlyHere > 0 || s.totalCompletions > 0) {
      setWarnEditStage(s);
    } else {
      openEditConfirmed(s);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await adminApi.mutateStage({
        action: editingId ? 'update' : 'create',
        stageId: editingId ?? undefined,
        title,
        description,
        questionId: questionId || null,
        checkpointId: checkpointId || null,
        isActive,
      });

      setFeedback({
        type: 'success',
        text: editingId ? 'Stage configuration updated.' : 'New stage created.',
      });
      setFormOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['admin-stages'] });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save stage.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= stages.length) return;

    const reordered = [...stages];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    try {
      await adminApi.mutateStage({
        action: 'reorder',
        stageIds: reordered.map((s) => s.id),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-stages'] });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not reorder stages.',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.mutateStage({
        action: 'delete',
        stageId: deleteTarget.id,
        force: true,
      });
      setFeedback({ type: 'success', text: `Deleted stage "${deleteTarget.title}".` });
      setDeleteTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-stages'] });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete stage.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-cream">Stage Management</h1>
          <p className="mt-1 text-xs sm:text-sm text-cream/65">
            Order stages, link questions with physical checkpoints, and manage active hunt phases.
          </p>
        </div>

        <button type="button" onClick={openCreate} className="quest-btn-primary py-2.5 px-4 text-sm">
          <Plus className="h-4 w-4" />
          Add Stage
        </button>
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

      {isLoading ? (
        <div className="quest-card flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-gold" />
        </div>
      ) : stages.length === 0 ? (
        <div className="quest-card p-12 text-center">
          <Layers className="mx-auto h-10 w-10 text-cream/25" />
          <p className="mt-3 font-heading text-base font-semibold text-cream">No stages created</p>
          <p className="mt-1 text-xs text-cream/60">
            Create Stage 1 through Stage 4 and assign a Question and Checkpoint to each.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {stages.map((st, idx) => (
            <div
              key={st.id}
              className="quest-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-gold/15 font-heading text-lg font-bold text-gold">
                  {st.stage_number}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-lg font-bold text-cream">{st.title}</h3>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        st.is_active ? 'bg-emerald/15 text-emerald' : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {st.is_active ? 'Active' : 'Inactive'}
                    </span>
                    {(st.playersCurrentlyHere > 0 || st.totalCompletions > 0) && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-gold/15 px-2 py-0.5 text-[11px] text-gold">
                        <AlertTriangle className="h-3 w-3" />
                        {st.playersCurrentlyHere} active • {st.totalCompletions} cleared
                      </span>
                    )}
                  </div>
                  {st.description && (
                    <p className="mt-1 text-xs text-cream/65">{st.description}</p>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-lg border border-cream/10 bg-navy-900 px-2.5 py-1 text-cream/80">
                      Question:{' '}
                      <strong className="text-gold">
                        {st.questions?.title || 'Not Assigned'}
                      </strong>
                    </span>
                    <span className="rounded-lg border border-cream/10 bg-navy-900 px-2.5 py-1 text-cream/80">
                      Checkpoint:{' '}
                      <strong className="text-emerald">
                        {st.checkpoints?.name || 'Not Assigned'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 self-end sm:self-center">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  title="Move up"
                  aria-label="Move stage up"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cream/10 bg-navy-900 text-cream/70 hover:text-gold disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === stages.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  title="Move down"
                  aria-label="Move stage down"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cream/10 bg-navy-900 text-cream/70 hover:text-gold disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewStage(st)}
                  title="Preview stage"
                  aria-label="Preview stage"
                  className="quest-btn-secondary min-h-[40px] py-2 px-3 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleEditClick(st)}
                  title="Edit stage"
                  aria-label="Edit stage"
                  className="quest-btn-secondary min-h-[40px] py-2 px-3 text-xs"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(st)}
                  title="Delete stage"
                  aria-label="Delete stage"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Stage Edit / Create Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="quest-card w-full max-w-lg p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-cream">
                {editingId ? 'Edit Stage' : 'Create Stage'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-cream/60 hover:bg-navy-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-cream/75">Stage Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Stage 1 — The Archive Gate"
                  className="quest-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-cream/75">
                  Stage Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional story intro shown on the stage card"
                  className="quest-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-cream/75">
                  Assigned Question
                </label>
                <select
                  value={questionId}
                  onChange={(e) => setQuestionId(e.target.value)}
                  className="quest-input"
                >
                  <option value="">Select a question...</option>
                  {questions.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.title} ({q.difficulty})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-cream/75">
                  Assigned Physical Checkpoint
                </label>
                <select
                  value={checkpointId}
                  onChange={(e) => setCheckpointId(e.target.value)}
                  className="quest-input"
                >
                  <option value="">Select a checkpoint...</option>
                  {checkpoints.map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {cp.name} ({cp.floor === 'ground' ? 'GF' : '1F'})
                    </option>
                  ))}
                </select>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-cream/85 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded accent-gold"
                />
                Stage Active
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="quest-btn-secondary py-2 px-4 text-sm"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="quest-btn-primary py-2 px-4 text-sm">
                  {saving ? 'Saving...' : 'Save Stage'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stage Preview Modal */}
      {previewStage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="quest-card w-full max-w-md p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-heading uppercase tracking-wider text-gold">
                Stage {previewStage.stage_number} Configuration
              </span>
              <button
                type="button"
                onClick={() => setPreviewStage(null)}
                className="rounded-lg p-1 text-cream/60 hover:bg-navy-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h3 className="mt-3 font-heading text-xl font-bold text-cream">
              {previewStage.title}
            </h3>
            <p className="mt-1 text-xs text-cream/70">{previewStage.description || 'No description'}</p>
            <div className="mt-4 space-y-2 text-xs">
              <div className="rounded-xl bg-navy-900 p-3">
                <span className="text-cream/55">Question: </span>
                <strong className="text-gold">{previewStage.questions?.title || 'Unassigned'}</strong>
              </div>
              <div className="rounded-xl bg-navy-900 p-3">
                <span className="text-cream/55">Checkpoint: </span>
                <strong className="text-emerald">
                  {previewStage.checkpoints?.name || 'Unassigned'}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* In-use edit warning */}
      <ConfirmDialog
        open={Boolean(warnEditStage)}
        title="Stage Has Active Player Progress"
        description={`Stage ${warnEditStage?.stage_number} currently has ${warnEditStage?.playersCurrentlyHere} active player(s) and ${warnEditStage?.totalCompletions} completion(s). Proceeding may change their active riddle or destination.`}
        confirmLabel="Edit Anyway"
        onConfirm={() => warnEditStage && openEditConfirmed(warnEditStage)}
        onCancel={() => setWarnEditStage(null)}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        loading={saving}
        title="Delete Stage?"
        description={
          deleteTarget && (deleteTarget.playersCurrentlyHere > 0 || deleteTarget.totalCompletions > 0)
            ? `WARNING: ${deleteTarget.playersCurrentlyHere} player(s) are currently on Stage ${deleteTarget.stage_number} and ${deleteTarget.totalCompletions} completed it! Deleting it may disrupt progress. Consider deactivating it instead.`
            : `Delete Stage ${deleteTarget?.stage_number} (${deleteTarget?.title})?`
        }
        confirmLabel="Delete Stage"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
