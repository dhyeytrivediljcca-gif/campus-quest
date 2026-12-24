import React from 'react';
import { LabClueMarker } from './LabClueMarker';

interface LabDeskProps {
  x: number;
  y: number;
  width: number;
  height: number;
  positionNumber: number;
  chairSide?: 'left' | 'right';
  isClue?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
}

export const LabDesk: React.FC<LabDeskProps> = ({
  x,
  y,
  width,
  height,
  positionNumber,
  chairSide = 'left',
  isClue = false,
  isSelected = false,
  onSelect,
}) => {
  const chairW = 14;
  const chairH = 20;
  const chairX = chairSide === 'left' ? x - chairW - 5 : x + width + 5;
  const chairY = y + (height - chairH) / 2;

  const deskBorder = isClue ? '#F5B942' : isSelected ? '#39B98A' : '#64748B';
  const deskFill = isClue ? '#332C1D' : isSelected ? '#1E3A34' : '#253147';
  const deskDepth = isClue ? '#241E12' : '#172030';

  // Monitor sits toward the desk's outer/wall edge; keyboard faces the chair side
  const monitorX = chairSide === 'left' ? x + width - 11 : x + 5;
  const keyboardX = chairSide === 'left' ? x + width - 20 : x + 14;
  const badgeX = chairSide === 'left' ? x + 5 : x + width - 27;

  return (
    <g
      className="group cursor-pointer"
      onClick={(e) => {
        if (onSelect) {
          e.stopPropagation();
          onSelect();
        }
      }}
    >
      {/* Subtle drop shadow */}
      <rect
        x={chairX + 2}
        y={chairY + 3}
        width={chairW}
        height={chairH}
        rx={4.5}
        fill="#060911"
        fillOpacity={0.45}
      />
      <rect
        x={x + 2}
        y={y + 3}
        width={width}
        height={height}
        rx={4.5}
        fill="#060911"
        fillOpacity={0.5}
      />

      {/* Ergonomic Chair */}
      <rect
        x={chairX}
        y={chairY}
        width={chairW}
        height={chairH}
        rx={4.5}
        fill={isClue ? '#473B21' : '#1E293B'}
        stroke={isClue ? '#D99B39' : '#475569'}
        strokeWidth={1.1}
      />
      <rect
        x={chairSide === 'left' ? chairX + 1.5 : chairX + chairW - 5}
        y={chairY + 3}
        width={3.5}
        height={chairH - 6}
        rx={1.5}
        fill={isClue ? '#F5B942' : '#64748B'}
        fillOpacity={0.75}
      />

      {/* 3D Desk Extruded Base */}
      <rect x={x} y={y + 3} width={width} height={height} rx={4.5} fill={deskDepth} />

      {/* Desk Top Surface */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={4.5}
        fill={deskFill}
        stroke={deskBorder}
        strokeWidth={isClue || isSelected ? 1.8 : 1.05}
      />

      {/* Hover highlight */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={4.5}
        fill="#F5B942"
        pointerEvents="all"
        className="opacity-0 transition-opacity duration-150 group-hover:opacity-10"
      />

      {/* Monitor & Keyboard */}
      <rect
        x={monitorX}
        y={y + 6}
        width={6}
        height={height - 12}
        rx={1.5}
        fill="#0B101B"
        stroke={isClue ? '#F5B942' : '#39B98A'}
        strokeOpacity={0.7}
        strokeWidth={1}
      />
      <rect
        x={keyboardX}
        y={y + height * 0.28}
        width={5.5}
        height={height * 0.44}
        rx={1}
        fill="#0F172A"
        stroke="#64748B"
        strokeOpacity={0.6}
        strokeWidth={0.7}
      />

      {/* Position Number Badge */}
      <rect
        x={badgeX}
        y={y + height / 2 - 8.5}
        width={22}
        height={17}
        rx={4}
        fill="#0B101B"
        fillOpacity={0.92}
        stroke={isClue ? '#F5B942' : '#FFF8E9'}
        strokeOpacity={isClue ? 0.9 : 0.22}
        strokeWidth={0.8}
      />
      <text
        x={badgeX + 11}
        y={y + height / 2 + 3.2}
        textAnchor="middle"
        fontSize={9.5}
        fontWeight={700}
        fontFamily="Space Grotesk, Inter, sans-serif"
        fill={isClue ? '#F5B942' : '#FFF8E9'}
      >
        {positionNumber}
      </text>

      {isClue && (
        <LabClueMarker
          x={chairSide === 'left' ? x + width - 3 : x + 3}
          y={y + 4}
        />
      )}
    </g>
  );
};
