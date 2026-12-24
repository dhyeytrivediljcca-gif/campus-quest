import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <div className="inline-flex items-center gap-2 sm:gap-2.5 select-none min-w-0">
      <div className="relative flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-navy-800 shadow-gold-glow">
        <svg viewBox="0 0 40 40" className="h-6 w-6 sm:h-7 sm:w-7" fill="none" aria-hidden="true">
          <circle
            cx="20"
            cy="20"
            r="14"
            stroke="#F5B942"
            strokeWidth="1.6"
            strokeDasharray="3 2.5"
            opacity="0.7"
          />
          <path
            d="M20 5L23.8 16.2L35 20L23.8 23.8L20 35L16.2 23.8L5 20L16.2 16.2L20 5Z"
            fill="#F5B942"
          />
          <circle cx="20" cy="20" r="3.2" fill="#111827" stroke="#39B98A" strokeWidth="1.8" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-none min-w-0">
          <div className="truncate font-heading text-sm sm:text-lg font-bold tracking-wide text-cream">
            CAMPUS <span className="text-gold">QUEST</span>
          </div>
          <div className="mt-0.5 truncate text-[9px] sm:text-[10px] font-medium tracking-[0.14em] sm:tracking-[0.18em] uppercase text-cream/55">
            LJCCA • Ahmedabad
          </div>
        </div>
      )}
    </div>
  );
};
