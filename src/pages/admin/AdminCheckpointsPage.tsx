import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit2, Eye, KeyRound, Loader2, MapPin, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBanner } from '@/components/common/StatusBanner';
import { CampusMap } from '@/components/map/CampusMap';
import { adminApi } from '@/services/api';
import type { AdminCheckpointRecord, FloorId } from '@/types/game';

export const AdminCheckpointsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [previewCp, setPreviewCp] = useState<AdminCheckpointRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCheckpointRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [floor, setFloor] = useState<FloorId>('ground');
  const [posX, setPosX] = useState(2.75);
  const [posY, setPosY] = useState(14.6);
  const [roomId, setRoomId] = useState('gf-library');
  const [navigationInstructions, setNavigationInstructions] = useState('');
  const [secretCode, setSecretCode] = useState('');
  const [isActive, setIsActive] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-checkpoints'],
    queryFn: () => adminApi.listCheckpoints(),
  });

  const checkpoints = data?.checkpoints ?? [];

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setFloor('ground');
    setPosX(2.75);
    setPosY(14.6);
    setRoomId('gf-library');
    setNavigationInstructions('');
    setSecretCode('');
    setIsActive(true);
    setFormOpen(true);
  };

  const openEdit = (cp: AdminCheckpointRecord) => {
    setEditingId(cp.id);
    setName(cp.name);
    setDescription(cp.description);
    setFloor(cp.floor);
    setPosX(cp.map_position?.x ?? 9);
    setPosY(cp.map_position?.y ?? 14);
    setRoomId(cp.map_position?.roomId ?? '');
    setNavigationInstructions(cp.navigation_instructions ?? '');
    setSecretCode(''); // Blank means keep existing hash unless rotated
    setIsActive(cp.is_active);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      await adminApi.mutateCheckpoint({
        action: editingId ? 'update' : 'create',
        checkpointId: editingId ?? undefined,
        name,
        description,
        floor,
        mapPosition: { x: Number(posX), y: Number(posY), roomId },
        navigationInstructions,
        secretCode,
        isActive,
      });

      setFeedback({
        type: 'success',
        text: editingId
          ? 'Checkpoint updated securely.'
          : 'Checkpoint created and secret code hashed.',
      });
      setFormOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['admin-checkpoints'] });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save checkpoint.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.mutateCheckpoint({ action: 'delete', checkpointId: deleteTarget.id });
      setFeedback({ type: 'success', text: `Deleted checkpoint "${deleteTarget.name}".` });
      setDeleteTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-checkpoints'] });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete checkpoint.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-cream">Checkpoint Management</h1>
          <p className="mt-1 text-xs sm:text-sm text-cream/65">
            Configure physical campus locations, map coordinates, directions, and hashed paper
            chit secret codes.
          </p>
        </div>

        <button type="button" onClick={openCreate} className="quest-btn-primary py-2.5 px-4 text-sm">
          <Plus className="h-4 w-4" />
          Add Checkpoint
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
      ) : checkpoints.length === 0 ? (
        <div className="quest-card p-12 text-center">
          <MapPin className="mx-auto h-10 w-10 text-cream/25" />
          <p className="mt-3 font-heading text-base font-semibold text-cream">
            No checkpoints configured
          </p>
          <p className="mt-1 text-xs text-cream/60">
            Add physical locations around LJCCA where paper chits will be placed.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {checkpoints.map((cp) => (
            <div key={cp.id} className="quest-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-emerald/15 px-2.5 py-0.5 text-[11px] font-heading font-semibold uppercase text-emerald">
                    {cp.floor === 'ground' ? 'Ground Floor' : 'First Floor'}
                  </span>
                  <span
                    className={`rounded-lg px-2.5 py-0.5 text-[11px] font-medium ${
                      cp.is_active ? 'bg-gold/15 text-gold' : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {cp.is_active ? 'Active' : 'Disabled'}
                  </span>
                </div>

                <h3 className="mt-3 font-heading text-lg font-bold text-cream">{cp.name}</h3>
                <p className="mt-1 text-xs sm:text-sm text-cream/70">{cp.description}</p>

                {cp.navigation_instructions && (
                  <p className="mt-2 rounded-xl bg-navy-900/70 p-2.5 text-xs text-cream/75">
                    <strong className="text-gold">Directions:</strong> {cp.navigation_instructions}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-cream/60">
                  <span className="inline-flex items-center gap-1 rounded-md border border-cream/10 bg-navy-900 px-2.5 py-1 font-mono">
                    <KeyRound className="h-3.5 w-3.5 text-gold" />
                    Code: {cp.secret_code_masked}
                  </span>
                  <span className="font-mono text-[11px]">
                    Grid: ({cp.map_position?.x ?? 0}, {cp.map_position?.y ?? 0})
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-cream/10 pt-3">
                <button
                  type="button"
                  onClick={() => setPreviewCp(cp)}
                  className="quest-btn-secondary py-1.5 px-3 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" /> Map Preview
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(cp)}
                  className="quest-btn-secondary py-1.5 px-3 text-xs"
                >
                  <Edit2 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(cp)}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Checkpoint Modal with Interactive Map Picker */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 backdrop-blur-sm">
          <div className="quest-card max-h-[92dvh] w-full max-w-4xl overflow-y-auto p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-cream">
                {editingId ? 'Edit Checkpoint' : 'Create Checkpoint'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-cream/60 hover:bg-navy-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-cream/75">
                    Checkpoint Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Ground Floor Library"
                    className="quest-input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-cream/75">
                    Location Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Where the student needs to go"
                    className="quest-input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-cream/75">
                    Navigation Instructions / Hint
                  </label>
                  <textarea
                    rows={2}
                    value={navigationInstructions}
                    onChange={(e) => setNavigationInstructions(e.target.value)}
                    placeholder="e.g., Walk past Central Staircase, take two 90° turns..."
                    className="quest-input"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-cream/75">
                      Floor
                    </label>
                    <select
                      value={floor}
                      onChange={(e) => setFloor(e.target.value as FloorId)}
                      className="quest-input px-2.5 py-2 text-xs"
                    >
                      <option value="ground">Ground</option>
                      <option value="first">First</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-cream/75">
                      Grid X
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={posX}
                      onChange={(e) => setPosX(Number(e.target.value))}
                      className="quest-input px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-cream/75">
                      Grid Y
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={posY}
                      onChange={(e) => setPosY(Number(e.target.value))}
                      className="quest-input px-2.5 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-cream/75">
                    {editingId
                      ? 'Rotate Secret Chit Code (leave blank to keep current)'
                      : 'Paper Chit Secret Code (stored hashed)'}
                  </label>
                  <input
                    type="text"
                    required={!editingId}
                    value={secretCode}
                    onChange={(e) => setSecretCode(e.target.value.toUpperCase())}
                    placeholder="e.g., LJ-LIB-742"
                    className="quest-input font-mono uppercase tracking-wider"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-cream/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded accent-gold"
                  />
                  Checkpoint Active
                </label>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="quest-btn-secondary py-2 px-4 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="quest-btn-primary py-2 px-4 text-sm"
                  >
                    {saving ? 'Saving...' : 'Save Checkpoint'}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-2">
                <div className="text-xs font-heading font-semibold uppercase tracking-wider text-gold">
                  Click a room or floor area to set pin coordinates
                </div>
                <CampusMap
                  initialFloor={floor}
                  pickerMode
                  highlightedRoomId={roomId}
                  heightClass="h-[360px] sm:h-[420px]"
                  pins={[
                    {
                      id: 'picker-preview',
                      label: name || 'Selected Spot',
                      floor,
                      x: posX,
                      y: posY,
                      roomId,
                      state: 'preview',
                    },
                  ]}
                  onPickCoordinate={({ gx, gy, floor: pickedFloor, roomId: pickedRoom }) => {
                    setFloor(pickedFloor);
                    setPosX(gx);
                    setPosY(gy);
                    if (pickedRoom) setRoomId(pickedRoom);
                  }}
                />
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Map Preview Modal */}
      {previewCp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="quest-card w-full max-w-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="font-heading text-lg font-bold text-cream">{previewCp.name}</h2>
                <p className="text-xs text-cream/65">{previewCp.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCp(null)}
                className="rounded-lg p-1 text-cream/60 hover:bg-navy-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <CampusMap
              initialFloor={previewCp.floor}
              highlightedRoomId={previewCp.map_position?.roomId}
              pins={[
                {
                  id: previewCp.id,
                  label: previewCp.name,
                  description: previewCp.description,
                  floor: previewCp.floor,
                  x: previewCp.map_position?.x ?? 9,
                  y: previewCp.map_position?.y ?? 14,
                  roomId: previewCp.map_position?.roomId,
                  state: 'active',
                },
              ]}
              heightClass="h-[420px]"
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        loading={saving}
        title="Delete Checkpoint?"
        description={`Delete checkpoint "${deleteTarget?.name}"? Stages assigned to it will lose their checkpoint link.`}
        confirmLabel="Delete Checkpoint"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
