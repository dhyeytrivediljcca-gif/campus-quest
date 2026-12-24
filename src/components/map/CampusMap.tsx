import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass, Info, MapPin } from 'lucide-react';
import { groundFloorMap } from '@/data/maps/groundFloor';
import { firstFloorMap } from '@/data/maps/firstFloor';
import { findConnectionForStaircase } from '@/data/maps/staircaseConnections';
import { ClassroomInterior } from '@/components/classroom/ClassroomInterior';
import { LabInterior } from '@/components/lab/LabInterior';
import type { ClassroomId } from '@/types/classroom';
import type { FloorId } from '@/types/game';
import type { LabId } from '@/types/lab';
import type { MapCheckpointPin, MapRoomConfig, MapStaircaseConfig } from '@/types/map';
import { FirstFloorMap } from './FirstFloorMap';
import { FloorSelector } from './FloorSelector';
import { GroundFloorMap } from './GroundFloorMap';
import { MapControls } from './MapControls';
import { RoomInfoPanel, type SelectedPanelData } from './RoomInfoPanel';
import { svgToGrid } from './isoMath';

interface CampusMapProps {
  initialFloor?: FloorId;
  pins?: MapCheckpointPin[];
  highlightedRoomId?: string;
  heightClass?: string;
  /** Admin coordinate picker mode: clicking the map returns logical grid (gx, gy) */
  pickerMode?: boolean;
  onPickCoordinate?: (coords: { gx: number; gy: number; floor: FloorId; roomId?: string }) => void;
}

