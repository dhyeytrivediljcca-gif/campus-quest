import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Trash2 } from 'lucide-react';
import { getRowPositionNumbers, isValidCluePosition } from '@/services/labStorage';
import type { LabCluePlacement, LabConfig } from '@/types/lab';

interface CluePlacementEditorProps {
  lab: LabConfig;
  selectedRowId: string;
  selectedPosition: number;
  onChangeRowId: (rowId: string) => void;
  onChangePosition: (pos: number) => void;
  onSavePlacement: (placement: LabCluePlacement) => void;
  onRemovePlacement: () => void;
}

export const CluePlacementEditor: React.FC<CluePlacementEditorProps> = ({
  lab,
  selectedRowId,
  selectedPosition,
  onChangeRowId,
  onChangePosition,
  onSavePlacement,
  onRemovePlacement,
}) => {
  const [status, setStatus] = useState<'active' | 'disabled'>(
    lab.cluePlacement?.status ?? 'active'
  );
  const [note, setNote] = useState(lab.cluePlacement?.note ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setStatus(lab.cluePlacement?.status ?? 'active');
    setNote(lab.cluePlacement?.note ?? '');
    setValidationError(null);
  }, [lab.id, lab.cluePlacement]);

  const activeRow = lab.rows.find((r) => r.id === selectedRowId) ?? lab.rows[0];
  const validPositions = activeRow ? getRowPositionNumbers(activeRow) : [];

  const handleRowChange = (nextRowId: string) => {
    onChangeRowId(nextRowId);
    const nextRow = lab.rows.find((r) => r.id === nextRowId);
    if (nextRow) {
      const nums = getRowPositionNumbers(nextRow);
      if (!nums.includes(selectedPosition)) {
        onChangePosition(nums[0] ?? 1);
      }
    }
    setValidationError(null);
  };

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRow) {
      setValidationError('Please add at least one row before assigning a clue.');
      return;
    }

    if (!isValidCluePosition(lab, activeRow.id, selectedPosition)) {
      setValidationError(
        `Position ${selectedPosition} does not exist in ${activeRow.label}. Choose between ${activeRow.startNumber} and ${
          activeRow.startNumber + activeRow.seatCount - 1
        }.`
      );
      return;
    }

    setValidationError(null);
    onSavePlacement({
      id: lab.cluePlacement?.id ?? `clue-${lab.id}`,
      rowId: activeRow.id,
      positionNumber: selectedPosition,
      status,
      note: note.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const currentClueRow = lab.cluePlacement
    ? lab.rows.find((r) => r.id === lab.cluePlacement?.rowId)
    : null;

  return (
    <div className="quest-card border-gold/25 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-wider text-gold">
          <KeyRound className="h-4 w-4" />
          <span>Clue Chit Placement — {lab.name}</span>
        </div>
        {lab.cluePlacement && (
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
              lab.cluePlacement.status === 'active'
                ? 'bg-emerald/15 text-emerald'
                : 'bg-navy-900 text-cream/55'
            }`}
          >
            {lab.cluePlacement.status === 'active' ? 'Active' : 'Disabled'}
          </span>
        )}
      </div>

      {lab.cluePlacement && currentClueRow ? (
        <div className="rounded-xl border border-emerald/30 bg-emerald/10 px-3.5 py-2.5 text-xs text-cream">
          <div className="flex items-center gap-1.5 font-heading font-semibold text-emerald">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>
              Currently Placed: {currentClueRow.label} — Position{' '}
              {lab.cluePlacement.positionNumber}
            </span>
          </div>
          {lab.cluePlacement.note && (
            <p className="mt-1 text-cream/75">{lab.cluePlacement.note}</p>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-cream/10 bg-navy-900/70 px-3.5 py-2.5 text-xs text-cream/60">
          No clue chit assigned inside {lab.name} yet. Select a row &amp; position or click any
          desk on the map.
        </div>
      )}

      <form onSubmit={handleAssign} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-cream/75">Select Row</label>
            <select
              value={activeRow?.id ?? ''}
              onChange={(e) => handleRowChange(e.target.value)}
              className="quest-input py-2 text-xs"
            >
              {lab.rows.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} ({r.seatCount} seats)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-cream/75">
              Select Position
            </label>
            <select
              value={selectedPosition}
              onChange={(e) => {
                onChangePosition(Number(e.target.value));
                setValidationError(null);
              }}
              className="quest-input py-2 text-xs"
            >
              {validPositions.map((num) => (
                <option key={num} value={num}>
                  Position {num}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-cream/75">
            Placement Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'active' | 'disabled')}
            className="quest-input py-2 text-xs"
          >
            <option value="active">Active (Visible to Students)</option>
            <option value="disabled">Disabled (Hidden from Students)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-cream/75">
            Location Guide Note (Never put the secret chit code here)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Check under the keyboard tray at this seat"
            className="quest-input py-2 text-xs"
          />
        </div>

        {validationError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {validationError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button type="submit" className="quest-btn-primary flex-1 py-2.5 text-xs">
            {lab.cluePlacement ? 'Update Clue Placement' : 'Assign Clue Position'}
          </button>
          {lab.cluePlacement && (
            <button
              type="button"
              onClick={onRemovePlacement}
              title="Remove clue placement"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
