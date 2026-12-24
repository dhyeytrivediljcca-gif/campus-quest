import React, { useMemo } from 'react';
import { groundFloorMap } from '@/data/maps/groundFloor';
import type { MapCheckpointPin, MapRoomConfig, MapStaircaseConfig } from '@/types/map';
import { isoProject, polygonPoints } from './isoMath';
import { MapMarker } from './MapMarker';
import { MapRoom } from './MapRoom';
import { MapStaircase } from './MapStaircase';

interface FloorLayerProps {
  pins: MapCheckpointPin[];
  highlightedRoomId?: string;
  selectedRoomId?: string | null;
  highlightedStaircaseId?: string | null;
  selectedStaircaseId?: string | null;
  onSelectRoom?: (room: MapRoomConfig) => void;
  onSelectStaircase?: (stair: MapStaircaseConfig) => void;
  onSelectPin?: (pin: MapCheckpointPin) => void;
}

function matchesRoom(room: MapRoomConfig, targetId?: string | null): boolean {
  if (!targetId) return false;
  return room.id === targetId || Boolean(room.legacyIds?.includes(targetId));
}

export const GroundFloorMap: React.FC<FloorLayerProps> = ({
  pins,
  highlightedRoomId,
  selectedRoomId,
  highlightedStaircaseId,
  selectedStaircaseId,
  onSelectRoom,
  onSelectStaircase,
  onSelectPin,
}) => {
  const { footprint, gridBounds, rooms, staircases, paths } = groundFloorMap;

  const slabN = isoProject(footprint.gx, footprint.gy, 0);
  const slabE = isoProject(footprint.gx + footprint.gw, footprint.gy, 0);
  const slabS = isoProject(footprint.gx + footprint.gw, footprint.gy + footprint.gd, 0);
  const slabW = isoProject(footprint.gx, footprint.gy + footprint.gd, 0);

  const slabDepth = 14;
  const botE = isoProject(footprint.gx + footprint.gw, footprint.gy, -slabDepth);
  const botS = isoProject(footprint.gx + footprint.gw, footprint.gy + footprint.gd, -slabDepth);
  const botW = isoProject(footprint.gx, footprint.gy + footprint.gd, -slabDepth);

  // Sort rooms back-to-front by gy so nearer walls cleanly occlude farther ones
  const sortedRooms = useMemo(
    () =>
      [...rooms].sort((a, b) => {
        const yDiff = a.gy + a.gd - (b.gy + b.gd);
        if (Math.abs(yDiff) > 0.25) return yDiff;
        return a.gx - b.gx;
      }),
    [rooms]
  );

  // Resolve pin positions & z-heights
  const resolvedPins = useMemo(
    () =>
      pins.map((pin) => {
        const matched = rooms.find((r) => matchesRoom(r, pin.roomId));
        return {
          ...pin,
          x: matched?.markerGrid?.gx ?? pin.x,
          y: matched?.markerGrid?.gy ?? pin.y,
          z: pin.z ?? matched?.markerGrid?.z ?? (matched ? matched.height : 20),
        };
      }),
    [pins, rooms]
  );

  return (
    <g>
      {/* Building Architectural Base Slab */}
      <polygon points={polygonPoints([slabW, slabS, botS, botW])} fill="#0F172A" stroke="#1E293B" />
      <polygon points={polygonPoints([slabS, slabE, botE, botS])} fill="#0A101E" stroke="#1E293B" />
      <polygon
        points={polygonPoints([slabN, slabE, slabS, slabW])}
        fill="#131D31"
        stroke="#475569"
        strokeWidth={1.4}
      />

      {/* Subtle architectural floor grid */}
      {Array.from({ length: gridBounds.cols + 1 }).map((_, i) => {
        const p1 = isoProject(i, footprint.gy, 0);
        const p2 = isoProject(i, footprint.gy + footprint.gd, 0);
        return (
          <line
            key={`gx-${i}`}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke="#FFF8E9"
            strokeOpacity={0.035}
            strokeWidth={0.7}
          />
        );
      })}
      {Array.from({ length: gridBounds.rows + 1 }).map((_, i) => {
        const p1 = isoProject(footprint.gx, i, 0);
        const p2 = isoProject(footprint.gx + footprint.gw, i, 0);
        return (
          <line
            key={`gy-${i}`}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke="#FFF8E9"
            strokeOpacity={0.035}
            strokeWidth={0.7}
          />
        );
      })}

      {/* Navigational Corridor Guidance Paths */}
      {paths.map((path) => {
        const pts = path.points.map((pt) => isoProject(pt.gx, pt.gy, pt.z ?? 2));
        const d = pts
          .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
          .join(' ');
        return (
          <path
            key={path.id}
            d={d}
            fill="none"
            stroke="#39B98A"
            strokeOpacity={0.55}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={path.dashed ? '5 5' : undefined}
            className="pointer-events-none"
          />
        );
      })}

      {/* Rooms back-to-front */}
      {sortedRooms.map((room) => (
        <MapRoom
          key={room.id}
          room={room}
          isHighlighted={
            matchesRoom(room, highlightedRoomId) ||
            pins.some((p) => p.state === 'active' && matchesRoom(room, p.roomId))
          }
          isSelected={selectedRoomId === room.id}
          onSelect={onSelectRoom}
        />
      ))}

      {/* Main Ground Floor Staircase (Lower-central) */}
      {staircases.map((stair) => (
        <MapStaircase
          key={stair.id}
          stair={stair}
          isHighlighted={highlightedStaircaseId === stair.id}
          isSelected={selectedStaircaseId === stair.id}
          onSelect={onSelectStaircase}
        />
      ))}

      {/* Checkpoint Pins */}
      {resolvedPins.map((pin) => (
        <MapMarker key={pin.id} pin={pin} onClick={onSelectPin} />
      ))}
    </g>
  );
};
