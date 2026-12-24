import React from 'react';
import type { MapRoomConfig, RoomKind } from '@/types/map';
import { isoProject, polygonPoints } from './isoMath';

interface MapRoomProps {
  room: MapRoomConfig;
  isHighlighted?: boolean;
  isSelected?: boolean;
  onSelect?: (room: MapRoomConfig) => void;
}

interface ArchitecturalMaterial {
  floor: string;
  floorAccent: string;
  wallTop: string;
  wallOuterSouth: string;
  wallOuterEast: string;
  wallInnerNorth: string;
  wallInnerWest: string;
  stroke: string;
  labelBg: string;
  labelText: string;
}

const MATERIALS: Record<RoomKind, ArchitecturalMaterial> = {
  library: {
    floor: '#243048',
    floorAccent: '#2E3D5B',
    wallTop: '#CBD5E1',
    wallOuterSouth: '#334155',
    wallOuterEast: '#1E293B',
    wallInnerNorth: '#1E293B',
    wallInnerWest: '#293548',
    stroke: '#F5B942',
    labelBg: '#0F172A',
    labelText: '#FFF8E9',
  },
  admin: {
    floor: '#273147',
    floorAccent: '#323F5C',
    wallTop: '#E2E8F0',
    wallOuterSouth: '#3B4861',
    wallOuterEast: '#253044',
    wallInnerNorth: '#1E293B',
    wallInnerWest: '#2B374E',
    stroke: '#D99B39',
    labelBg: '#0F172A',
    labelText: '#FFF8E9',
  },
  staff: {
    floor: '#2C2A44',
    floorAccent: '#383657',
    wallTop: '#E2E8F0',
    wallOuterSouth: '#3F3D5C',
    wallOuterEast: '#2A2840',
    wallInnerNorth: '#211F33',
    wallInnerWest: '#2E2C47',
    stroke: '#F5B942',
    labelBg: '#0F172A',
    labelText: '#FFF8E9',
  },
  lab: {
    floor: '#1D3342',
    floorAccent: '#244154',
    wallTop: '#CBD5E1',
    wallOuterSouth: '#2B475C',
    wallOuterEast: '#1B3040',
    wallInnerNorth: '#162734',
    wallInnerWest: '#21394A',
    stroke: '#39B98A',
    labelBg: '#0F172A',
    labelText: '#FFF8E9',
  },
  classroom: {
    floor: '#232F46',
    floorAccent: '#2C3B57',
    wallTop: '#CBD5E1',
    wallOuterSouth: '#364666',
    wallOuterEast: '#222E45',
    wallInnerNorth: '#1B2538',
    wallInnerWest: '#28354F',
    stroke: '#94A3B8',
    labelBg: '#0F172A',
    labelText: '#FFF8E9',
  },
  washroom: {
    floor: '#1E313D',
    floorAccent: '#284252',
    wallTop: '#94A3B8',
    wallOuterSouth: '#2E4654',
    wallOuterEast: '#1E2F3A',
    wallInnerNorth: '#17252E',
    wallInnerWest: '#233744',
    stroke: '#64748B',
    labelBg: '#0F172A',
    labelText: '#E2E8F0',
  },
  'bag-store': {
    floor: '#2D2A38',
    floorAccent: '#3B374A',
    wallTop: '#CBD5E1',
    wallOuterSouth: '#454057',
    wallOuterEast: '#2E2B3B',
    wallInnerNorth: '#24212E',
    wallInnerWest: '#333042',
    stroke: '#D99B39',
    labelBg: '#0F172A',
    labelText: '#FFF8E9',
  },
  editable: {
    floor: '#252E42',
    floorAccent: '#2F3A52',
    wallTop: '#94A3B8',
    wallOuterSouth: '#384561',
    wallOuterEast: '#232D42',
    wallInnerNorth: '#1B2334',
    wallInnerWest: '#29344C',
    stroke: '#94A3B8',
    labelBg: '#0F172A',
    labelText: '#E2E8F0',
  },
  'open-space': {
    floor: '#192336',
    floorAccent: '#202D45',
    wallTop: '#2D3C59',
    wallOuterSouth: '#141C2B',
    wallOuterEast: '#101622',
    wallInnerNorth: '#192336',
    wallInnerWest: '#192336',
    stroke: '#39B98A',
    labelBg: '#111827',
    labelText: '#9AE6C8',
  },
  corridor: {
    floor: '#172032',
    floorAccent: '#1E2940',
    wallTop: '#2B3A55',
    wallOuterSouth: '#121927',
    wallOuterEast: '#0E1420',
    wallInnerNorth: '#172032',
    wallInnerWest: '#172032',
    stroke: '#475569',
    labelBg: '#111827',
    labelText: '#94A3B8',
  },
  entrance: {
    floor: '#1F2D3D',
    floorAccent: '#283C52',
    wallTop: '#D99B39',
    wallOuterSouth: '#2A3A4E',
    wallOuterEast: '#1A2636',
    wallInnerNorth: '#18222E',
    wallInnerWest: '#223142',
    stroke: '#F5B942',
    labelBg: '#0F172A',
    labelText: '#F5B942',
  },
};

