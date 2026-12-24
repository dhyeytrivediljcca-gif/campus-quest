import React from 'react';
import type { MapStaircaseConfig } from '@/types/map';
import { isoProject, polygonPoints } from './isoMath';

interface MapStaircaseProps {
  stair: MapStaircaseConfig;
  isHighlighted?: boolean;
  isSelected?: boolean;
  onSelect?: (stair: MapStaircaseConfig) => void;
}

export const MapStaircase: React.FC<MapStaircaseProps> = ({
  stair,
  isHighlighted = false,
  isSelected = false,
  onSelect,
}) => {
  const {
    gx,
    gy,
    gw,
    gd,
    landingGx,
    landingGy,
    landingGw,
    landingGd,
    steps,
    ascendDirection,
    badgeText,
    badgeDy = -10,
    isConfigurableSecondary = false,
  } = stair;

  const landingZ = ascendDirection === 'north' ? 20 : 18;
  const stepDepth = gd / steps;
  const maxStepZ = landingZ;
  const minStepZ = 3;
  const stepRise = (maxStepZ - minStepZ) / steps;

  // Landing corners
  const lBaseE = isoProject(landingGx + landingGw, landingGy, 0);
  const lBaseS = isoProject(landingGx + landingGw, landingGy + landingGd, 0);
  const lBaseW = isoProject(landingGx, landingGy + landingGd, 0);

  const lTopN = isoProject(landingGx, landingGy, landingZ);
  const lTopE = isoProject(landingGx + landingGw, landingGy, landingZ);
  const lTopS = isoProject(landingGx + landingGw, landingGy + landingGd, landingZ);
  const lTopW = isoProject(landingGx, landingGy + landingGd, landingZ);

  const landingCenter = isoProject(
    landingGx + landingGw / 2,
    landingGy + landingGd / 2,
    landingZ + 2
  );

  // Highlight ring color
  const accent = isConfigurableSecondary ? '#94A3B8' : '#F5B942';
  const strokeColor = isHighlighted || isSelected ? '#F5B942' : accent;

  // Render steps back-to-front (lowest gy first)
  const stepOrder =
    ascendDirection === 'north'
      ? Array.from({ length: steps }, (_, k) => steps - 1 - k)
      : Array.from({ length: steps }, (_, k) => k);

  const renderLanding = () => (
    <g>
      {/* Distinct Landing Platform (Terrazzo Slate + Gold Safety Trim) */}
      <polygon
        points={polygonPoints([lTopW, lTopS, lBaseS, lBaseW])}
        fill="#273248"
        stroke="#0F172A"
        strokeWidth={0.7}
      />
      <polygon
        points={polygonPoints([lTopS, lTopE, lBaseE, lBaseS])}
        fill="#1B2436"
        stroke="#0F172A"
        strokeWidth={0.7}
      />
      <polygon
        points={polygonPoints([lTopN, lTopE, lTopS, lTopW])}
        fill={isHighlighted ? '#364663' : '#2C3852'}
        stroke={strokeColor}
        strokeWidth={isHighlighted || isSelected ? 2 : 1.3}
        strokeDasharray={isConfigurableSecondary ? '4 3' : undefined}
      />
      {/* Distinct tactile landing border */}
      <polygon
        points={polygonPoints([
          isoProject(landingGx + 0.14, landingGy + 0.12, landingZ),
          isoProject(landingGx + landingGw - 0.14, landingGy + 0.12, landingZ),
          isoProject(landingGx + landingGw - 0.14, landingGy + landingGd - 0.12, landingZ),
          isoProject(landingGx + 0.14, landingGy + landingGd - 0.12, landingZ),
        ])}
        fill="none"
        stroke={isConfigurableSecondary ? '#94A3B8' : '#D99B39'}
        strokeOpacity={0.55}
        strokeWidth={1}
      />
    </g>
  );

  const renderSteps = () => (
    <g>
      {/* Left & Right Parapet Stringer Walls */}
      {[
        { sx: gx, sw: 0.22 },
        { sx: gx + gw - 0.22, sw: 0.22 },
      ].map((rail, idx) => {
        const rTopZ = landingZ + 2;
        return (
          <g key={idx}>
            <polygon
              points={polygonPoints([
                isoProject(rail.sx, gy + gd, rTopZ),
                isoProject(rail.sx + rail.sw, gy + gd, rTopZ),
                isoProject(rail.sx + rail.sw, gy + gd, 0),
                isoProject(rail.sx, gy + gd, 0),
              ])}
              fill="#475569"
            />
            <polygon
              points={polygonPoints([
                isoProject(rail.sx, gy, rTopZ),
                isoProject(rail.sx + rail.sw, gy, rTopZ),
                isoProject(rail.sx + rail.sw, gy + gd, rTopZ),
                isoProject(rail.sx, gy + gd, rTopZ),
              ])}
              fill="#CBD5E1"
              stroke="#1E293B"
              strokeWidth={0.6}
            />
          </g>
        );
      })}

      {/* Individual Architectural Steps */}
      {stepOrder.map((i) => {
        const sy1 =
          ascendDirection === 'north' ? gy + gd - (i + 1) * stepDepth : gy + i * stepDepth;
        const sy2 =
          ascendDirection === 'north' ? gy + gd - i * stepDepth : gy + (i + 1) * stepDepth;
        const zTop = minStepZ + (i + 1) * stepRise;
        const zBot = Math.max(0, minStepZ + i * stepRise);

        const sX1 = gx + 0.22;
        const sX2 = gx + gw - 0.22;

        const tN = isoProject(sX1, sy1, zTop);
        const tE = isoProject(sX2, sy1, zTop);
        const tS = isoProject(sX2, sy2, zTop);
        const tW = isoProject(sX1, sy2, zTop);

        const bS = isoProject(sX2, sy2, zBot);
        const bW = isoProject(sX1, sy2, zBot);

        return (
          <g key={i}>
            {/* Step riser */}
            <polygon
              points={polygonPoints([tW, tS, bS, bW])}
              fill="#475569"
              stroke="#0F172A"
              strokeWidth={0.5}
            />
            {/* Step tread */}
            <polygon
              points={polygonPoints([tN, tE, tS, tW])}
              fill={i % 2 === 0 ? '#E2E8F0' : '#CBD5E1'}
              stroke="#334155"
              strokeWidth={0.5}
            />
            {/* Gold nosing safety strip */}
            <line
              x1={tW.x}
              y1={tW.y}
              x2={tS.x}
              y2={tS.y}
              stroke={isConfigurableSecondary ? '#64748B' : '#D99B39'}
              strokeWidth={1.3}
            />
          </g>
        );
      })}

      {/* Directional Arrow along steps */}
      {(() => {
        const startPt = isoProject(
          gx + gw / 2,
          ascendDirection === 'north' ? gy + gd - 0.35 : gy + 0.35,
          minStepZ + 2
        );
        const endPt = isoProject(
          gx + gw / 2,
          ascendDirection === 'north' ? gy + 0.35 : gy + gd - 0.35,
          landingZ + 2
        );
        return (
          <line
            x1={startPt.x}
            y1={startPt.y}
            x2={endPt.x}
            y2={endPt.y}
            stroke={isConfigurableSecondary ? '#94A3B8' : '#39B98A'}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeDasharray="4 3"
          />
        );
      })()}
    </g>
  );

  return (
    <g
      className="group cursor-pointer"
      onClick={(e) => {
        if (onSelect) {
          e.stopPropagation();
          onSelect(stair);
        }
      }}
    >
      {/* Render back-to-front depending on whether landing is north or south of steps */}
      {landingGy < gy ? (
        <>
          {renderLanding()}
          {renderSteps()}
        </>
      ) : (
        <>
          {renderSteps()}
          {renderLanding()}
        </>
      )}

      {/* Staircase Floor Connection Badge */}
      <g
        transform={`translate(${landingCenter.x}, ${landingCenter.y + badgeDy})`}
        className="pointer-events-none select-none"
      >
        {badgeDy < -14 && (
          <line
            x1={0}
            y1={9}
            x2={0}
            y2={Math.abs(badgeDy) - 2}
            stroke={isConfigurableSecondary ? '#64748B' : '#F5B942'}
            strokeWidth={1}
            strokeDasharray="2 2"
          />
        )}
        <rect
          x={-(badgeText.length * 3.1 + 12)}
          y={-9.5}
          width={badgeText.length * 6.2 + 24}
          height={19}
          rx={9.5}
          fill="#0B101B"
          stroke={isConfigurableSecondary ? '#64748B' : '#F5B942'}
          strokeWidth={1.2}
        />
        <text
          x={0}
          y={3.2}
          textAnchor="middle"
          fontSize={8.2}
          fontWeight={700}
          fontFamily="Space Grotesk, sans-serif"
          fill={isConfigurableSecondary ? '#CBD5E1' : '#F5B942'}
        >
          {badgeText}
        </text>
      </g>
    </g>
  );
};
