import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronRight,
  Compass,
  Info,
  KeyRound,
  MapPin,
  Monitor,
  Sparkles,
} from 'lucide-react';
import { MapControls } from '@/components/map/MapControls';
import { getLabConfig, LAB_UPDATED_EVENT } from '@/services/labStorage';
import type { LabConfig, LabId, LabRowConfig } from '@/types/lab';
import { getLabViewBox, LabRoomLayout } from './LabRoomLayout';

interface LabInteriorProps {
  labId: LabId;
  previewLab?: LabConfig;
  onBackToMap?: () => void;
  heightClass?: string;
  hideBackButton?: boolean;
  onSeatClick?: (row: LabRowConfig, positionNumber: number) => void;
  selectedSeatOverride?: { rowId: string; positionNumber: number } | null;
}

export const LabInterior: React.FC<LabInteriorProps> = ({
  labId,
  previewLab,
  onBackToMap,
  heightClass = 'h-[76svh] min-h-[460px] max-h-[680px] sm:h-[640px]',
  hideBackButton = false,
  onSeatClick,
  selectedSeatOverride = null,
}) => {
  const [lab, setLab] = useState<LabConfig>(() => previewLab ?? getLabConfig(labId));
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedSeat, setSelectedSeat] = useState<{
    row: LabRowConfig;
    positionNumber: number;
  } | null>(null);

  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDistRef = useRef<number | null>(null);
  const movedRef = useRef(false);

  useEffect(() => {
    if (previewLab) {
      setLab(previewLab);
      return;
    }
    setLab(getLabConfig(labId));
    const onUpdated = () => setLab(getLabConfig(labId));
    window.addEventListener(LAB_UPDATED_EVENT, onUpdated);
    window.addEventListener('storage', onUpdated);
    return () => {
      window.removeEventListener(LAB_UPDATED_EVENT, onUpdated);
      window.removeEventListener('storage', onUpdated);
    };
  }, [labId, previewLab]);

  const vb = getLabViewBox(lab);
  const activeClue =
    lab.cluePlacement && lab.cluePlacement.status === 'active' ? lab.cluePlacement : null;
  const clueRow = activeClue ? lab.rows.find((r) => r.id === activeClue.rowId) : null;

  const handleZoomIn = () => setZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.65, Number((z - 0.2).toFixed(2))));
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
      setZoom((z) => Math.min(2.4, Math.max(0.65, Number((z * ratio).toFixed(2)))));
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

  const handleSelectSeat = (row: LabRowConfig, positionNumber: number) => {
    setSelectedSeat({ row, positionNumber });
    onSeatClick?.(row, positionNumber);
  };

  const effectiveSelected =
    selectedSeatOverride ??
    (selectedSeat
      ? { rowId: selectedSeat.row.id, positionNumber: selectedSeat.positionNumber }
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
      {/* Dedicated Top Header Bar (No overlap over map!) */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b border-cream/10 bg-navy-900/95 px-3.5 py-2.5">
        <div className="min-w-0">
          <nav
            aria-label="Lab breadcrumb"
            className="flex flex-wrap items-center gap-1 text-[11px] font-heading font-medium text-cream/60"
          >
            <span className="inline-flex items-center gap-1 text-gold">
              <Compass className="h-3 w-3" />
              Campus Map
            </span>
            <ChevronRight className="h-3 w-3" />
            <span>{lab.floorLabel}</span>
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-cream">{lab.name}</span>
          </nav>

          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-sm sm:text-base font-bold text-cream">
              {lab.name} — Interior Floor Plan
            </h3>
            <span className="rounded-full border border-emerald/35 bg-emerald/10 px-2.5 py-0.5 text-[11px] font-heading font-semibold text-emerald">
              {lab.rows.reduce((sum, r) => sum + r.seatCount, 0)} Computers
            </span>
            {activeClue && clueRow && (
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/15 px-2.5 py-0.5 text-[11px] font-heading font-semibold text-gold">
                <Sparkles className="h-3 w-3" />
                Clue: {clueRow.label} — Pos {activeClue.positionNumber}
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

      {/* Dedicated Unobstructed Lab Map Canvas */}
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
          viewBox={`0 0 ${vb.width} ${vb.height}`}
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
            <radialGradient id="labInteriorBg" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#1B253B" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#080C15" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect width={vb.width} height={vb.height} fill="url(#labInteriorBg)" />

          <g
            transform={`translate(${vb.width / 2 + pan.x}, ${vb.height / 2 + pan.y}) scale(${zoom}) translate(${-vb.width / 2}, ${-vb.height / 2})`}
          >
            <LabRoomLayout
              lab={lab}
              showClue
              selectedSeat={effectiveSelected}
              onSelectSeat={handleSelectSeat}
            />
          </g>
        </svg>
      </div>

      {/* Dedicated Bottom Clue / Selection Footer (No overlap over map!) */}
      <div className="shrink-0 flex flex-col gap-2 border-t border-cream/10 bg-navy-900/95 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        {selectedSeat ? (
          <div className="flex flex-1 items-start justify-between gap-3">
            <div className="text-xs">
              <div className="flex items-center gap-1.5 font-heading font-semibold text-emerald">
                <Monitor className="h-3.5 w-3.5" />
                <span>
                  {lab.name} • {selectedSeat.row.label} — Position {selectedSeat.positionNumber}
                </span>
              </div>
              {activeClue &&
              activeClue.rowId === selectedSeat.row.id &&
              activeClue.positionNumber === selectedSeat.positionNumber ? (
                <p className="mt-0.5 text-cream/85">
                  <strong className="text-gold">Clue Spot:</strong>{' '}
                  {activeClue.note ||
                    `Check ${selectedSeat.row.label}, Position ${selectedSeat.positionNumber} physically for the paper chit.`}
                </p>
              ) : (
                <p className="mt-0.5 text-cream/70">
                  Workstation {selectedSeat.positionNumber} in {selectedSeat.row.label}.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedSeat(null)}
              className="min-h-[38px] rounded-lg px-2.5 py-1 text-xs text-cream/65 hover:bg-navy-700 hover:text-cream shrink-0"
            >
              Clear
            </button>
          </div>
        ) : activeClue && clueRow ? (
          <div className="flex items-center gap-2 text-xs">
            <KeyRound className="h-4 w-4 shrink-0 text-gold" />
            <span>
              <strong className="font-heading text-gold">
                {clueRow.label} — Position {activeClue.positionNumber}:
              </strong>{' '}
              <span className="text-cream/80">
                Physically inspect this workstation for the hidden paper chit.
              </span>
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[11px] text-cream/70">
            <MapPin className="h-3.5 w-3.5 text-emerald" />
            <span>Tap any workstation desk to inspect its row &amp; seat number.</span>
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