export const CampusMap: React.FC<CampusMapProps> = ({
  initialFloor = 'ground',
  pins = [],
  highlightedRoomId,
  heightClass = 'h-[72svh] min-h-[430px] max-h-[640px] sm:h-[560px]',
  pickerMode = false,
  onPickCoordinate,
}) => {
  const [activeFloor, setActiveFloor] = useState<FloorId>(initialFloor);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedStaircaseId, setSelectedStaircaseId] = useState<string | null>(null);
  const [highlightedStaircaseId, setHighlightedStaircaseId] = useState<string | null>(null);
  const [panelData, setPanelData] = useState<SelectedPanelData | null>(null);
  const [activeLabId, setActiveLabId] = useState<LabId | null>(null);
  const [activeClassroomId, setActiveClassroomId] = useState<ClassroomId | null>(null);

  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pinchDistRef = useRef<number | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const movedRef = useRef(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const floorConfig = activeFloor === 'ground' ? groundFloorMap : firstFloorMap;
  const vbWidth = floorConfig.viewBox.width;
  const vbHeight = floorConfig.viewBox.height;

  const floorPins = useMemo(
    () => pins.filter((p) => p.floor === activeFloor),
    [pins, activeFloor]
  );

  const hasActivePinOnFloor = useMemo(
    () => ({
      ground: pins.some(
        (p) => p.floor === 'ground' && (p.state === 'active' || p.state === 'preview')
      ),
      first: pins.some(
        (p) => p.floor === 'first' && (p.state === 'active' || p.state === 'preview')
      ),
    }),
    [pins]
  );

  const handleZoomIn = () => setZoom((z) => Math.min(2.5, Number((z + 0.2).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.7, Number((z - 0.2).toFixed(2))));
  const handleFitToScreen = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleSwitchFloor = (targetFloor: FloorId, highlightStairId?: string) => {
    setActiveFloor(targetFloor);
    setSelectedRoomId(null);
    setSelectedStaircaseId(highlightStairId ?? null);
    setHighlightedStaircaseId(highlightStairId ?? null);

    if (highlightStairId) {
      const targetConfig = targetFloor === 'ground' ? groundFloorMap : firstFloorMap;
      const stair = targetConfig.staircases.find((s) => s.id === highlightStairId);
      const link = stair ? findConnectionForStaircase(stair.id) : null;
      if (stair && link) {
        const isOrigin = link.role === 'origin';
        setPanelData({
          type: 'staircase',
          title: isOrigin ? link.connection.fromPanelTitle : link.connection.toPanelTitle,
          floorName: targetConfig.title,
          description: isOrigin
            ? link.connection.fromPanelSubtitle
            : link.connection.toPanelSubtitle,
          targetFloor: isOrigin ? link.connection.toFloor : link.connection.fromFloor,
          actionLabel: isOrigin
            ? link.connection.fromActionLabel
            : link.connection.toActionLabel,
          direction: isOrigin ? 'up' : 'down',
        });
      }
    } else {
      // Preserve orientation & zoom/pan, just highlight main stairwell briefly when switching
      const defaultStair =
        targetFloor === 'ground' ? 'gf-main-staircase' : 'ff-main-arrival';
      setHighlightedStaircaseId(defaultStair);
      setPanelData(null);
    }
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
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Pinch zoom on touch screens
    if (pointersRef.current.size === 2 && pinchDistRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const nextDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const ratio = nextDist / pinchDistRef.current;
      pinchDistRef.current = nextDist;
      setZoom((z) => Math.min(2.5, Math.max(0.7, Number((z * ratio).toFixed(2)))));
      movedRef.current = true;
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
    if (pointersRef.current.size < 2) {
      pinchDistRef.current = null;
    }

    if (isDragging) {
      setIsDragging(false);
      dragStartRef.current = null;
      try {
        (e.currentTarget as Element).releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }

    if (pickerMode && onPickCoordinate && !movedRef.current && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const viewX = ((e.clientX - rect.left) / rect.width) * vbWidth;
      const viewY = ((e.clientY - rect.top) / rect.height) * vbHeight;
      const svgX = (viewX - vbWidth / 2 - pan.x) / zoom + vbWidth / 2;
      const svgY = (viewY - vbHeight / 2 - pan.y) / zoom + vbHeight / 2;
      const { gx, gy } = svgToGrid(svgX, svgY);
      onPickCoordinate({ gx, gy, floor: activeFloor });
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    if (e.ctrlKey || Math.abs(e.deltaY) > 0) {
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setZoom((z) => Math.min(2.5, Math.max(0.7, Number((z + delta).toFixed(2)))));
    }
  };

  const handleSelectRoom = (room: MapRoomConfig) => {
    if (pickerMode && onPickCoordinate) {
      onPickCoordinate({
        gx: room.markerGrid?.gx ?? Number((room.gx + room.gw / 2).toFixed(2)),
        gy: room.markerGrid?.gy ?? Number((room.gy + room.gd / 2).toFixed(2)),
        floor: activeFloor,
        roomId: room.id,
      });
      return;
    }

    setSelectedRoomId(room.id);
    setSelectedStaircaseId(null);
    setHighlightedStaircaseId(null);

    // Open dedicated interactive Lab or Classroom interior view directly on click
    if (room.labId) {
      setPanelData(null);
      setActiveLabId(room.labId);
      return;
    }
    if (room.classroomId) {
      setPanelData(null);
      setActiveClassroomId(room.classroomId);
      return;
    }

    setPanelData({
      type: 'room',
      name: room.name,
      floorName: floorConfig.title,
      category: room.category,
      description: room.description,
      isEditable: room.isEditableName,
      labId: room.labId,
      classroomId: room.classroomId,
    });
  };

  const handleSelectStaircase = (stair: MapStaircaseConfig) => {
    setSelectedRoomId(null);
    setSelectedStaircaseId(stair.id);
    setHighlightedStaircaseId(stair.id);

    const link = findConnectionForStaircase(stair.id);
    if (link) {
      const isOrigin = link.role === 'origin';
      setPanelData({
        type: 'staircase',
        title: isOrigin ? link.connection.fromPanelTitle : link.connection.toPanelTitle,
        floorName: floorConfig.title,
        description: isOrigin
          ? link.connection.fromPanelSubtitle
          : link.connection.toPanelSubtitle,
        targetFloor: isOrigin ? link.connection.toFloor : link.connection.fromFloor,
        actionLabel: isOrigin
          ? link.connection.fromActionLabel
          : link.connection.toActionLabel,
        direction: isOrigin ? 'up' : 'down',
      });
      return;
    }

    setPanelData({
      type: 'staircase',
      title: stair.name,
      floorName: floorConfig.title,
      description: stair.description,
    });
  };

  const handleSelectPin = (pin: MapCheckpointPin) => {
    setSelectedRoomId(pin.roomId ?? null);
    setSelectedStaircaseId(null);
    const matchedRoom = floorConfig.rooms.find(
      (r) => r.id === pin.roomId || (pin.roomId && r.legacyIds?.includes(pin.roomId))
    );
    setPanelData({
      type: 'checkpoint',
      name: pin.label,
      floorName: floorConfig.title,
      stateLabel:
        pin.state === 'completed'
          ? 'Completed'
          : pin.state === 'active'
            ? 'Active Target'
            : pin.state === 'locked'
              ? 'Locked'
              : 'Preview',
      description: pin.description || 'Verified campus checkpoint location.',
      labId: matchedRoom?.labId,
      classroomId: matchedRoom?.classroomId,
    });
  };

  if (activeLabId && !pickerMode) {
    return (
      <LabInterior
        labId={activeLabId}
        heightClass={heightClass}
        onBackToMap={() => setActiveLabId(null)}
      />
    );
  }

  if (activeClassroomId && !pickerMode) {
    return (
      <ClassroomInterior
        classroomId={activeClassroomId}
        heightClass={heightClass}
        onBackToMap={() => setActiveClassroomId(null)}
      />
    );
  }

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-cream/15 bg-navy-950 shadow-card-elevated ${
        isExpanded ? 'fixed inset-2 sm:inset-3 z-50 h-auto max-h-none' : heightClass
      }`}
    >
      {/* Dedicated Top Header Bar (Overlap-free on 320px+ phones) */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-cream/10 bg-navy-900/95 px-3 py-2 sm:px-3.5 sm:py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Compass className="h-4 w-4 shrink-0 text-gold" />
            <h3 className="truncate text-xs sm:text-sm font-heading font-semibold text-cream">
              {floorConfig.title} — LJCCA
            </h3>
          </div>
          <p className="hidden lg:block mt-0.5 text-[11px] text-cream/60">{floorConfig.subtitle}</p>
        </div>

        <FloorSelector
          activeFloor={activeFloor}
          onChange={(f) => handleSwitchFloor(f)}
          hasActivePinOnFloor={hasActivePinOnFloor}
        />
      </div>

      {/* Dedicated Unobstructed 3D SVG Viewport */}
      <div className="relative flex-1 min-h-0">
        <div className="absolute right-2 sm:right-3 top-1/2 z-20 -translate-y-1/2">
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
          ref={svgRef}
          viewBox={`0 0 ${vbWidth} ${vbHeight}`}
          preserveAspectRatio="xMidYMid meet"
          className={`h-full w-full touch-none select-none ${
            pickerMode ? 'cursor-crosshair' : isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
        >
          <defs>
            <radialGradient id="archMapAmbient" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#1B263B" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#090D16" stopOpacity="1" />
            </radialGradient>
          </defs>

          <rect width={vbWidth} height={vbHeight} fill="url(#archMapAmbient)" />

          <g
            transform={`translate(${vbWidth / 2 + pan.x}, ${vbHeight / 2 + pan.y}) scale(${zoom}) translate(${-vbWidth / 2}, ${-vbHeight / 2})`}
          >
            <AnimatePresence mode="wait">
              {activeFloor === 'ground' ? (
                <motion.g
                  key="ground-floor"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22 }}
                >
                  <GroundFloorMap
                    pins={floorPins}
                    highlightedRoomId={highlightedRoomId}
                    selectedRoomId={selectedRoomId}
                    highlightedStaircaseId={highlightedStaircaseId}
                    selectedStaircaseId={selectedStaircaseId}
                    onSelectRoom={handleSelectRoom}
                    onSelectStaircase={handleSelectStaircase}
                    onSelectPin={handleSelectPin}
                  />
                </motion.g>
              ) : (
                <motion.g
                  key="first-floor"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.22 }}
                >
                  <FirstFloorMap
                    pins={floorPins}
                    highlightedRoomId={highlightedRoomId}
                    selectedRoomId={selectedRoomId}
                    highlightedStaircaseId={highlightedStaircaseId}
                    selectedStaircaseId={selectedStaircaseId}
                    onSelectRoom={handleSelectRoom}
                    onSelectStaircase={handleSelectStaircase}
                    onSelectPin={handleSelectPin}
                  />
                </motion.g>
              )}
            </AnimatePresence>
          </g>
        </svg>
      </div>

      {/* Dedicated Bottom Sheet / Legend Bar (Never overlaps map rooms!) */}
      <div className="shrink-0 border-t border-cream/10 bg-navy-900/95 px-3 py-2 sm:px-3.5 sm:py-2.5">
        {panelData ? (
          <RoomInfoPanel
            data={panelData}
            onSwitchFloor={(targetFloor) => {
              const targetStair =
                targetFloor === 'first' ? 'ff-main-arrival' : 'gf-main-staircase';
              handleSwitchFloor(targetFloor, targetStair);
            }}
            onEnterLab={(labId) => setActiveLabId(labId)}
            onEnterClassroom={(classroomId) => setActiveClassroomId(classroomId)}
            onClose={() => {
              setPanelData(null);
              setSelectedRoomId(null);
              setSelectedStaircaseId(null);
            }}
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-cream/75">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-gold" /> Active
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald" /> Done
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-emerald" />
                {pickerMode
                  ? 'Tap any room to place checkpoint'
                  : 'Pinch/zoom • Tap room or stairs'}
              </span>
            </div>

            <div className="hidden xl:flex items-center gap-1.5 text-[10px] text-cream/55">
              <Info className="h-3 w-3 shrink-0 text-gold/80" />
              <span>{floorConfig.disclaimer}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
