import React from 'react';
import type { ClassroomConfig, ClassroomRowConfig } from '@/types/classroom';
import { classPolygon, classProject } from './classIsoMath';
import { ClassroomRow } from './ClassroomRow';

interface ClassroomRoomProps {
  classroom: ClassroomConfig;
  showClue?: boolean;
  selectedBench?: { rowNumber: number; benchNumber: number } | null;
  onSelectBench?: (row: ClassroomRowConfig, benchNumber: number) => void;
}

const BENCH_WIDTH = 2.05;
const BENCH_DEPTH = 0.72;
const BENCH_GAP_Y = 0.34;
const ROW_AISLE = 0.85;
const ROW_PITCH_X = BENCH_WIDTH + ROW_AISLE; // 2.90
const START_GX = 0.9;
const START_GY = 3.15;

export const CLASSROOM_VIEWBOX = { width: 780, height: 530 };

export const ClassroomRoom: React.FC<ClassroomRoomProps> = ({
  classroom,
  showClue = true,
  selectedBench = null,
  onSelectBench,
}) => {
  const maxBenches = Math.max(12, ...classroom.rows.map((r) => r.benchCount));
  const rowCount = classroom.rows.length;

  const roomGx = 0.1;
  const roomGy = 0.2;
  const roomGw = START_GX + (rowCount - 1) * ROW_PITCH_X + BENCH_WIDTH + 0.9;
  const roomGd = START_GY + maxBenches * (BENCH_DEPTH + BENCH_GAP_Y) + 0.55;
  const wallH = 24;

  // Floor & extruded outer slab
  const fN = classProject(roomGx, roomGy, 0);
  const fE = classProject(roomGx + roomGw, roomGy, 0);
  const fS = classProject(roomGx + roomGw, roomGy + roomGd, 0);
  const fW = classProject(roomGx, roomGy + roomGd, 0);

  const slabE = classProject(roomGx + roomGw, roomGy, -10);
  const slabS = classProject(roomGx + roomGw, roomGy + roomGd, -10);
  const slabW = classProject(roomGx, roomGy + roomGd, -10);

  // Back (North) & Left (West) 3D interior walls
  const wN = classProject(roomGx, roomGy, wallH);
  const wE = classProject(roomGx + roomGw, roomGy, wallH);
  const wW = classProject(roomGx, roomGy + roomGd, wallH);

  // Teaching podium & Teacher Desk at front
  const podGx = roomGx + roomGw * 0.22;
  const podGy = roomGy + 0.45;
  const podGw = roomGw * 0.56;
  const podGd = 1.55;
  const podH = 4;

  const tdGx = roomGx + roomGw * 0.42;
  const tdGy = podGy + 0.32;
  const tdGw = 2.15;
  const tdGd = 0.85;
  const tdH = 12;

  // Blackboard along front north wall
  const bbL = classProject(roomGx + roomGw * 0.28, roomGy + 0.06, 20);
  const bbR = classProject(roomGx + roomGw * 0.72, roomGy + 0.06, 20);
  const bbBL = classProject(roomGx + roomGw * 0.28, roomGy + 0.06, 7);
  const bbBR = classProject(roomGx + roomGw * 0.72, roomGy + 0.06, 7);
  const bbMid = classProject(roomGx + roomGw * 0.5, roomGy + 0.06, 13.5);

  // Entrance door placement
  const isRightDoor = classroom.doorSide.startsWith('right');
  const isFrontDoor = classroom.doorSide.endsWith('front');
  const doorGx = isRightDoor ? roomGx + roomGw : roomGx;
  const doorGy1 = isFrontDoor ? roomGy + 1.1 : roomGy + roomGd - 2.6;
  const doorGy2 = doorGy1 + 1.35;
  const d1 = classProject(doorGx, doorGy1, 2);
  const d2 = classProject(doorGx, doorGy2, 2);
  const dSwing = classProject(
    isRightDoor ? doorGx - 0.95 : doorGx + 0.95,
    doorGy1 + 0.95,
    2
  );
  const doorBadge = classProject(isRightDoor ? doorGx + 0.3 : doorGx - 0.3, (doorGy1 + doorGy2) / 2, 16);

  const activeClue =
    showClue && classroom.cluePlacement && classroom.cluePlacement.status === 'active'
      ? classroom.cluePlacement
      : null;

  return (
    <g>
      {/* Classroom Building Slab & Ambient Shadow */}
      <polygon points={classPolygon([fW, fS, slabS, slabW])} fill="#0F172A" stroke="#1E293B" />
      <polygon points={classPolygon([fS, fE, slabE, slabS])} fill="#090F1D" stroke="#1E293B" />
      <polygon
        points={classPolygon([fN, fE, fS, fW])}
        fill="#151E30"
        stroke="#64748B"
        strokeWidth={1.4}
      />

      {/* North & West 3D Architectural Walls */}
      <polygon
        points={classPolygon([wN, wE, fE, fN])}
        fill="#1E293B"
        stroke="#475569"
        strokeWidth={1}
      />
      <polygon
        points={classPolygon([wN, wW, fW, fN])}
        fill="#243146"
        stroke="#475569"
        strokeWidth={1}
      />
      {/* Wall Top Rim */}
      <polyline
        points={classPolygon([wW, wN, wE])}
        fill="none"
        stroke="#CBD5E1"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Subtle Classroom Floor Tile Grid */}
      {Array.from({ length: Math.floor(roomGw) }).map((_, i) => {
        const p1 = classProject(roomGx + i + 1, roomGy, 0);
        const p2 = classProject(roomGx + i + 1, roomGy + roomGd, 0);
        return (
          <line
            key={`cgx-${i}`}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke="#FFF8E9"
            strokeOpacity={0.03}
            strokeWidth={0.8}
          />
        );
      })}
      {Array.from({ length: Math.floor(roomGd) }).map((_, i) => {
        const p1 = classProject(roomGx, roomGy + i + 1, 0);
        const p2 = classProject(roomGx + roomGw, roomGy + i + 1, 0);
        return (
          <line
            key={`cgy-${i}`}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke="#FFF8E9"
            strokeOpacity={0.03}
            strokeWidth={0.8}
          />
        );
      })}

      {/* Blackboard / Whiteboard on Front Wall */}
      <polygon
        points={classPolygon([bbL, bbR, bbBR, bbBL])}
        fill="#0F2A22"
        stroke="#D99B39"
        strokeWidth={1.6}
      />
      <text
        x={bbMid.x}
        y={bbMid.y + 3}
        textAnchor="middle"
        fontSize={8.2}
        fontWeight={700}
        letterSpacing={1.2}
        fontFamily="Space Grotesk, sans-serif"
        fill="#9AE6C8"
        className="pointer-events-none select-none"
      >
        {classroom.blackboardLabel}
      </text>

      {/* Teaching Platform */}
      <polygon
        points={classPolygon([
          classProject(podGx, podGy + podGd, podH),
          classProject(podGx + podGw, podGy + podGd, podH),
          classProject(podGx + podGw, podGy + podGd, 0),
          classProject(podGx, podGy + podGd, 0),
        ])}
        fill="#1E293B"
      />
      <polygon
        points={classPolygon([
          classProject(podGx, podGy, podH),
          classProject(podGx + podGw, podGy, podH),
          classProject(podGx + podGw, podGy + podGd, podH),
          classProject(podGx, podGy + podGd, podH),
        ])}
        fill="#1E2C42"
        stroke="#475569"
        strokeWidth={1}
      />

      {/* Teacher's Desk */}
      <polygon
        points={classPolygon([
          classProject(tdGx, tdGy + tdGd, tdH),
          classProject(tdGx + tdGw, tdGy + tdGd, tdH),
          classProject(tdGx + tdGw, tdGy + tdGd, podH),
          classProject(tdGx, tdGy + tdGd, podH),
        ])}
        fill="#33261B"
      />
      <polygon
        points={classPolygon([
          classProject(tdGx + tdGw, tdGy, tdH),
          classProject(tdGx + tdGw, tdGy + tdGd, tdH),
          classProject(tdGx + tdGw, tdGy + tdGd, podH),
          classProject(tdGx + tdGw, tdGy, podH),
        ])}
        fill="#241A12"
      />
      <polygon
        points={classPolygon([
          classProject(tdGx, tdGy, tdH),
          classProject(tdGx + tdGw, tdGy, tdH),
          classProject(tdGx + tdGw, tdGy + tdGd, tdH),
          classProject(tdGx, tdGy + tdGd, tdH),
        ])}
        fill="#4D3928"
        stroke="#D99B39"
        strokeWidth={1.1}
      />
      <text
        x={classProject(tdGx + tdGw / 2, tdGy + tdGd / 2, tdH).x}
        y={classProject(tdGx + tdGw / 2, tdGy + tdGd / 2, tdH).y + 3}
        textAnchor="middle"
        fontSize={8}
        fontWeight={700}
        fontFamily="Space Grotesk, sans-serif"
        fill="#FFF8E9"
        className="pointer-events-none select-none"
      >
        Teacher Desk
      </text>

      {/* Subtle Walking Aisles Between Rows */}
      {classroom.rows.slice(1).map((r, idx) => {
        const aisleGx = START_GX + idx * ROW_PITCH_X + BENCH_WIDTH + ROW_AISLE * 0.5;
        const aTop = classProject(aisleGx, START_GY - 0.2, 0.5);
        const aBot = classProject(aisleGx, START_GY + maxBenches * (BENCH_DEPTH + BENCH_GAP_Y), 0.5);
        return (
          <line
            key={`aisle-${r.id}`}
            x1={aTop.x}
            y1={aTop.y}
            x2={aBot.x}
            y2={aBot.y}
            stroke="#39B98A"
            strokeOpacity={0.22}
            strokeWidth={1.4}
            strokeDasharray="4 4"
            className="pointer-events-none"
          />
        );
      })}

      {/* Render 4 Parallel Bench Rows × 12 Benches = 48 Benches */}
      {classroom.rows.map((row, idx) => {
        const rowGx = START_GX + idx * ROW_PITCH_X;
        return (
          <ClassroomRow
            key={row.id}
            row={row}
            gx={rowGx}
            startGy={START_GY}
            benchWidth={BENCH_WIDTH}
            benchDepth={BENCH_DEPTH}
            benchGapY={BENCH_GAP_Y}
            clueBenchNumber={
              activeClue && activeClue.rowNumber === row.rowNumber
                ? activeClue.benchNumber
                : null
            }
            selectedBenchNumber={
              selectedBench && selectedBench.rowNumber === row.rowNumber
                ? selectedBench.benchNumber
                : null
            }
            onSelectBench={onSelectBench}
          />
        );
      })}

      {/* Entrance Door */}
      <g className="pointer-events-none select-none">
        <line x1={d1.x} y1={d1.y} x2={d2.x} y2={d2.y} stroke="#F5B942" strokeWidth={4} strokeLinecap="round" />
        <line x1={d1.x} y1={d1.y} x2={dSwing.x} y2={dSwing.y} stroke="#F5B942" strokeOpacity={0.65} strokeWidth={1.4} />
        <rect
          x={doorBadge.x - 28}
          y={doorBadge.y - 8}
          width={56}
          height={16}
          rx={5}
          fill="#0B101B"
          stroke="#F5B942"
          strokeWidth={1}
        />
        <text
          x={doorBadge.x}
          y={doorBadge.y + 3}
          textAnchor="middle"
          fontSize={8}
          fontWeight={700}
          fontFamily="Space Grotesk, sans-serif"
          fill="#F5B942"
        >
          DOOR
        </text>
      </g>
    </g>
  );
};
