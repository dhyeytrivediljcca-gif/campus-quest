import React from 'react';
import { Expand, Maximize2, Minimize2, Minus, Plus, RotateCcw } from 'lucide-react';

interface MapControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitToScreen: () => void;
  onReset: () => void;
  onToggleFullscreen?: () => void;
  isFullscreen?: boolean;
}

export const MapControls: React.FC<MapControlsProps> = ({
  zoom,
  onZoomIn,
  onZoomOut,
  onFitToScreen,
  onReset,
  onToggleFullscreen,
  isFullscreen,
}) => {
  const btnCls =
    'flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-cream/85 hover:bg-navy-700 hover:text-gold active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold';

  return (
    <div className="flex flex-col gap-0.5 sm:gap-1 rounded-xl border border-cream/15 bg-navy-900/92 p-1 sm:p-1.5 backdrop-blur-md shadow-lg">
      <button type="button" onClick={onZoomIn} title="Zoom in" aria-label="Zoom in" className={btnCls}>
        <Plus className="h-4 w-4" />
      </button>

      <div className="text-center text-[10px] font-mono text-cream/65 select-none">
        {Math.round(zoom * 100)}%
      </div>

      <button type="button" onClick={onZoomOut} title="Zoom out" aria-label="Zoom out" className={btnCls}>
        <Minus className="h-4 w-4" />
      </button>

      <div className="my-0.5 h-px bg-cream/10" />

      <button
        type="button"
        onClick={onFitToScreen}
        title="Fit to screen"
        aria-label="Fit map to screen"
        className={`${btnCls} hover:text-emerald`}
      >
        <Expand className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onReset}
        title="Reset view"
        aria-label="Reset map view"
        className={btnCls}
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>

      {onToggleFullscreen && (
        <button
          type="button"
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
          aria-label="Toggle fullscreen view"
          className={btnCls}
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>
      )}
    </div>
  );
};
