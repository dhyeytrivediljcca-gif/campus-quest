import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, LayoutGrid, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { StatusBanner } from '@/components/common/StatusBanner';
import { LabInterior } from '@/components/lab/LabInterior';
import { getLabConfig, resetLabConfig, saveLabConfig } from '@/services/labStorage';
import type {
  LabCluePlacement,
  LabConfig,
  LabEntrancePosition,
  LabId,
  LabRowConfig,
  SeatNumberingDirection,
} from '@/types/lab';
import { CluePlacementEditor } from './CluePlacementEditor';

export const LabAdminEditor: React.FC = () => {
  const [selectedLabId, setSelectedLabId] = useState<LabId>('lab-18');
  const [draftLab, setDraftLab] = useState<LabConfig>(() => getLabConfig('lab-18'));
  const [selectedRowId, setSelectedRowId] = useState<string>(
    () => draftLab.cluePlacement?.rowId ?? draftLab.rows[0]?.id ?? ''
  );
  const [selectedPosition, setSelectedPosition] = useState<number>(
    () => draftLab.cluePlacement?.positionNumber ?? draftLab.rows[0]?.startNumber ?? 1
  );
  const [studentPreviewMode, setStudentPreviewMode] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const loaded = getLabConfig(selectedLabId);
    setDraftLab(loaded);
    setSelectedRowId(loaded.cluePlacement?.rowId ?? loaded.rows[0]?.id ?? '');
    setSelectedPosition(
      loaded.cluePlacement?.positionNumber ?? loaded.rows[0]?.startNumber ?? 1
    );
    setFeedback(null);
  }, [selectedLabId]);

  const persistDraft = (next: LabConfig, successMsg: string) => {
    const saved = saveLabConfig(next);
    setDraftLab(saved);
    setFeedback({ type: 'success', text: successMsg });
  };

  const handleAddRow = () => {
    const nextIdx = draftLab.rows.length + 1;
    const newRow: LabRowConfig = {
      id: `${draftLab.id}-row-${Date.now()}`,
      label: `Row ${nextIdx}`,
      seatCount: 20,
      startNumber: 1,
      numberingDirection: 'top-to-bottom',
      doubleSided: true,
    };
    setDraftLab({ ...draftLab, rows: [...draftLab.rows, newRow] });
    setSelectedRowId(newRow.id);
    setSelectedPosition(1);
  };

  const handleRemoveRow = (rowId: string) => {
    if (draftLab.rows.length <= 1) {
      setFeedback({ type: 'error', text: 'A lab must keep at least one desk row.' });
      return;
    }
    const nextRows = draftLab.rows.filter((r) => r.id !== rowId);
    const clueCleared = draftLab.cluePlacement?.rowId === rowId ? null : draftLab.cluePlacement;
    setDraftLab({ ...draftLab, rows: nextRows, cluePlacement: clueCleared });
    if (selectedRowId === rowId && nextRows[0]) {
      setSelectedRowId(nextRows[0].id);
      setSelectedPosition(nextRows[0].startNumber);
    }
  };

  const handleUpdateRow = (rowId: string, patch: Partial<LabRowConfig>) => {
    setDraftLab((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
    }));
  };

  const handleSaveLayout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftLab.name.trim()) {
      setFeedback({ type: 'error', text: 'Lab name cannot be empty.' });
      return;
    }
    persistDraft(draftLab, `${draftLab.name} interior layout saved.`);
  };

  const handleSavePlacement = (placement: LabCluePlacement) => {
    persistDraft(
      { ...draftLab, cluePlacement: placement },
      `Clue placement saved for ${draftLab.name}.`
    );
  };

  const handleRemovePlacement = () => {
    persistDraft(
      { ...draftLab, cluePlacement: null },
      `Clue placement removed from ${draftLab.name}.`
    );
  };

  const handleResetDefault = () => {
    const reset = resetLabConfig(selectedLabId);
    setDraftLab(reset);
    setSelectedRowId(reset.cluePlacement?.rowId ?? reset.rows[0]?.id ?? '');
    setSelectedPosition(reset.cluePlacement?.positionNumber ?? 1);
    setFeedback({ type: 'success', text: `${reset.name} restored to default 3×10 layout.` });
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Lab Selector + Student Preview Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-cream/15 bg-navy-800 p-1">
          {(['lab-18', 'lab-19'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedLabId(id)}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-heading font-semibold transition-colors ${
                selectedLabId === id
                  ? 'bg-gradient-to-r from-gold to-gold-accent text-navy'
                  : 'text-cream/75 hover:text-cream'
              }`}
            >
              {id === 'lab-18' ? 'Lab 18' : 'Lab 19'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStudentPreviewMode((v) => !v)}
            className={
              studentPreviewMode ? 'quest-btn-emerald py-2 px-4 text-xs' : 'quest-btn-secondary py-2 px-4 text-xs'
            }
          >
            {studentPreviewMode ? (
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
            onClick={handleResetDefault}
            className="quest-btn-secondary py-2 px-3.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Lab Default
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

      {studentPreviewMode ? (
        <div className="space-y-3">
          <StatusBanner
            variant="info"
            title="Student View Preview"
            message="This is the exact read-only interior view students see when they enter this lab from the campus map (including unsaved layout edits)."
          />
          <LabInterior
            labId={draftLab.id}
            previewLab={draftLab}
            hideBackButton
            heightClass="h-[540px] sm:h-[620px]"
          />
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          {/* Left Column: Clue Placement + Lab Architecture Forms */}
          <div className="space-y-5 xl:col-span-5">
            <CluePlacementEditor
              lab={draftLab}
              selectedRowId={selectedRowId}
              selectedPosition={selectedPosition}
              onChangeRowId={setSelectedRowId}
              onChangePosition={setSelectedPosition}
              onSavePlacement={handleSavePlacement}
              onRemovePlacement={handleRemovePlacement}
            />

            <form onSubmit={handleSaveLayout} className="quest-card p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-wider text-emerald">
                <LayoutGrid className="h-4 w-4" />
                <span>Lab Layout Configuration</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-cream/75">
                    Lab Name
                  </label>
                  <input
                    type="text"
                    required
                    value={draftLab.name}
                    onChange={(e) => setDraftLab({ ...draftLab, name: e.target.value })}
                    className="quest-input py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-cream/75">
                    Entrance Door Position
                  </label>
                  <select
                    value={draftLab.entrancePosition}
                    onChange={(e) =>
                      setDraftLab({
                        ...draftLab,
                        entrancePosition: e.target.value as LabEntrancePosition,
                      })
                    }
                    className="quest-input py-2 text-xs"
                  >
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-cream/75">
                  Lab Description
                </label>
                <textarea
                  rows={2}
                  value={draftLab.description}
                  onChange={(e) => setDraftLab({ ...draftLab, description: e.target.value })}
                  className="quest-input py-2 text-xs"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-cream/85 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftLab.hasAdminDesk}
                  onChange={(e) => setDraftLab({ ...draftLab, hasAdminDesk: e.target.checked })}
                  className="h-4 w-4 rounded accent-gold"
                />
                Show Instructor / Admin Desk
              </label>

              {/* Row Management List */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-heading font-semibold text-cream">
                    Desk Rows ({draftLab.rows.length}) •{' '}
                    <span className="text-gold">
                      {draftLab.rows.reduce((sum, r) => sum + r.seatCount, 0)} Computers
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald/40 bg-emerald/15 px-2.5 py-1 text-[11px] font-heading font-semibold text-emerald hover:bg-emerald/25"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Row
                  </button>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {draftLab.rows.map((row) => (
                    <div
                      key={row.id}
                      className="rounded-xl border border-cream/10 bg-navy-900/80 p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={row.label}
                          onChange={(e) => handleUpdateRow(row.id, { label: e.target.value })}
                          className="quest-input py-1.5 px-2.5 text-xs flex-1"
                          placeholder="Row name"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.id)}
                          title="Remove row"
                          className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] text-cream/55">Desks</label>
                          <input
                            type="number"
                            min={1}
                            max={40}
                            value={row.seatCount}
                            onChange={(e) =>
                              handleUpdateRow(row.id, {
                                seatCount: Math.max(1, Math.min(40, Number(e.target.value) || 1)),
                              })
                            }
                            className="quest-input py-1 px-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-cream/55">Start #</label>
                          <input
                            type="number"
                            min={1}
                            max={999}
                            value={row.startNumber}
                            onChange={(e) =>
                              handleUpdateRow(row.id, {
                                startNumber: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="quest-input py-1 px-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-cream/55">Order</label>
                          <select
                            value={row.numberingDirection}
                            onChange={(e) =>
                              handleUpdateRow(row.id, {
                                numberingDirection: e.target.value as SeatNumberingDirection,
                              })
                            }
                            className="quest-input py-1 px-1.5 text-[11px]"
                          >
                            <option value="top-to-bottom">1 → N</option>
                            <option value="bottom-to-top">N → 1</option>
                          </select>
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2 pt-0.5 text-[11px] text-cream/75 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={row.doubleSided !== false}
                          onChange={(e) =>
                            handleUpdateRow(row.id, { doubleSided: e.target.checked })
                          }
                          className="h-3.5 w-3.5 rounded accent-emerald"
                        />
                        Double-sided row (computers on both Left &amp; Right sides)
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <button type="submit" className="quest-btn-emerald w-full py-2.5 text-xs">
                <Save className="h-4 w-4" />
                Save Lab Layout
              </button>
            </form>
          </div>

          {/* Right Column: Interactive Lab Canvas (Click any desk to target Clue) */}
          <div className="xl:col-span-7 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-xs font-heading font-semibold uppercase tracking-wider text-gold">
                Interactive Blueprint — Click any desk to select for clue placement
              </span>
              <span className="text-[11px] text-cream/60">
                Selected: {draftLab.rows.find((r) => r.id === selectedRowId)?.label ?? 'Row'} —
                Position {selectedPosition}
              </span>
            </div>

            <LabInterior
              labId={draftLab.id}
              previewLab={draftLab}
              hideBackButton
              heightClass="h-[520px] sm:h-[640px]"
              selectedSeatOverride={{ rowId: selectedRowId, positionNumber: selectedPosition }}
              onSeatClick={(row, pos) => {
                setSelectedRowId(row.id);
                setSelectedPosition(pos);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
