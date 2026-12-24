import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Edit2,
  Eye,
  HelpCircle,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBanner } from '@/components/common/StatusBanner';
import { adminApi } from '@/services/api';
import type { AdminQuestionRecord, DifficultyLevel } from '@/types/game';

export const AdminQuestionsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [previewQuestion, setPreviewQuestion] = useState<AdminQuestionRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminQuestionRecord | null>(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [answersText, setAnswersText] = useState('');
  const [hint, setHint] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [stageId, setStageId] = useState<string>('');
  const [isActive, setIsActive] = useState(true);
  const [isPublished, setIsPublished] = useState(true);

  const { data: qData, isLoading } = useQuery({
    queryKey: ['admin-questions'],
    queryFn: () => adminApi.listQuestions(),
  });

  const { data: sData } = useQuery({
    queryKey: ['admin-stages'],
    queryFn: () => adminApi.listStages(),
  });

  const questions = qData?.questions ?? [];
  const stages = sData?.stages ?? [];

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setQuestionText('');
    setAnswersText('');
    setHint('');
    setDifficulty('medium');
    setStageId('');
    setIsActive(true);
    setIsPublished(true);
    setFormOpen(true);
  };

  const openEdit = (q: AdminQuestionRecord) => {
    setEditingId(q.id);
    setTitle(q.title);
    setQuestionText(q.question_text);
    setAnswersText((q.accepted_answers ?? []).join('\n'));
    setHint(q.hint ?? '');
    setDifficulty(q.difficulty);
    setStageId(q.assignedStage?.id ?? '');
    setIsActive(q.is_active);
    setIsPublished(q.is_published);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const acceptedAnswers = answersText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await adminApi.mutateQuestion({
        action: editingId ? 'update' : 'create',
        questionId: editingId ?? undefined,
        title,
        questionText,
        acceptedAnswers,
        hint,
        difficulty,
        stageId: stageId || null,
        isActive,
        isPublished,
      });

      setFeedback({
        type: 'success',
        text: editingId ? 'Question updated successfully.' : 'New question created.',
      });
      setFormOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-questions'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-stages'] }),
      ]);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save question.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (
    q: AdminQuestionRecord,
    action: 'toggle_active' | 'toggle_publish',
    value: boolean
  ) => {
    try {
      await adminApi.mutateQuestion({ action, questionId: q.id, value });
      await queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update status.',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.mutateQuestion({ action: 'delete', questionId: deleteTarget.id });
      setFeedback({ type: 'success', text: `Deleted question "${deleteTarget.title}".` });
      setDeleteTarget(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-questions'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-stages'] }),
      ]);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete question.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-cream">Question Management</h1>
          <p className="mt-1 text-xs sm:text-sm text-cream/65">
            Create, edit, publish, and assign riddles to stages. Accepted answers stay strictly
            server-side.
          </p>
        </div>

        <button type="button" onClick={openCreate} className="quest-btn-primary py-2.5 px-4 text-sm">
          <Plus className="h-4 w-4" />
          Add Question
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
      ) : questions.length === 0 ? (
        <div className="quest-card p-12 text-center">
          <HelpCircle className="mx-auto h-10 w-10 text-cream/25" />
          <p className="mt-3 font-heading text-base font-semibold text-cream">No questions yet</p>
          <p className="mt-1 text-xs text-cream/60">
            Click "Add Question" to create riddles for your treasure hunt stages.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {questions.map((q) => (
            <div key={q.id} className="quest-card flex flex-col justify-between p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-gold/15 px-2.5 py-0.5 text-[11px] font-heading font-semibold uppercase text-gold">
                      {q.difficulty}
                    </span>
                    {q.assignedStage ? (
                      <span className="rounded-lg bg-emerald/15 px-2.5 py-0.5 text-[11px] font-heading font-semibold text-emerald">
                        Stage {q.assignedStage.stage_number}
                      </span>
                    ) : (
                      <span className="rounded-lg bg-navy-900 px-2.5 py-0.5 text-[11px] text-cream/50">
                        Unassigned
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(q, 'toggle_publish', !q.is_published)}
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-medium ${
                        q.is_published
                          ? 'bg-emerald/15 text-emerald'
                          : 'bg-navy-900 text-cream/45'
                      }`}
                    >
                      {q.is_published ? 'Published' : 'Draft'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggle(q, 'toggle_active', !q.is_active)}
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-medium ${
                        q.is_active ? 'bg-gold/15 text-gold' : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {q.is_active ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 font-heading text-lg font-bold text-cream">{q.title}</h3>
                <p className="mt-1.5 line-clamp-3 text-xs sm:text-sm text-cream/75 leading-relaxed">
                  {q.question_text}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(q.accepted_answers ?? []).map((ans, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald/25 bg-emerald/10 px-2 py-0.5 text-[11px] text-emerald-light"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {ans}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-cream/10 pt-3">
                <button
                  type="button"
                  onClick={() => setPreviewQuestion(q)}
                  className="quest-btn-secondary py-1.5 px-3 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(q)}
                  className="quest-btn-secondary py-1.5 px-3 text-xs"
                >
                  <Edit2 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(q)}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Question Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="quest-card max-h-[90vh] w-full max-w-xl overflow-y-auto p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-cream">
                {editingId ? 'Edit Question' : 'Create Question'}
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
                <label className="mb-1 block text-xs font-medium text-cream/75">
                  Question Title / Identifier
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., The Binary Riddle"
                  className="quest-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-cream/75">
                  Question Text
                </label>
                <textarea
                  required
                  rows={3}
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Enter the riddle or clue question students will see..."
                  className="quest-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-cream/75">
                  Accepted Answers (one per line or comma-separated; case-insensitive)
                </label>
                <textarea
                  required
                  rows={2}
                  value={answersText}
                  onChange={(e) => setAnswersText(e.target.value)}
                  placeholder={'library\nljcca library'}
                  className="quest-input font-mono text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-cream/75">
                  Optional Hint
                </label>
                <input
                  type="text"
                  value={hint}
                  onChange={(e) => setHint(e.target.value)}
                  placeholder="Optional hint students can toggle"
                  className="quest-input"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-cream/75">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                    className="quest-input"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-cream/75">
                    Assign to Stage
                  </label>
                  <select
                    value={stageId}
                    onChange={(e) => setStageId(e.target.value)}
                    className="quest-input"
                  >
                    <option value="">Unassigned</option>
                    {stages.map((st) => (
                      <option key={st.id} value={st.id}>
                        Stage {st.stage_number}: {st.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-xs">
                <label className="inline-flex items-center gap-2 text-cream/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded accent-gold"
                  />
                  Active
                </label>
                <label className="inline-flex items-center gap-2 text-cream/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald"
                  />
                  Published
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="quest-btn-secondary py-2 px-4 text-sm"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="quest-btn-primary py-2 px-4 text-sm">
                  {saving ? 'Saving...' : 'Save Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Question Player Preview Modal */}
      {previewQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="quest-card w-full max-w-md p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-heading uppercase tracking-wider text-gold">
                Player Card Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                className="rounded-lg p-1 text-cream/60 hover:bg-navy-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 rounded-2xl border border-cream/10 bg-navy-900 p-5">
              <div className="text-xs font-heading uppercase text-emerald">
                {previewQuestion.title}
              </div>
              <p className="mt-2 text-base font-medium text-cream leading-relaxed">
                {previewQuestion.question_text}
              </p>
              {previewQuestion.hint && (
                <div className="mt-3 rounded-xl border border-gold/25 bg-gold/10 p-3 text-xs text-cream/80">
                  <strong className="text-gold">Hint:</strong> {previewQuestion.hint}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        loading={saving}
        title="Delete Question?"
        description={`Delete "${deleteTarget?.title}"? Any stage currently linked to it will become unassigned.`}
        confirmLabel="Delete Question"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
