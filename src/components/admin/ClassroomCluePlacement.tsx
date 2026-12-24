import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Trash2 } from 'lucide-react';
import { formatBenchId, isValidBenchPosition } from '@/services/classroomStorage';
import type { ClassroomCluePlacement as CluePlacementType, ClassroomConfig } from '@/types/classroom';

interface ClassroomCluePlacementProps {
  classroom: ClassroomConfig;
  selectedRowNumber: 1 | 2 | 3 | 4;
  selectedBenchNumber: number;
  onChangeRowNumber: (rowNumber: 1 | 2 | 3 | 4) => void;
  onChangeBenchNumber: (benchNumber: number) => void;
  onSavePlacement: (placement: CluePlacementType) => void;
  onRemovePlacement: () => void;
}

export const ClassroomCluePlacement: React.FC<ClassroomCluePlacementProps> = ({
  classroom,
  selectedRowNumber,
  selectedBenchNumber,
  onChangeRowNumber,
  onChangeBenchNumber,
  onSavePlacement,
  onRemovePlacement,
}) => {
  const [status, setStatus] = useState<'active' | 'disabled'>(
    classroom.cluePlacement?.status ?? 'active'
  );
  const [note, setNote] = useState(classroom.cluePlacement?.note ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setStatus(classroom.cluePlacement?.status ?? 'active');
    setNote(classroom.cluePlacement?.note ?? '');
    setValidationError(null);
  }, [classroom.id, classroom.cluePlacement]);

  const activeRow =
    classroom.rows.find((r) => r.rowNumber === selectedRowNumber) ?? classroom.rows[0];
  const benchCount = activeRow?.benchCount ?? 12;

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidBenchPosition(classroom, selectedRowNumber, selectedBenchNumber)) {
      setValidationError(
        `Bench ${selectedBenchNumber} does not exist in Row ${selectedRowNumber}. Choose 1–${benchCount}.`
      );
      return;
    }

    setValidationError(null);
    onSavePlacement({
      id: classroom.cluePlacement?.id ?? `clue-${classroom.id}`,
      rowNumber: selectedRowNumber,
      benchNumber: selectedBenchNumber,
      uniqueCode: formatBenchId(selectedRowNumber, selectedBenchNumber),
      status,
      note: note.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="quest-card border-gold/25 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-wider text-gold">
          <KeyRound className="h-4 w-4" />
          <span>Classroom Clue Placement — {classroom.name}</span>
        </div>
        {classroom.cluePlacement && (
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
              classroom.cluePlacement.status === 'active'
                ? 'bg-emerald/15 text-emerald'
                : 'bg-navy-900 text-cream/55'
            }`}
          >
            {classroom.cluePlacement.status === 'active' ? 'Active' : 'Disabled'}
          </span>
        )}
      </div>

      {classroom.cluePlacement ? (
        <div className="rounded-xl border border-emerald/30 bg-emerald/10 px-3.5 py-2.5 text-xs text-cream">
          <div className="flex items-center gap-1.5 font-heading font-semibold text-emerald">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>
              Assigned: Row {classroom.cluePlacement.rowNumber} — Bench{' '}
              {classroom.cluePlacement.benchNumber} ({classroom.cluePlacement.uniqueCode})
            </span>
          </div>
          {classroom.cluePlacement.note && (
            <p className="mt-1 text-cream/75">{classroom.cluePlacement.note}</p>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-cream/10 bg-navy-900/70 px-3.5 py-2.5 text-xs text-cream/60">
          No clue assigned in {classroom.name}. Pick a row &amp; bench below or click any bench on
          the 3D map.
        </div>
      )}

      <form onSubmit={handleAssign} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-cream/75">Select Row</label>
            <select
              value={selectedRowNumber}
              onChange={(e) => {
                onChangeRowNumber(Number(e.target.value) as 1 | 2 | 3 | 4);
                setValidationError(null);
              }}
              className="quest-input py-2 text-xs"
            >
              {classroom.rows.map((r) => (
                <option key={r.id} value={r.rowNumber}>
                  {r.label} ({r.benchCount} benches)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-cream/75">
              Select Bench (1–{benchCount})
            </label>
            <select
              value={selectedBenchNumber}
              onChange={(e) => {
                onChangeBenchNumber(Number(e.target.value));
                setValidationError(null);
              }}
              className="quest-input py-2 text-xs"
            >
              {Array.from({ length: benchCount }).map((_, idx) => {
                const b = idx + 1;
                return (
                  <option key={b} value={b}>
                    Bench {b} ({formatBenchId(selectedRowNumber, b)})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-cream/10 bg-navy-900/70 px-3 py-2 text-xs text-cream/75">
          Selected Bench ID:{' '}
          <strong className="font-mono text-gold">
            {formatBenchId(selectedRowNumber, selectedBenchNumber)}
          </strong>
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
            Physical Location Guide (Never enter secret chit code)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Taped under the bench desk surface"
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
            {classroom.cluePlacement ? 'Save Clue Position' : 'Assign Clue to Bench'}
          </button>
          {classroom.cluePlacement && (
            <button
              type="button"
              onClick={onRemovePlacement}
              title="Remove clue assignment"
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