export const MapRoom: React.FC<MapRoomProps> = ({
  room,
  isHighlighted = false,
  isSelected = false,
  onSelect,
}) => {
  const mat = MATERIALS[room.kind];
  const { gx, gy, gw, gd, height, baseZ = 0, door } = room;
  const topZ = baseZ + height;
  const floorZ = baseZ + 2;
  const isOpen = room.kind === 'open-space' || room.kind === 'corridor' || room.kind === 'entrance';

  // Ambient shadow corners on z = 0
  const shN = isoProject(gx + 0.14, gy + 0.14, 0);
  const shE = isoProject(gx + gw + 0.14, gy + 0.14, 0);
  const shS = isoProject(gx + gw + 0.14, gy + gd + 0.14, 0);
  const shW = isoProject(gx + 0.14, gy + gd + 0.14, 0);

  // Outer perimeter at baseZ & topZ (bN is occluded by walls)
  const bE = isoProject(gx + gw, gy, baseZ);
  const bS = isoProject(gx + gw, gy + gd, baseZ);
  const bW = isoProject(gx, gy + gd, baseZ);

  const tN = isoProject(gx, gy, topZ);
  const tE = isoProject(gx + gw, gy, topZ);
  const tS = isoProject(gx + gw, gy + gd, topZ);
  const tW = isoProject(gx, gy + gd, topZ);

  // Wall thickness in grid units for 3D cutaway interior
  const wt = 0.16;
  const iTopN = isoProject(gx + wt, gy + wt, topZ);
  const iTopE = isoProject(gx + gw - wt, gy + wt, topZ);
  const iTopS = isoProject(gx + gw - wt, gy + gd - wt, topZ);
  const iTopW = isoProject(gx + wt, gy + gd - wt, topZ);

  const iFlrN = isoProject(gx + wt, gy + wt, floorZ);
  const iFlrE = isoProject(gx + gw - wt, gy + wt, floorZ);
  const iFlrS = isoProject(gx + gw - wt, gy + gd - wt, floorZ);
  const iFlrW = isoProject(gx + wt, gy + gd - wt, floorZ);

  const labelPos = isoProject(gx + gw / 2, gy + gd / 2, isOpen ? topZ + 1 : floorZ + 4);
  const activeBorder = isHighlighted ? '#F5B942' : isSelected ? '#39B98A' : mat.stroke;
  const activeWidth = isHighlighted || isSelected ? 2 : 0.9;

  // Door threshold calculation
  let doorPts: { p1: { x: number; y: number }; p2: { x: number; y: number }; hinge: { x: number; y: number }; swingEnd: { x: number; y: number } } | null = null;
  if (door && !isOpen) {
    if (door.side === 'right') {
      const cy = gy + gd * door.offset;
      const d1 = Math.max(gy + 0.25, cy - door.width / 2);
      const d2 = Math.min(gy + gd - 0.25, cy + door.width / 2);
      doorPts = {
        p1: isoProject(gx + gw - wt / 2, d1, floorZ + 1),
        p2: isoProject(gx + gw - wt / 2, d2, floorZ + 1),
        hinge: isoProject(gx + gw - wt, d1, floorZ + 1),
        swingEnd: isoProject(gx + gw - wt - door.width * 0.65, d1 + door.width * 0.5, floorZ + 1),
      };
    } else if (door.side === 'left') {
      const cy = gy + gd * door.offset;
      const d1 = Math.max(gy + 0.25, cy - door.width / 2);
      const d2 = Math.min(gy + gd - 0.25, cy + door.width / 2);
      doorPts = {
        p1: isoProject(gx + wt / 2, d1, floorZ + 1),
        p2: isoProject(gx + wt / 2, d2, floorZ + 1),
        hinge: isoProject(gx + wt, d1, floorZ + 1),
        swingEnd: isoProject(gx + wt + door.width * 0.65, d1 + door.width * 0.5, floorZ + 1),
      };
    } else if (door.side === 'bottom') {
      const cx = gx + gw * door.offset;
      const d1 = Math.max(gx + 0.25, cx - door.width / 2);
      const d2 = Math.min(gx + gw - 0.25, cx + door.width / 2);
      doorPts = {
        p1: isoProject(d1, gy + gd - wt / 2, floorZ + 1),
        p2: isoProject(d2, gy + gd - wt / 2, floorZ + 1),
        hinge: isoProject(d1, gy + gd - wt, floorZ + 1),
        swingEnd: isoProject(d1 + door.width * 0.5, gy + gd - wt - door.width * 0.65, floorZ + 1),
      };
    } else if (door.side === 'top') {
      const cx = gx + gw * door.offset;
      const d1 = Math.max(gx + 0.25, cx - door.width / 2);
      const d2 = Math.min(gx + gw - 0.25, cx + door.width / 2);
      doorPts = {
        p1: isoProject(d1, gy + wt / 2, floorZ + 1),
        p2: isoProject(d2, gy + wt / 2, floorZ + 1),
        hinge: isoProject(d1, gy + wt, floorZ + 1),
        swingEnd: isoProject(d1 + door.width * 0.5, gy + wt + door.width * 0.65, floorZ + 1),
      };
    }
  }

  return (
    <g
      className="group cursor-pointer"
      onClick={(e) => {
        if (onSelect) {
          e.stopPropagation();
          onSelect(room);
        }
      }}
    >
      {/* Subtle ambient shadow */}
      <polygon
        points={polygonPoints([shN, shE, shS, shW])}
        fill="#050811"
        fillOpacity={isOpen ? 0.25 : 0.48}
      />

      {isOpen ? (
        <>
          {/* Raised architectural floor plinth */}
          <polygon
            points={polygonPoints([tW, tS, bS, bW])}
            fill={mat.wallOuterSouth}
          />
          <polygon
            points={polygonPoints([tS, tE, bE, bS])}
            fill={mat.wallOuterEast}
          />
          <polygon
            points={polygonPoints([tN, tE, tS, tW])}
            fill={isHighlighted ? '#263856' : mat.floor}
            stroke={activeBorder}
            strokeOpacity={isHighlighted || isSelected ? 0.95 : 0.45}
            strokeWidth={activeWidth}
            strokeDasharray={room.kind === 'open-space' ? '5 4' : undefined}
          />

          {/* Subtle stone/courtyard tile lines for open areas */}
          {room.kind === 'open-space' &&
            Array.from({ length: Math.max(1, Math.floor(gw) - 1) }).map((_, i) => {
              const p1 = isoProject(gx + i + 1, gy + 0.15, topZ);
              const p2 = isoProject(gx + i + 1, gy + gd - 0.15, topZ);
              return (
                <line
                  key={`t-${i}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={mat.floorAccent}
                  strokeWidth={0.8}
                  opacity={0.55}
                />
              );
            })}

          {/* Special entrance double-door threshold graphics */}
          {room.kind === 'entrance' && (
            <g className="pointer-events-none">
              <line
                x1={isoProject(gx + 0.2, gy + gd * 0.25, topZ).x}
                y1={isoProject(gx + 0.2, gy + gd * 0.25, topZ).y}
                x2={isoProject(gx + 0.2, gy + gd * 0.75, topZ).x}
                y2={isoProject(gx + 0.2, gy + gd * 0.75, topZ).y}
                stroke="#F5B942"
                strokeWidth={3}
                strokeLinecap="round"
              />
              <polygon
                points={polygonPoints([
                  isoProject(gx - 0.35, gy + gd * 0.5, topZ),
                  isoProject(gx + 0.05, gy + gd * 0.35, topZ),
                  isoProject(gx + 0.05, gy + gd * 0.65, topZ),
                ])}
                fill="#F5B942"
              />
            </g>
          )}
        </>
      ) : (
        <>
          {/* Interior Floor */}
          <polygon
            points={polygonPoints([iFlrN, iFlrE, iFlrS, iFlrW])}
            fill={isHighlighted ? '#2C3F63' : mat.floor}
          />
          {/* Subtle floorboard / tile lines */}
          <line
            x1={isoProject(gx + gw * 0.5, gy + wt, floorZ).x}
            y1={isoProject(gx + gw * 0.5, gy + wt, floorZ).y}
            x2={isoProject(gx + gw * 0.5, gy + gd - wt, floorZ).x}
            y2={isoProject(gx + gw * 0.5, gy + gd - wt, floorZ).y}
            stroke={mat.floorAccent}
            strokeWidth={0.7}
            opacity={0.45}
          />

          {/* Interior North Wall (facing viewer) */}
          <polygon
            points={polygonPoints([iTopN, iTopE, iFlrE, iFlrN])}
            fill={mat.wallInnerNorth}
            stroke="#0B101B"
            strokeOpacity={0.35}
            strokeWidth={0.6}
          />

          {/* Interior West Wall (facing viewer) */}
          <polygon
            points={polygonPoints([iTopN, iTopW, iFlrW, iFlrN])}
            fill={mat.wallInnerWest}
            stroke="#0B101B"
            strokeOpacity={0.35}
            strokeWidth={0.6}
          />

          {/* Exterior South Wall (front face) */}
          <polygon
            points={polygonPoints([tW, tS, bS, bW])}
            fill={mat.wallOuterSouth}
            stroke={activeBorder}
            strokeOpacity={isHighlighted || isSelected ? 0.9 : 0.35}
            strokeWidth={0.8}
          />

          {/* Exterior East Wall (right face) */}
          <polygon
            points={polygonPoints([tS, tE, bE, bS])}
            fill={mat.wallOuterEast}
            stroke={activeBorder}
            strokeOpacity={isHighlighted || isSelected ? 0.9 : 0.35}
            strokeWidth={0.8}
          />

          {/* 3D Perimeter Wall Top Rim (4 continuous wall segments) */}
          {/* North wall rim */}
          <polygon
            points={polygonPoints([tN, tE, iTopE, iTopN])}
            fill={mat.wallTop}
            fillOpacity={0.92}
          />
          {/* West wall rim */}
          <polygon
            points={polygonPoints([tN, iTopN, iTopW, tW])}
            fill={mat.wallTop}
            fillOpacity={0.88}
          />
          {/* South wall rim */}
          <polygon
            points={polygonPoints([iTopW, iTopS, tS, tW])}
            fill={mat.wallTop}
            fillOpacity={0.95}
          />
          {/* East wall rim */}
          <polygon
            points={polygonPoints([iTopE, tE, tS, iTopS])}
            fill={mat.wallTop}
            fillOpacity={0.84}
          />

          {/* Outer Perimeter Crisp Edge */}
          <polygon
            points={polygonPoints([tN, tE, tS, tW])}
            fill="none"
            stroke={activeBorder}
            strokeOpacity={isHighlighted || isSelected ? 1 : 0.55}
            strokeWidth={activeWidth}
            strokeDasharray={room.isEditableName ? '4 3' : undefined}
          />

          {/* Hover subtle overlay + reliable full-room click hit area */}
          <polygon
            points={polygonPoints([tN, tE, tS, tW])}
            fill="#F5B942"
            pointerEvents="all"
            className="opacity-0 transition-opacity duration-150 group-hover:opacity-10"
          />

          {/* Door Threshold & Swing Arc */}
          {doorPts && (
            <g className="pointer-events-none">
              <line
                x1={doorPts.p1.x}
                y1={doorPts.p1.y}
                x2={doorPts.p2.x}
                y2={doorPts.p2.y}
                stroke="#F5B942"
                strokeWidth={3.5}
                strokeLinecap="round"
              />
              <line
                x1={doorPts.hinge.x}
                y1={doorPts.hinge.y}
                x2={doorPts.swingEnd.x}
                y2={doorPts.swingEnd.y}
                stroke="#F5B942"
                strokeOpacity={0.7}
                strokeWidth={1.3}
              />
            </g>
          )}
        </>
      )}

      {/* Clean Architectural Room Label */}
      {room.shortLabel && (
        <g transform={`translate(${labelPos.x}, ${labelPos.y})`} className="pointer-events-none select-none">
          <rect
            x={-(room.shortLabel.length * 3.1 + 8)}
            y={-8.5}
            width={room.shortLabel.length * 6.2 + 16}
            height={17}
            rx={4.5}
            fill={mat.labelBg}
            fillOpacity={0.92}
            stroke={isHighlighted ? '#F5B942' : isSelected ? '#39B98A' : '#FFF8E9'}
            strokeOpacity={isHighlighted || isSelected ? 0.95 : 0.22}
            strokeWidth={isHighlighted || isSelected ? 1.2 : 0.8}
          />
          <text
            x={0}
            y={3.2}
            textAnchor="middle"
            fontSize={8.8}
            fontWeight={600}
            fontFamily="Space Grotesk, Inter, sans-serif"
            fill={isHighlighted ? '#F5B942' : mat.labelText}
          >
            {room.shortLabel}
          </text>
        </g>
      )}
    </g>
  );
};
