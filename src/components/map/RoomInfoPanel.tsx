import React from 'react';
import { ArrowDown, ArrowUp, DoorOpen, Layers, MapPin, Navigation, X } from 'lucide-react';
import type { ClassroomId } from '@/types/classroom';
import type { FloorId } from '@/types/game';
import type { LabId } from '@/types/lab';

export type SelectedPanelData =
  | {
      type: 'room';
      name: string;
      floorName: string;
      category: string;
      description: string;
      isEditable?: boolean;
      labId?: LabId;
      classroomId?: ClassroomId;
    }
  | {
      type: 'staircase';
      title: string;
      floorName: string;
      description: string;
      targetFloor?: FloorId;
      actionLabel?: string;
      direction?: 'up' | 'down';
    }
  | {
      type: 'checkpoint';
      name: string;
      floorName: string;
      stateLabel: string;
      description: string;
      labId?: LabId;
      classroomId?: ClassroomId;
    };

interface RoomInfoPanelProps {
  data: SelectedPanelData | null;
  onSwitchFloor?: (floor: FloorId) => void;
  onEnterLab?: (labId: LabId) => void;
  onEnterClassroom?: (classroomId: ClassroomId) => void;
  onClose: () => void;
}

export const RoomInfoPanel: React.FC<RoomInfoPanelProps> = ({
  data,
  onSwitchFloor,
  onEnterLab,
  onEnterClassroom,
  onClose,
}) => {
  if (!data) return null;

  return (
    <div className="w-full rounded-xl border border-gold/30 bg-navy-900/95 p-3 sm:p-3.5">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          {data.type === 'room' && (
            <>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-heading font-semibold uppercase tracking-wider text-gold">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {data.floorName}
                </span>
                <span className="text-cream/35">•</span>
                <span className="text-emerald">{data.category}</span>
              </div>
              <h4 className="mt-1 font-heading text-sm sm:text-base font-bold text-cream">
                {data.name}
              </h4>
              <p className="mt-0.5 text-xs leading-relaxed text-cream/75">{data.description}</p>
              {data.labId && onEnterLab && (
                <button
                  type="button"
                  onClick={() => onEnterLab(data.labId!)}
                  className="quest-btn-emerald mt-2.5 w-full sm:w-auto py-2 px-4 text-xs"
                >
                  <DoorOpen className="h-3.5 w-3.5" />
                  Enter {data.name} Interior
                </button>
              )}
              {data.classroomId && onEnterClassroom && (
                <button
                  type="button"
                  onClick={() => onEnterClassroom(data.classroomId!)}
                  className="quest-btn-emerald mt-2.5 w-full sm:w-auto py-2 px-4 text-xs"
                >
                  <DoorOpen className="h-3.5 w-3.5" />
                  Enter {data.name} Interior
                </button>
              )}
            </>
          )}

          {data.type === 'checkpoint' && (
            <>
              <div className="flex items-center gap-2 text-[11px] font-heading font-semibold uppercase tracking-wider text-emerald">
                <MapPin className="h-3 w-3" />
                <span>
                  {data.floorName} • {data.stateLabel}
                </span>
              </div>
              <h4 className="mt-1 font-heading text-sm sm:text-base font-bold text-cream">
                {data.name}
              </h4>
              <p className="mt-0.5 text-xs leading-relaxed text-cream/75">{data.description}</p>
              {data.labId && onEnterLab && (
                <button
                  type="button"
                  onClick={() => onEnterLab(data.labId!)}
                  className="quest-btn-emerald mt-2.5 w-full sm:w-auto py-2 px-4 text-xs"
                >
                  <DoorOpen className="h-3.5 w-3.5" />
                  View Lab Interior &amp; Clue Spot
                </button>
              )}
              {data.classroomId && onEnterClassroom && (
                <button
                  type="button"
                  onClick={() => onEnterClassroom(data.classroomId!)}
                  className="quest-btn-emerald mt-2.5 w-full sm:w-auto py-2 px-4 text-xs"
                >
                  <DoorOpen className="h-3.5 w-3.5" />
                  View Classroom Interior &amp; Clue Bench
                </button>
              )}
            </>
          )}

          {data.type === 'staircase' && (
            <>
              <div className="flex items-center gap-2 text-[11px] font-heading font-semibold uppercase tracking-wider text-gold">
                {data.direction === 'up' ? (
                  <ArrowUp className="h-3.5 w-3.5 text-emerald" />
                ) : data.direction === 'down' ? (
                  <ArrowDown className="h-3.5 w-3.5 text-emerald" />
                ) : (
                  <Layers className="h-3.5 w-3.5 text-gold" />
                )}
                <span>{data.floorName} • Staircase Connection</span>
              </div>
              <h4 className="mt-1 font-heading text-sm sm:text-base font-bold text-cream">
                {data.title}
              </h4>
              <p className="mt-0.5 text-xs leading-relaxed text-cream/75">{data.description}</p>

              {data.targetFloor && data.actionLabel && onSwitchFloor && (
                <button
                  type="button"
                  onClick={() => onSwitchFloor(data.targetFloor!)}
                  className="quest-btn-primary mt-2.5 w-full sm:w-auto py-2 px-4 text-xs"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  {data.actionLabel}
                </button>
              )}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close details panel"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-cream/65 hover:bg-navy-700 hover:text-cream"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
