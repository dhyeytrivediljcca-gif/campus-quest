import type { FloorId } from './game';

export type RoomKind =
  | 'library'
  | 'admin'
  | 'open-space'
  | 'staff'
  | 'lab'
  | 'classroom'
  | 'washroom'
  | 'entrance'
  | 'bag-store'
  | 'corridor'
  | 'editable';

export type DoorSide = 'top' | 'bottom' | 'left' | 'right';

export interface DoorOpening {
  side: DoorSide;
  /** Normalized offset along the wall (0.15 to 0.85) */
  offset: number;
  /** Width in logical grid units */
  width: number;
}

export interface MapRoomConfig {
  id: string;
  name: string;
  shortLabel?: string;
  category: string;
  kind: RoomKind;
  floor: FloorId;
  gx: number;
  gy: number;
  gw: number;
  gd: number;
  baseZ?: number;
  height: number;
  description: string;
  isEditableName?: boolean;
  door?: DoorOpening;
  /** Optional indoor lab route/view identifier (e.g., 'lab-18' | 'lab-19') */
  labId?: 'lab-18' | 'lab-19';
  /** Optional indoor classroom route/view identifier */
  classroomId?: 'class-15' | 'class-16' | 'class-17';
  /** Legacy room IDs mapped to this room for backward compatibility */
  legacyIds?: string[];
  markerGrid?: { gx: number; gy: number; z?: number };
}

export interface MapStaircaseConfig {
  id: string;
  name: string;
  floor: FloorId;
  gx: number;
  gy: number;
  gw: number;
  gd: number;
  landingGx: number;
  landingGy: number;
  landingGw: number;
  landingGd: number;
  steps: number;
  ascendDirection: 'north' | 'south';
  badgeText: string;
  badgeDy?: number;
  subBadgeText?: string;
  connectionId?: string;
  isConfigurableSecondary?: boolean;
  description: string;
}

export interface MapPathPoint {
  gx: number;
  gy: number;
  z?: number;
}

export interface MapPathConfig {
  id: string;
  label: string;
  points: MapPathPoint[];
  dashed?: boolean;
  showArrowEnd?: boolean;
}

export interface StaircaseConnection {
  id: string;
  fromFloor: FloorId;
  fromStaircaseId: string;
  toFloor: FloorId;
  toStaircaseId: string;
  directionLabel: string;
  fromPanelTitle: string;
  fromPanelSubtitle: string;
  fromActionLabel: string;
  toPanelTitle: string;
  toPanelSubtitle: string;
  toActionLabel: string;
}

export interface FloorMapConfig {
  floor: FloorId;
  title: string;
  subtitle: string;
  disclaimer: string;
  viewBox: { width: number; height: number };
  gridBounds: { cols: number; rows: number };
  footprint: { gx: number; gy: number; gw: number; gd: number };
  rooms: MapRoomConfig[];
  staircases: MapStaircaseConfig[];
  paths: MapPathConfig[];
}

export interface MapCheckpointPin {
  id: string;
  label: string;
  description?: string;
  floor: FloorId;
  x: number;
  y: number;
  z?: number;
  roomId?: string;
  state: 'active' | 'completed' | 'locked' | 'preview';
}
