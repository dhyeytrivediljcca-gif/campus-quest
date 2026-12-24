import React from 'react';
import type { LabConfig, LabRowConfig } from '@/types/lab';
import { LabRow } from './LabRow';

interface LabRoomLayoutProps {
  lab: LabConfig;
  showClue?: boolean;
  selectedSeat?: { rowId: string; positionNumber: number } | null;
  onSelectSeat?: (row: LabRowConfig, positionNumber: number) => void;
}

function getRowVisualSpan(row: LabRowConfig): number {
  if (row.doubleSided !== false && row.seatCount > 1) {
    return Math.ceil(row.seatCount / 2);
  }
  return row.seatCount;
}

// Each double-sided row = Left Desk (52) + Left Chair (19) + Center Walking Aisle (46) + Right Chair (19) + Right Desk (52) = 188
const DESK_WIDTH = 52;
const DESK_HEIGHT = 32;
const DESK_GAP = 9;
const DOUBLE_ROW_WIDTH = 188;
const ROW_PARTITION_GAP = 26;
const ROW_COL_PITCH = DOUBLE_ROW_WIDTH + ROW_PARTITION_GAP; // 214
const PAD_X = 32;
const TOP_WALL_Y = 38;
const ROWS_START_Y = 92;
const FRONT_ZONE_HEIGHT = 92;

export function getLabViewBox(lab: LabConfig): { width: number; height: number } {
  const maxSeatsPerSide = Math.max(4, ...lab.rows.map(getRowVisualSpan));
  const rowCount = Math.max(1, lab.rows.length);
  const rowsHeight = maxSeatsPerSide * DESK_HEIGHT + (maxSeatsPerSide - 1) * DESK_GAP;
  const roomWidth = Math.max(660, PAD_X * 2 + (rowCount - 1) * ROW_COL_PITCH + DOUBLE_ROW_WIDTH);
  const roomHeight = ROWS_START_Y + rowsHeight + FRONT_ZONE_HEIGHT - TOP_WALL_Y;
  return {
    width: roomWidth + 96, // Extra right margin so floating zoom controls never cover right desks
    height: TOP_WALL_Y + roomHeight + 36,
  };
}

