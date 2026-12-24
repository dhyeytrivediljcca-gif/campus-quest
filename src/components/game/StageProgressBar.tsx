import React from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';

interface StageProgressBarProps {
  totalStages: number;
  currentStageNumber: number;
  completedCount: number;
  isCompleted: boolean;
}

export const StageProgressBar: React.FC<StageProgressBarProps> = ({
  totalStages,
  currentStageNumber,
  completedCount,
  isCompleted,
}) => {
  const count = Math.max(totalStages, 1);

  return (
    <div className="quest-card p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-heading">
        <span className="uppercase tracking-wider text-cream/65">Expedition Progress</span>
        <span className="font-semibold text-gold">
          {isCompleted
            ? `All ${count} Stages Cleared`
            : `Stage ${currentStageNumber} of ${count} • ${completedCount} Verified`}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5">
        {Array.from({ length: count }).map((_, idx) => {
          const num = idx + 1;
          const done = isCompleted || num < currentStageNumber;
          const active = !isCompleted && num === currentStageNumber;

          return (
            <React.Fragment key={num}>
              <div
                aria-label={`Stage ${num}${done ? ' completed' : active ? ' active' : ' locked'}`}
                className={`flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-heading font-bold transition-all ${
                  done
                    ? 'border-emerald/50 bg-emerald/20 text-emerald'
                    : active
                      ? 'border-gold bg-gold text-navy shadow-gold-glow'
                      : 'border-cream/15 bg-navy-900 text-cream/40'
                }`}
              >
                {done ? (
                  <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                ) : active ? (
                  <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                ) : (
                  <Lock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                )}
              </div>
              {idx < count - 1 && (
                <div className="h-1 min-w-[14px] flex-1 overflow-hidden rounded-full bg-navy-900">
                  <div
                    className={`h-full transition-all duration-500 ${
                      done ? 'w-full bg-emerald' : active ? 'w-1/2 bg-gold/60' : 'w-0'
                    }`}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
