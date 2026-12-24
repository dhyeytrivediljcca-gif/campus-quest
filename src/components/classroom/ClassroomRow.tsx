import React from 'react';
import type { ClassroomRowConfig } from '@/types/classroom';
import { classProject } from './classIsoMath';
import { ClassroomBench } from './ClassroomBench';

interface ClassroomRowProps {
  row: ClassroomRowConfig;
  gx: number;
  startGy: number;
  benchWidth: number;
  benchDepth: number;
  benchGapY: number;
  clueBenchNumber?: number | null;
  selectedBenchNumber?: number | null;
  onSelectBench?: (row: ClassroomRowConfig, benchNumber: number) => void;
}

export const ClassroomRow: React.FC<ClassroomRowProps> = ({
  row,
  gx,
  startGy,
  benchWidth,
  benchDepth,
  benchGapY,
  clueBenchNumber = null,
  selectedBenchNumber = null,
  onSelectBench,
}) => {
  const hasClueInRow = clueBenchNumber !== null;
  const headerPos = classProject(gx + benchWidth / 2, startGy - 0.55, 10);

  return (
    <g>
      {/* Row Header Pill */}
      <g transform={`translate(${headerPos.x}, ${headerPos.y})`} className="pointer-events-none select-none">
        <rect
          x={-30}
          y={-9.5}
          width={60}
          height={19}
          rx={5}
          fill={hasClueInRow ? '#332812' : '#0F172A'}
          stroke={hasClueInRow ? '#F5B942' : '#475569'}
          strokeWidth={1}
        />
        <text
          x={0}
          y={3}
          textAnchor="middle"
          fontSize={9.5}
          fontWeight={700}
          fontFamily="Space Grotesk, sans-serif"
          fill={hasClueInRow ? '#F5B942' : '#E2E8F0'}
        >
          {row.label}
        </text>
      </g>

      {/* 12 Benches back-to-front (front bench 1 near blackboard down to bench 12 at rear) */}
      {Array.from({ length: row.benchCount }).map((_, idx) => {
        const benchNumber = idx + 1;
        const gy = startGy + idx * (benchDepth + benchGapY);
        return (
          <ClassroomBench
            key={`${row.id}-b${benchNumber}`}
            gx={gx}
            gy={gy}
            gw={benchWidth}
            gd={benchDepth}
            rowNumber={row.rowNumber}
            benchNumber={benchNumber}
            isClue={clueBenchNumber === benchNumber}
            isSelected={selectedBenchNumber === benchNumber}
            onSelect={() => onSelectBench?.(row, benchNumber)}
          />
        );
      })}
    </g>
  );
};