export const LabRoomLayout: React.FC<LabRoomLayoutProps> = ({
  lab,
  showClue = true,
  selectedSeat = null,
  onSelectSeat,
}) => {
  const maxSeatsPerSide = Math.max(4, ...lab.rows.map(getRowVisualSpan));
  const rowCount = Math.max(1, lab.rows.length);
  const rowsHeight = maxSeatsPerSide * DESK_HEIGHT + (maxSeatsPerSide - 1) * DESK_GAP;
  const roomWidth = Math.max(660, PAD_X * 2 + (rowCount - 1) * ROW_COL_PITCH + DOUBLE_ROW_WIDTH);
  const roomHeight = ROWS_START_Y + rowsHeight + FRONT_ZONE_HEIGHT - TOP_WALL_Y;
  const roomX = 28;

  const isRightDoor = lab.entrancePosition.endsWith('right');
  const displayRows = isRightDoor ? [...lab.rows].reverse() : lab.rows;

  const activeClue =
    showClue && lab.cluePlacement && lab.cluePlacement.status === 'active'
      ? lab.cluePlacement
      : null;

  const doorWidth = 76;
  const doorX = isRightDoor ? roomX + roomWidth - doorWidth - 36 : roomX + 36;
  const isTopDoor = lab.entrancePosition.startsWith('top');
  const doorY = isTopDoor ? TOP_WALL_Y : TOP_WALL_Y + roomHeight;

  const adminX = isRightDoor ? roomX + 24 : roomX + roomWidth - 132;
  const adminY = TOP_WALL_Y + roomHeight - 52;

  return (
    <g>
      {/* Room outer ambient shadow */}
      <rect
        x={roomX + 8}
        y={TOP_WALL_Y + 10}
        width={roomWidth}
        height={roomHeight}
        rx={12}
        fill="#050811"
        fillOpacity={0.55}
      />

      {/* Lab Floor Surface */}
      <rect
        x={roomX}
        y={TOP_WALL_Y}
        width={roomWidth}
        height={roomHeight}
        rx={10}
        fill="#151E30"
        stroke="#94A3B8"
        strokeWidth={5.5}
      />

      {/* Subtle architectural floor tile grid */}
      {Array.from({ length: Math.floor(roomWidth / 42) }).map((_, i) => (
        <line
          key={`vx-${i}`}
          x1={roomX + (i + 1) * 42}
          y1={TOP_WALL_Y + 6}
          x2={roomX + (i + 1) * 42}
          y2={TOP_WALL_Y + roomHeight - 6}
          stroke="#FFF8E9"
          strokeOpacity={0.03}
          strokeWidth={1}
        />
      ))}
      {Array.from({ length: Math.floor(roomHeight / 42) }).map((_, i) => (
        <line
          key={`hy-${i}`}
          x1={roomX + 6}
          y1={TOP_WALL_Y + (i + 1) * 42}
          x2={roomX + roomWidth - 6}
          y2={TOP_WALL_Y + (i + 1) * 42}
          stroke="#FFF8E9"
          strokeOpacity={0.03}
          strokeWidth={1}
        />
      ))}

      {/* Back Wall Bar */}
      <rect
        x={roomX + 18}
        y={TOP_WALL_Y - 12}
        width={roomWidth - 36}
        height={22}
        rx={5}
        fill="#243047"
        stroke="#CBD5E1"
        strokeWidth={1.6}
      />
      <text
        x={roomX + roomWidth / 2}
        y={TOP_WALL_Y + 3}
        textAnchor="middle"
        fontSize={10}
        fontWeight={700}
        letterSpacing={3}
        fontFamily="Space Grotesk, sans-serif"
        fill="#CBD5E1"
      >
        WALL
      </text>

      {/* Subtle Partition Dividers Between Parallel Row Bays */}
      {displayRows.slice(1).map((r, idx) => {
        const divX = roomX + PAD_X + idx * ROW_COL_PITCH + DOUBLE_ROW_WIDTH + ROW_PARTITION_GAP / 2;
        return (
          <line
            key={`div-${r.id}`}
            x1={divX}
            y1={ROWS_START_Y - 4}
            x2={divX}
            y2={ROWS_START_Y + rowsHeight + 6}
            stroke="#475569"
            strokeOpacity={0.55}
            strokeWidth={1.5}
            strokeDasharray="4 4"
            className="pointer-events-none"
          />
        );
      })}

      {/* Render Parallel Double-Sided Rows (with walking aisle in the middle of each row) */}
      {displayRows.map((row, idx) => {
        const colX = roomX + PAD_X + idx * ROW_COL_PITCH;
        return (
          <LabRow
            key={row.id}
            row={row}
            x={colX}
            startY={ROWS_START_Y}
            deskWidth={DESK_WIDTH}
            deskHeight={DESK_HEIGHT}
            deskGap={DESK_GAP}
            cluePositionNumber={
              activeClue && activeClue.rowId === row.id ? activeClue.positionNumber : null
            }
            selectedPosition={
              selectedSeat && selectedSeat.rowId === row.id ? selectedSeat.positionNumber : null
            }
            onSelectPosition={onSelectSeat}
          />
        );
      })}

      {/* Front Walkway Connecting Entrance Door to Every Row's Central Walking Aisle */}
      <path
        d={`M ${doorX + doorWidth / 2} ${isTopDoor ? TOP_WALL_Y + 26 : doorY - 10} L ${
          doorX + doorWidth / 2
        } ${ROWS_START_Y + rowsHeight + 24} L ${roomX + PAD_X + DOUBLE_ROW_WIDTH / 2} ${
          ROWS_START_Y + rowsHeight + 24
        }`}
        fill="none"
        stroke="#39B98A"
        strokeOpacity={0.45}
        strokeWidth={2}
        strokeDasharray="5 5"
        className="pointer-events-none"
      />

      {/* Instructor / Admin Desk */}
      {lab.hasAdminDesk && (
        <g className="pointer-events-none select-none">
          <rect
            x={adminX}
            y={adminY}
            width={108}
            height={36}
            rx={6}
            fill="#2B2742"
            stroke="#D99B39"
            strokeWidth={1.4}
          />
          <text
            x={adminX + 54}
            y={adminY + 22}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={700}
            fontFamily="Space Grotesk, sans-serif"
            fill="#FFF8E9"
          >
            Admin Desk
          </text>
        </g>
      )}

      {/* Entrance Door Opening */}
      <g className="pointer-events-none select-none">
        <rect x={doorX} y={doorY - 5} width={doorWidth} height={10} rx={2} fill="#151E30" />
        <line
          x1={doorX}
          y1={doorY}
          x2={doorX + doorWidth}
          y2={doorY}
          stroke="#F5B942"
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path
          d={
            isTopDoor
              ? `M ${doorX} ${doorY} Q ${doorX + doorWidth * 0.45} ${doorY + 32} ${
                  doorX + doorWidth
                } ${doorY}`
              : `M ${doorX} ${doorY} Q ${doorX + doorWidth * 0.45} ${doorY - 32} ${
                  doorX + doorWidth
                } ${doorY}`
          }
          fill="none"
          stroke="#F5B942"
          strokeOpacity={0.45}
          strokeWidth={1.3}
          strokeDasharray="3 3"
        />
        <rect
          x={doorX + doorWidth / 2 - 42}
          y={isTopDoor ? doorY + 12 : doorY - 22}
          width={84}
          height={19}
          rx={6}
          fill="#0B101B"
          stroke="#F5B942"
          strokeWidth={1.1}
        />
        <text
          x={doorX + doorWidth / 2}
          y={isTopDoor ? doorY + 25 : doorY - 9}
          textAnchor="middle"
          fontSize={9}
          fontWeight={700}
          fontFamily="Space Grotesk, sans-serif"
          fill="#F5B942"
        >
          DOOR / ENTRY
        </text>
      </g>
    </g>
  );
};
