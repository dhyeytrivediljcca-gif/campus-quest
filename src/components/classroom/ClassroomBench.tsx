import React from 'react';
import { classPolygon, classProject } from './classIsoMath';
import { ClassroomClueMarker } from './ClassroomClueMarker';

interface ClassroomBenchProps {
  gx: number;
  gy: number;
  gw: number;
  gd: number;
  rowNumber: number;
  benchNumber: number;
  isClue?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
}

export const ClassroomBench: React.FC<ClassroomBenchProps> = ({
  gx,
  gy,
  gw,
  gd,
  rowNumber,
  benchNumber,
  isClue = false,
  isSelected = false,
  onSelect,
}) => {
  // Front writing desk (facing blackboard/front) + rear bench seat strip
  const deskGd = gd * 0.62;
  const seatGy = gy + deskGd + 0.06;
  const seatGd = gd * 0.32;

  const deskZ = 9;
  const seatZ = 5;

  // Ambient shadow on floor
  const shN = classProject(gx + 0.08, gy + 0.08, 0);
  const shE = classProject(gx + gw + 0.08, gy + 0.08, 0);
  const shS = classProject(gx + gw + 0.08, gy + gd + 0.08, 0);
  const shW = classProject(gx + 0.08, gy + gd + 0.08, 0);

  // Desk 3D box
  const dTopN = classProject(gx, gy, deskZ);
  const dTopE = classProject(gx + gw, gy, deskZ);
  const dTopS = classProject(gx + gw, gy + deskGd, deskZ);
  const dTopW = classProject(gx, gy + deskGd, deskZ);

  const dBotE = classProject(gx + gw, gy, 0);
  const dBotS = classProject(gx + gw, gy + deskGd, 0);
  const dBotW = classProject(gx, gy + deskGd, 0);

  // Bench seat 3D box
  const sTopN = classProject(gx + 0.08, seatGy, seatZ);
  const sTopE = classProject(gx + gw - 0.08, seatGy, seatZ);
  const sTopS = classProject(gx + gw - 0.08, seatGy + seatGd, seatZ);
  const sTopW = classProject(gx + 0.08, seatGy + seatGd, seatZ);

  const sBotE = classProject(gx + gw - 0.08, seatGy, 0);
  const sBotS = classProject(gx + gw - 0.08, seatGy + seatGd, 0);
  const sBotW = classProject(gx + 0.08, seatGy + seatGd, 0);

  const topColor = isClue ? '#5A441A' : isSelected ? '#1E463B' : '#4A392B';
  const frontColor = isClue ? '#3D2D10' : isSelected ? '#142F28' : '#2E231A';
  const sideColor = isClue ? '#2C200B' : isSelected ? '#0F241E' : '#231A13';
  const seatColor = isClue ? '#4A3817' : isSelected ? '#1A3A31' : '#352B25';
  const borderColor = isClue ? '#F5B942' : isSelected ? '#39B98A' : '#8C7055';

  const center = classProject(gx + gw / 2, gy + deskGd / 2, deskZ);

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
      {/* Subtle floor shadow */}
      <polygon points={classPolygon([shN, shE, shS, shW])} fill="#050811" fillOpacity={0.42} />

      {/* 3D Desk */}
      <polygon points={classPolygon([dTopW, dTopS, dBotS, dBotW])} fill={frontColor} />
      <polygon points={classPolygon([dTopS, dTopE, dBotE, dBotS])} fill={sideColor} />
      <polygon
        points={classPolygon([dTopN, dTopE, dTopS, dTopW])}
        fill={topColor}
        stroke={borderColor}
        strokeWidth={isClue || isSelected ? 1.7 : 0.9}
      />

      {/* 3D Bench Seat */}
      <polygon points={classPolygon([sTopW, sTopS, sBotS, sBotW])} fill={frontColor} />
      <polygon points={classPolygon([sTopS, sTopE, sBotE, sBotS])} fill={sideColor} />
      <polygon
        points={classPolygon([sTopN, sTopE, sTopS, sTopW])}
        fill={seatColor}
        stroke={borderColor}
        strokeOpacity={0.7}
        strokeWidth={0.75}
      />

      {/* Hover highlight & reliable click hit area */}
      <polygon
        points={classPolygon([dTopN, dTopE, sTopS, sTopW])}
        fill="#F5B942"
        pointerEvents="all"
        className="opacity-0 transition-opacity duration-150 group-hover:opacity-15"
      />

      {/* Crisp Bench Identifier Badge (1..12) */}
      <g transform={`translate(${center.x}, ${center.y})`} className="pointer-events-none select-none">
        <rect
          x={-17}
          y={-7}
          width={34}
          height={14}
          rx={3.5}
          fill="#0B101B"
          fillOpacity={0.88}
          stroke={isClue ? '#F5B942' : isSelected ? '#39B98A' : '#FFF8E9'}
          strokeOpacity={isClue || isSelected ? 0.95 : 0.22}
          strokeWidth={0.75}
        />
        <text
          x={0}
          y={3}
          textAnchor="middle"
          fontSize={8.2}
          fontWeight={700}
          fontFamily="Space Grotesk, Inter, sans-serif"
          fill={isClue ? '#F5B942' : '#FFF8E9'}
        >
          {`R${rowNumber}-B${benchNumber}`}
        </text>
      </g>

      {/* Active Clue Marker */}
      {isClue && <ClassroomClueMarker x={dTopE.x - 4} y={dTopE.y - 2} />}
    </g>
  );
};
