import React from 'react';

interface LabClueMarkerProps {
  x: number;
  y: number;
}

/**
 * Visual clue chit indicator displayed on the configured desk.
 * Never exposes any secret validation code or auto-completes the checkpoint.
 */
export const LabClueMarker: React.FC<LabClueMarkerProps> = ({ x, y }) => {
  return (
    <g transform={`translate(${x}, ${y})`} className="pointer-events-none select-none">
      {/* Subtle animated pulse ring */}
      <circle r={15} fill="none" stroke="#F5B942" strokeWidth={1.6} opacity={0.7}>
        <animate attributeName="r" from="9" to="21" dur="1.7s" repeatCount="indefinite" />
        <animate attributeName="opacity" from="0.85" to="0" dur="1.7s" repeatCount="indefinite" />
      </circle>

      {/* Clue chit badge */}
      <circle cx={0} cy={0} r={9.5} fill="#F5B942" stroke="#0B101B" strokeWidth={2} />
      {/* Paper chit / ticket icon */}
      <rect x={-4} y={-4.5} width={8} height={9} rx={1.2} fill="#111827" />
      <line x1={-2.2} y1={-1.5} x2={2.2} y2={-1.5} stroke="#F5B942" strokeWidth={1.1} />
      <line x1={-2.2} y1={1.2} x2={1.6} y2={1.2} stroke="#39B98A" strokeWidth={1.1} />
    </g>
  );
};
