import React from 'react';
import type { MapCheckpointPin } from '@/types/map';
import { isoProject } from './isoMath';

interface MapMarkerProps {
  pin: MapCheckpointPin;
  onClick?: (pin: MapCheckpointPin) => void;
}

export const MapMarker: React.FC<MapMarkerProps> = ({ pin, onClick }) => {
  const pos = isoProject(pin.x, pin.y, (pin.z ?? 24) + 10);

  const colorMap = {
    active: { primary: '#F5B942', ring: '#F5B942', text: '#111827' },
    completed: { primary: '#39B98A', ring: '#39B98A', text: '#111827' },
    locked: { primary: '#64748B', ring: '#475569', text: '#FFF8E9' },
    preview: { primary: '#F5B942', ring: '#39B98A', text: '#111827' },
  }[pin.state];

  return (
    <g
      transform={`translate(${pos.x}, ${pos.y})`}
      className={onClick ? 'cursor-pointer' : undefined}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick(pin);
        }
      }}
    >
      {(pin.state === 'active' || pin.state === 'preview') && (
        <>
          <circle r={18} fill="none" stroke={colorMap.ring} strokeWidth={1.6} opacity={0.65}>
            <animate attributeName="r" from="10" to="26" dur="1.8s" repeatCount="indefinite" />
            <animate attributeName="opacity" from="0.8" to="0" dur="1.8s" repeatCount="indefinite" />
          </circle>
          <circle r={11} fill={colorMap.primary} fillOpacity={0.2} />
        </>
      )}

      <line
        x1={0}
        y1={4}
        x2={0}
        y2={18}
        stroke={colorMap.primary}
        strokeWidth={1.5}
        strokeDasharray="2 2"
      />
      <ellipse cx={0} cy={18} rx={4.5} ry={2.2} fill={colorMap.primary} fillOpacity={0.45} />

      <circle cx={0} cy={-2} r={9.5} fill={colorMap.primary} stroke="#0B101B" strokeWidth={2} />

      {pin.state === 'completed' ? (
        <path
          d="M-3.5 -2 L-0.8 0.8 L4 -4"
          fill="none"
          stroke={colorMap.text}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : pin.state === 'locked' ? (
        <rect x={-2.8} y={-4.5} width={5.6} height={4.8} rx={1} fill={colorMap.text} />
      ) : (
        <circle cx={0} cy={-2} r={3.2} fill={colorMap.text} />
      )}

      <g transform="translate(0, -20)" className="pointer-events-none select-none">
        <rect
          x={-(pin.label.length * 3.2 + 10)}
          y={-8.5}
          width={pin.label.length * 6.4 + 20}
          height={17}
          rx={5.5}
          fill="#0B101B"
          stroke={colorMap.primary}
          strokeWidth={1.1}
        />
        <text
          x={0}
          y={3}
          textAnchor="middle"
          fontSize={8.5}
          fontWeight={700}
          fontFamily="Space Grotesk, sans-serif"
          fill="#FFF8E9"
        >
          {pin.label}
        </text>
      </g>
    </g>
  );
};
