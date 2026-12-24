import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Compass, DoorOpen, MapPin } from 'lucide-react';
import { PlayerNavbar } from '@/components/common/PlayerNavbar';
import { CampusMap } from '@/components/map/CampusMap';
import { playerApi } from '@/services/api';
import { isLocalSandboxActive, isSupabaseConfigured } from '@/services/supabase';
import type { FloorId } from '@/types/game';
import type { MapCheckpointPin } from '@/types/map';
import { getPlayerSessionToken } from '@/utils/session';

export const MapPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const hasSession = Boolean(getPlayerSessionToken());
  const paramFloor = searchParams.get('floor') === 'first' ? 'first' : undefined;
  const paramHighlight = searchParams.get('highlight') || undefined;

  const { data: gameState } = useQuery({
    queryKey: ['map-game-state'],
    queryFn: () => playerApi.getGameState(),
    enabled: (isSupabaseConfigured || isLocalSandboxActive) && hasSession,
  });

  const pins: MapCheckpointPin[] = useMemo(() => {
    const result: MapCheckpointPin[] = [];
    for (const item of gameState?.completedCheckpoints ?? []) {
      if (item.checkpoint) {
        result.push({
          id: `done-${item.stageId}`,
          label: `Cleared: ${item.checkpoint.name}`,
          floor: item.checkpoint.floor,
          x: item.checkpoint.map_position?.x ?? 9,
          y: item.checkpoint.map_position?.y ?? 14,
          roomId: item.checkpoint.map_position?.roomId,
          state: 'completed',
        });
      }
    }
    if (gameState?.revealedCheckpoint) {
      const cp = gameState.revealedCheckpoint;
      result.push({
        id: `active-${cp.id}`,
        label: `Current Target: ${cp.name}`,
        description: cp.description,
        floor: cp.floor,
        x: cp.mapPosition?.x ?? 9,
        y: cp.mapPosition?.y ?? 14,
        roomId: cp.mapPosition?.roomId,
        state: 'active',
      });
    }
    return result;
  }, [gameState]);

  return (
    <div className="min-h-screen bg-navy bg-quest-radial text-cream pb-10 sm:pb-14">
      <PlayerNavbar />

      <main className="mx-auto max-w-6xl px-3 sm:px-4 pt-4 sm:pt-6 space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-widest text-gold">
              <Compass className="h-4 w-4" />
              <span>LJCCA Interactive Navigation</span>
            </div>
            <h1 className="mt-1 font-heading text-2xl font-bold text-cream sm:text-3xl">
              2.5D Campus Map
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-cream/65">
              Switch between Ground Floor and First Floor, drag to pan, zoom in, or tap any room
              for details.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/labs/lab-18" className="quest-btn-secondary py-2 px-3.5 text-xs">
              <DoorOpen className="h-3.5 w-3.5 text-emerald" />
              Lab 18 Interior
            </Link>
            <Link to="/labs/lab-19" className="quest-btn-secondary py-2 px-3.5 text-xs">
              <DoorOpen className="h-3.5 w-3.5 text-emerald" />
              Lab 19 Interior
            </Link>
            {hasSession && (
              <Link to="/game" className="quest-btn-secondary py-2 px-3.5 text-xs">
                <ArrowLeft className="h-3.5 w-3.5 text-gold" />
                Back to Game
              </Link>
            )}
          </div>
        </div>

        <CampusMap
          initialFloor={(paramFloor ?? gameState?.revealedCheckpoint?.floor ?? 'ground') as FloorId}
          pins={pins}
          highlightedRoomId={paramHighlight ?? gameState?.revealedCheckpoint?.mapPosition?.roomId}
          heightClass="h-[74svh] min-h-[430px] max-h-[640px] sm:h-[600px]"
        />

        {/* Floor & Staircase Key */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="quest-card p-4">
            <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-wider text-gold">
              <MapPin className="h-4 w-4" />
              <span>Ground Floor Layout</span>
            </div>
            <p className="mt-2 text-xs text-cream/75 leading-relaxed">
              Left: <strong>Library</strong>, West <strong>Admin</strong>,{' '}
              <strong>Washroom</strong> &amp; <strong>Main Entrance</strong>. Center:{' '}
              <strong>Main Admin</strong>, <strong>Open Area</strong> &amp;{' '}
              <strong>Main Staircase</strong>. Right: <strong>Staff Room</strong>, editable room
              &amp; <strong>Lab</strong>.
            </p>
          </div>
          <div className="quest-card p-4">
            <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-wider text-emerald">
              <MapPin className="h-4 w-4" />
              <span>Staircase Floor Link</span>
            </div>
            <p className="mt-2 text-xs text-cream/75 leading-relaxed">
              Tap the <strong>Main Staircase</strong> (<em>UP TO FIRST FLOOR</em>) or the First
              Floor landing (<em>ARRIVAL FROM GROUND FLOOR</em>) to jump directly between levels.
            </p>
          </div>
          <div className="quest-card p-4">
            <div className="flex items-center gap-2 text-xs font-heading font-semibold uppercase tracking-wider text-gold">
              <MapPin className="h-4 w-4" />
              <span>First Floor Layout</span>
            </div>
            <p className="mt-2 text-xs text-cream/75 leading-relaxed">
              Left: <strong>Class 17</strong>, <strong>Class 16</strong>, <strong>Class 15</strong>{' '}
              &amp; <strong>BCA Staff Room</strong>. Center:{' '}
              <strong>Open Area</strong> &amp; <strong>Bag Store</strong>. Right: <strong>Lab 18</strong>,{' '}
              <strong>Lab 19</strong> &amp; <strong>BBA Staff Room</strong>.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
