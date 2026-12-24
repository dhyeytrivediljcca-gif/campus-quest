import React from 'react';
import { motion } from 'framer-motion';
import { Layers } from 'lucide-react';
import type { FloorId } from '@/types/game';

interface FloorSelectorProps {
  activeFloor: FloorId;
  onChange: (floor: FloorId) => void;
  hasActivePinOnFloor?: Record<FloorId, boolean>;
}

export const FloorSelector: React.FC<FloorSelectorProps> = ({
  activeFloor,
  onChange,
  hasActivePinOnFloor,
}) => {
  const floors: Array<{ id: FloorId; label: string; compactLabel: string }> = [
    { id: 'ground', label: 'Ground Floor', compactLabel: 'Ground' },
    { id: 'first', label: 'First Floor', compactLabel: 'First' },
  ];

  return (
    <div
      className="inline-flex items-center gap-1 rounded-xl border border-cream/15 bg-navy-950/90 p-1"
      role="tablist"
      aria-label="Building floor selector"
    >
      <span className="hidden md:inline-flex items-center gap-1.5 px-2 text-xs font-medium text-cream/60">
        <Layers className="h-3.5 w-3.5 text-gold" />
        Floor
      </span>

      {floors.map((f) => {
        const isActive = activeFloor === f.id;
        const hasPin = hasActivePinOnFloor?.[f.id];

        return (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(f.id)}
            className={`relative flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-heading font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
              isActive ? 'text-navy' : 'text-cream/75 hover:text-cream'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="active-floor-pill"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-gradient-to-r from-gold to-gold-accent shadow-sm"
              />
            )}
            <span className="relative z-10 sm:hidden">{f.compactLabel}</span>
            <span className="relative z-10 hidden sm:inline">{f.label}</span>
            {hasPin && (
              <span
                className={`relative z-10 h-2 w-2 rounded-full ${
                  isActive ? 'bg-navy' : 'bg-gold animate-pulse'
                }`}
                title="Active checkpoint on this floor"
              />
            )}
          </button>
        );
      })}
    </div>
  );
};
