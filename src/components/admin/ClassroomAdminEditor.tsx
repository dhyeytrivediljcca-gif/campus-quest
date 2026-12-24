import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, LayoutGrid, RotateCcw, Save } from 'lucide-react';
import { ClassroomInterior } from '@/components/classroom/ClassroomInterior';
import { StatusBanner } from '@/components/common/StatusBanner';
import {
  formatBenchId,
  getClassroomConfig,
  resetClassroomConfig,
  saveClassroomConfig,
} from '@/services/classroomStorage';
import type {
  ClassroomCluePlacement as CluePlacementType,
  ClassroomConfig,
  ClassroomDoorSide,
  ClassroomId,
} from '@/types/classroom';
import { ClassroomCluePlacement } from './ClassroomCluePlacement';

export const ClassroomAdminEditor: React.FC = () => {
  const [selectedId, setSelectedId] = useState<ClassroomId>('class-15');
  const [draft, setDraft] = useState<ClassroomConfig>(() => getClassroomConfig('class-15'));
  const [selectedRowNumber, setSelectedRowNumber] = useState<1 | 2 | 3 | 4>(
    () => draft.cluePlacement?.rowNumber ?? 1
  );
  const [selectedBenchNumber, setSelectedBenchNumber] = useState<number>(
    () => draft.cluePlacement?.benchNumber ?? 1
  );
  const [studentPreview, setStudentPreview] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const loaded = getClassroomConfig(selectedId);
    setDraft(loaded);
    setSelectedRowNumber(loaded.cluePlacement?.rowNumber ?? 1);
    setSelectedBenchNumber(loaded.cluePlacement?.benchNumber ?? 1);
    setFeedback(null);
  }, [selectedId]);

  const persist = (next: ClassroomConfig, msg: string) => {
    const saved = saveClassroomConfig(next);
    setDraft(saved);
    setFeedback({ type: 'success', text: msg });
  };

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      setFeedback({ type: 'error', text: 'Classroom name cannot be empty.' });
      return;
    }
    persist(draft, `${draft.name} layout details saved.`);
  };

  const handleSavePlacement = (placement: CluePlacementType) => {
    persist(
      { ...draft, cluePlacement: placement },
      `Clue assigned to ${placement.uniqueCode} in ${draft.name}.`
    );
  };

  const handleRemovePlacement = () => {
    persist(
      { ...draft, cluePlacement: null },
      `Clue placement removed from ${draft.name}.`
    );
  };

  const handleReset = () => {
    const reset = resetClassroomConfig(selectedId);
    setDraft(reset);
    setSelectedRowNumber(reset.cluePlacement?.rowNumber ?? 1);
    setSelectedBenchNumber(reset.cluePlacement?.benchNumber ?? 1);
    setFeedback({ type: 'success', text: `${reset.name} restored to default 4×12 configuration.` });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-cream/15 bg-navy-800 p-1">
          {(['class-15', 'class-16', 'class-17'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedId(id)}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-heading font-semibold transition-colors ${
                selectedId === id
                  ? 'bg-gradient-to-r from-gold to-gold-accent text-navy'
                  : 'text-cream/75 hover:text-cream'
              }`}
            >
              {id === 'class-15' ? 'Class 15' : id === 'class-16' ? 'Class 16' : 'Class 17'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStudentPreview((v) => !v)}
            className={
              studentPreview
                ? 'quest-btn-emerald py-2 px-4 text-xs'
                : 'quest-btn-secondary py-2 px-4 text-xs'
            }
          >
            {studentPreview ? (
              <>
                <EyeOff className="h-4 w-4" /> Exit Student Preview
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" /> Preview Student View
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="quest-btn-secondary py-2 px-3.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Default
          </button>
        </div>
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

      {studentPreview ? (
        <div className="space-y-3">
          <StatusBanner
            variant="info"
            title="Student View Preview"
            message="Read-only preview of what students see when entering this classroom from the campus map."
          />
          <ClassroomInterior
            classroomId={draft.id}
            previewClassroom={draft}
            hideBackButton
            heightClass="h-[560px] sm:h-[640px]"
          />
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-5 xl:col-span-5">
            <ClassroomCluePlacement
              classroom={draft}
              selectedRowNumber={selectedRowNumber}
              selectedBenchNumber={selectedBenchNumber}
              onChangeRowNumber={setSelectedRowNumber}
              onChangeBenchNumber={setSelectedBenchNumber}
              onSavePlacement={handleSavePlacement}
              onRemovePlacement={handleRemovePlacement}
            />

            <form onSubmit={handleSaveDetails} className="quest-card p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-wider text-emerald">
                <LayoutGrid className="h-4 w-4" />
                <span>Classroom Architecture Settings</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-cream/75">
                    Classroom Name
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="quest-input py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-cream/75">
                    Entrance Door Side
                  </label>
                  <select
                    value={draft.doorSide}
                    onChange={(e) =>
                      setDraft({ ...draft, doorSide: e.target.value as ClassroomDoorSide })
                    }
                    className="quest-input py-2 text-xs"
                  >
                    <option value="right-front">Right Front</option>
                    <option value="left-front">Left Front</option>
                    <option value="right-back">Right Back</option>
                    <option value="left-back">Left Back</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-cream/75">
                  Blackboard / Front Label
                </label>
                <input
                  type="text"
                  value={draft.blackboardLabel}
                  onChange={(e) => setDraft({ ...draft, blackboardLabel: e.target.value })}
                  className="quest-input py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-cream/75">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  className="quest-input py-2 text-xs"
                />
              </div>

              <div className="rounded-xl border border-cream/10 bg-navy-900/70 px-3 py-2 text-[11px] text-cream/70">
                Fixed seating structure: <strong className="text-cream">4 Rows × 12 Benches</strong>{' '}
                = <strong className="text-gold">48 Benches</strong> (`R1-B1` to `R4-B12`).
              </div>

              <button type="submit" className="quest-btn-emerald w-full py-2.5 text-xs">
                <Save className="h-4 w-4" />
                Save Classroom Settings
              </button>
            </form>
          </div>

          <div className="xl:col-span-7 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-xs font-heading font-semibold uppercase tracking-wider text-gold">
                Click any bench to select it for clue placement
              </span>
              <span className="text-[11px] text-cream/60">
                Selected: Row {selectedRowNumber} — Bench {selectedBenchNumber} (
                {formatBenchId(selectedRowNumber, selectedBenchNumber)})
              </span>
            </div>

            <ClassroomInterior
              classroomId={draft.id}
              previewClassroom={draft}
              hideBackButton
              heightClass="h-[540px] sm:h-[640px]"
              selectedBenchOverride={{
                rowNumber: selectedRowNumber,
                benchNumber: selectedBenchNumber,
              }}
              onBenchClick={(row, benchNum) => {
                setSelectedRowNumber(row.rowNumber);
                setSelectedBenchNumber(benchNum);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
