import React from 'react';
import type { LabRowConfig } from '@/types/lab';
import { getRowPositionNumbers } from '@/services/labStorage';
import { LabDesk } from './LabDesk';

interface LabRowProps {
  row: LabRowConfig;
  x: number;
  startY: number;
  deskWidth: number;
  deskHeight: number;
  deskGap: number;
  cluePositionNumber?: number | null;
  selectedPosition?: number | null;
  onSelectPosition?: (row: LabRowConfig, positionNumber: number) => void;
}

export const LabRow: React.FC<LabRowProps> = ({
  row,
  x,
  startY,
  deskWidth,
  deskHeight,
  deskGap,
  cluePositionNumber = null,
  selectedPosition = null,
  onSelectPosition,
}) => {
  const positions = getRowPositionNumbers(row);
  const isDoubleSided = row.doubleSided !== false && positions.length > 1;
  const hasClueInRow = cluePositionNumber !== null;

  // Walking aisle sits in the MIDDLE between the two parallel computer lines:
  // [Left Desk (52)] [Left Chair (19)] <-- Walking Aisle (46) --> [Right Chair (19)] [Right Desk (52)]
  const chairAllowance = 19; // 14px chair + 5px gap
  const centerAisleWidth = 46;
  const rightDeskOffset = deskWidth + chairAllowance + centerAisleWidth + chairAllowance;

  const leftSplit = isDoubleSided ? Math.ceil(positions.length / 2) : positions.length;
  const leftPositions = positions.slice(0, leftSplit);
  const rightPositions = isDoubleSided ? positions.slice(leftSplit) : [];

  const totalSideRows = Math.max(leftPositions.length, rightPositions.length);
  const benchTotalHeight = totalSideRows * deskHeight + Math.max(0, totalSideRows - 1) * deskGap;
  const rowCenterX = isDoubleSided ? x + (rightDeskOffset + deskWidth) / 2 : x + deskWidth / 2;

  return (
    <g>
      {/* Row Header Pill */}
      <g transform={`translate(${rowCenterX}, ${startY - 22})`} className="select-none">
        <rect
          x={-(row.label.length * 3.5 + 16)}
          y={-11}
          width={row.label.length * 7 + 32}
          height={22}
          rx={6}
          fill={hasClueInRow ? '#332812' : '#0F172A'}
          stroke={hasClueInRow ? '#F5B942' : '#475569'}
          strokeWidth={1.1}
        />
        <text
          x={0}
          y={3.5}
          textAnchor="middle"
          fontSize={10.5}
          fontWeight={700}
          fontFamily="Space Grotesk, sans-serif"
          fill={hasClueInRow ? '#F5B942' : '#E2E8F0'}
        >
          {row.label}
        </text>
      </g>

      {/* Center Walking Aisle between the two parallel computer lines */}
      {isDoubleSided && (
        <g className="pointer-events-none">
          <rect
            x={x + deskWidth + chairAllowance + 4}
            y={startY - 4}
            width={centerAisleWidth - 8}
            height={benchTotalHeight + 28}
            rx={6}
            fill="#0D1422"
            fillOpacity={0.85}
          />
          <line
            x1={rowCenterX}
            y1={startY}
            x2={rowCenterX}
            y2={startY + benchTotalHeight + 22}
            stroke="#39B98A"
            strokeOpacity={0.35}
            strokeWidth={1.6}
            strokeDasharray="5 5"
          />
        </g>
      )}

      {/* Left Parallel Line of Computers (chairs face right into central walking aisle) */}
      {leftPositions.map((posNum, idx) => {
        const dy = startY + idx * (deskHeight + deskGap);
        return (
          <LabDesk
            key={`${row.id}-L-${posNum}`}
            x={x}
            y={dy}
            width={deskWidth}
            height={deskHeight}
            positionNumber={posNum}
            chairSide={isDoubleSided ? 'right' : 'left'}
            isClue={cluePositionNumber === posNum}
            isSelected={selectedPosition === posNum}
            onSelect={() => onSelectPosition?.(row, posNum)}
          />
        );
      })}

      {/* Right Parallel Line of Computers (chairs face left into central walking aisle) */}
      {rightPositions.map((posNum, idx) => {
        const dy = startY + idx * (deskHeight + deskGap);
        return (
          <LabDesk
            key={`${row.id}-R-${posNum}`}
            x={x + rightDeskOffset}
            y={dy}
            width={deskWidth}
            height={deskHeight}
            positionNumber={posNum}
            chairSide="left"
            isClue={cluePositionNumber === posNum}
            isSelected={selectedPosition === posNum}
            onSelect={() => onSelectPosition?.(row, posNum)}
          />
        );
      })}
    </g>
  );
};
