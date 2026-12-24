import React from 'react';

interface ClassroomClueMarkerProps {
  x: number;
  y: number;
}

/**
 * Visual clue chit indicator displayed on the configured classroom bench.
 * Guides students physically; never reveals secret codes or auto-completes checkpoints.
 */
export const ClassroomClueMarker: React.FC<ClassroomClueMarkerProps> = ({ x, y }) => {
  return (
    <g transform={`translate(${x}, ${y})`} className="pointer-events-none select-none">
      <circle r={15} fill="none" stroke="#F5B942" strokeWidth={1.6} opacity={0.75}>
        <animate attributeName="r" from="9" to="21" dur="1.7s" repeatCount="indefinite" />
        <animate attributeName="opacity" from="0.85" to="0" dur="1.7s" repeatCount="indefinite" />
      </circle>
      <circle cx={0} cy={0} r={9} fill="#F5B942" stroke="#0B101B" strokeWidth={2} />
      <rect x={-3.8} y={-4.2} width={7.6} height={8.4} rx={1.2} fill="#111827" />
      <line x1={-2} y1={-1.4} x2={2} y2={-1.4} stroke="#F5B942" strokeWidth={1.1} />
      <line x1={-2} y1={1.2} x2={1.5} y2={1.2} stroke="#39B98A" strokeWidth={1.1} />
    </g>
  );
};
