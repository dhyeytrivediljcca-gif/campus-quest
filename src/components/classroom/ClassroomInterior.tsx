import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Armchair,
  ArrowLeft,
  ChevronRight,
  Compass,
  Info,
  KeyRound,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { MapControls } from '@/components/map/MapControls';
import {
  CLASSROOM_UPDATED_EVENT,
  formatBenchId,
  getClassroomConfig,
} from '@/services/classroomStorage';
import type { ClassroomConfig, ClassroomId, ClassroomRowConfig } from '@/types/classroom';
import { CLASSROOM_VIEWBOX, ClassroomRoom } from './ClassroomRoom';

interface ClassroomInteriorProps {
  classroomId: ClassroomId;
  previewClassroom?: ClassroomConfig;
  onBackToMap?: () => void;
  heightClass?: string;
  hideBackButton?: boolean;
  onBenchClick?: (row: ClassroomRowConfig, benchNumber: number) => void;
  selectedBenchOverride?: { rowNumber: number; benchNumber: number } | null;
}

export const ClassroomInterior: React.FC<ClassroomInteriorProps> = ({
  classroomId,
  previewClassroom,
  onBackToMap,
  heightClass = 'h-[76svh] min-h-[460px] max-h-[680px] sm:h-[640px]',
  hideBackButton = false,
  onBenchClick,
  selectedBenchOverride = null,
}) => {
  const [classroom, setClassroom] = useState<ClassroomConfig>(
    () => previewClassroom ?? getClassroomConfig(classroomId)
  );
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedBench, setSelectedBench] = useState<{
    row: ClassroomRowConfig;
    benchNumber: number;
  } | null>(null);

  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDistRef = useRef<number | null>(null);
  const movedRef = useRef(false);

  useEffect(() => {
    if (previewClassroom) {
      setClassroom(previewClassroom);
      return;
    }
    setClassroom(getClassroomConfig(classroomId));
    const onUpdated = () => setClassroom(getClassroomConfig(classroomId));
    window.addEventListener(CLASSROOM_UPDATED_EVENT, onUpdated);
    window.addEventListener('storage', onUpdated);
    return () => {
      window.removeEventListener(CLASSROOM_UPDATED_EVENT, onUpdated);
      window.removeEventListener('storage', onUpdated);
    };
  }, [classroomId, previewClassroom]);

  const activeClue =
    classroom.cluePlacement && classroom.cluePlacement.status === 'active'
      ? classroom.cluePlacement
      : null;

  const totalBenches = classroom.rows.reduce((sum, r) => sum + r.benchCount, 0);

  const handleZoomIn = () => setZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.7, Number((z - 0.2).toFixed(2))));
  const handleFitToScreen = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      setIsDragging(false);
      return;
    }
    setIsDragging(true);
    movedRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pointersRef.current.size === 2 && pinchDistRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const nextDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const ratio = nextDist / pinchDistRef.current;
      pinchDistRef.current = nextDist;
      setZoom((z) => Math.min(2.4, Math.max(0.7, Number((z * ratio).toFixed(2)))));
      return;
    }
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      if (!movedRef.current) {
        movedRef.current = true;
        try {
          (e.currentTarget as Element).setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }
      setPan({
        x: dragStartRef.current.panX + dx,
        y: dragStartRef.current.panY + dy,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchDistRef.current = null;
    if (isDragging) {
      setIsDragging(false);
      dragStartRef.current = null;
      try {
        (e.currentTarget as Element).releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const handleSelectBench = (row: ClassroomRowConfig, benchNumber: number) => {
    setSelectedBench({ row, benchNumber });
    onBenchClick?.(row, benchNumber);
  };

  const effectiveSelected =
    selectedBenchOverride ??
    (selectedBench
      ? { rowNumber: selectedBench.row.rowNumber, benchNumber: selectedBench.benchNumber }
      : null);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.25 }}
      className={`flex flex-col overflow-hidden rounded-2xl border border-cream/15 bg-navy-950 shadow-card-elevated ${
        isExpanded ? 'fixed inset-3 z-50 h-auto' : heightClass
      }`}
    >
      {/* Dedicated Top Header Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b border-cream/10 bg-navy-900/95 px-3.5 py-2.5">
        <div className="min-w-0">
          <nav
            aria-label="Classroom breadcrumb"
            className="flex flex-wrap items-center gap-1 text-[11px] font-heading font-medium text-cream/60"
          >
            <span className="inline-flex items-center gap-1 text-gold">
              <Compass className="h-3 w-3" />
              Campus Map
            </span>
            <ChevronRight className="h-3 w-3" />
            <span>{classroom.floorLabel}</span>
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-cream">{classroom.name}</span>
          </nav>

          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-sm sm:text-base font-bold text-cream">
              {classroom.name} — 3D Interior Layout
            </h3>
            <span className="rounded-full border border-emerald/35 bg-emerald/10 px-2.5 py-0.5 text-[11px] font-heading font-semibold text-emerald">
              {classroom.rows.length} Rows • {totalBenches} Benches
            </span>
            {activeClue && (
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/15 px-2.5 py-0.5 text-[11px] font-heading font-semibold text-gold">
                <Sparkles className="h-3 w-3" />
                Clue: Row {activeClue.rowNumber} — Bench {activeClue.benchNumber} (
                {activeClue.uniqueCode})
              </span>
            )}
          </div>
        </div>

        {!hideBackButton && onBackToMap && (
          <button
            type="button"
            onClick={onBackToMap}
            className="quest-btn-secondary min-h-[40px] py-1.5 px-3 text-xs shrink-0 w-full sm:w-auto"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-gold" />
            Back to Campus Map
          </button>
        )}
      </div>

      {/* Unobstructed 2.5D Isometric Classroom Canvas */}
      <div className="relative flex-1 min-h-0">
        <div className="absolute right-2.5 top-1/2 z-20 -translate-y-1/2">
          <MapControls
            zoom={zoom}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onFitToScreen={handleFitToScreen}
            onReset={handleFitToScreen}
            onToggleFullscreen={() => setIsExpanded((v) => !v)}
            isFullscreen={isExpanded}
          />
        </div>

        <svg
          viewBox={`0 0 ${CLASSROOM_VIEWBOX.width} ${CLASSROOM_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMid meet"
          className={`h-full w-full touch-none select-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <defs>
            <radialGradient id="classAmbient" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#1B253B" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#080C15" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect
            width={CLASSROOM_VIEWBOX.width}
            height={CLASSROOM_VIEWBOX.height}
            fill="url(#classAmbient)"
          />

          <g
            transform={`translate(${CLASSROOM_VIEWBOX.width / 2 + pan.x}, ${
              CLASSROOM_VIEWBOX.height / 2 + pan.y
            }) scale(${zoom}) translate(${-CLASSROOM_VIEWBOX.width / 2}, ${
              -CLASSROOM_VIEWBOX.height / 2
            })`}
          >
            <ClassroomRoom
              classroom={classroom}
              showClue
              selectedBench={effectiveSelected}
              onSelectBench={handleSelectBench}
            />
          </g>
        </svg>
      </div>

      {/* Dedicated Bottom Classroom Info / Clue Footer */}
      <div className="shrink-0 flex flex-col gap-2 border-t border-cream/10 bg-navy-900/95 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        {selectedBench ? (
          <div className="flex flex-1 items-start justify-between gap-3">
            <div className="text-xs">
              <div className="flex items-center gap-1.5 font-heading font-semibold text-emerald">
                <Armchair className="h-3.5 w-3.5" />
                <span>
                  {classroom.name} • {selectedBench.row.label} — Bench {selectedBench.benchNumber} (
                  {formatBenchId(selectedBench.row.rowNumber, selectedBench.benchNumber)})
                </span>
              </div>
              {activeClue &&
              activeClue.rowNumber === selectedBench.row.rowNumber &&
              activeClue.benchNumber === selectedBench.benchNumber ? (
                <p className="mt-0.5 text-cream/85">
                  <strong className="text-gold">Clue Location Guide:</strong>{' '}
                  {activeClue.note ||
                    `Visit Row ${selectedBench.row.rowNumber} — Bench ${selectedBench.benchNumber} inside ${classroom.name} to find the physical paper chit.`}
                </p>
              ) : (
                <p className="mt-0.5 text-cream/70">
                  Bench {selectedBench.benchNumber} in {selectedBench.row.label}.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedBench(null)}
              className="min-h-[38px] rounded-lg px-2.5 py-1 text-xs text-cream/65 hover:bg-navy-700 hover:text-cream shrink-0"
            >
              Clear
            </button>
          </div>
        ) : activeClue ? (
          <div className="flex items-center gap-2 text-xs">
            <KeyRound className="h-4 w-4 shrink-0 text-gold" />
            <span>
              <strong className="font-heading text-gold">
                Row {activeClue.rowNumber} — Bench {activeClue.benchNumber} ({activeClue.uniqueCode}):
              </strong>{' '}
              <span className="text-cream/80">
                Physically inspect this bench for the hidden paper chit, then enter the code in the
                Game screen.
              </span>
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[11px] text-cream/70">
            <MapPin className="h-3.5 w-3.5 text-emerald" />
            <span>Tap any bench (R1-B1 to R4-B12) to inspect its row &amp; bench ID.</span>
          </div>
        )}

        <div className="hidden lg:flex items-center gap-1.5 text-[10px] text-cream/55 shrink-0">
          <Info className="h-3 w-3 text-gold/80" />
          <span>Drag to pan • Pinch/buttons to zoom</span>
        </div>
      </div>
    </motion.div>
  );
};
