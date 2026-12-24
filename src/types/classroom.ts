import type { FloorId } from './game';

export type ClassroomId = 'class-15' | 'class-16' | 'class-17';
export type ClassroomDoorSide = 'right-front' | 'left-front' | 'right-back' | 'left-back';

export interface ClassroomRowConfig {
  id: string;
  rowNumber: 1 | 2 | 3 | 4;
  label: string;
  benchCount: number; // 12 benches per row
}

export interface ClassroomCluePlacement {
  id: string;
  rowNumber: 1 | 2 | 3 | 4;
  benchNumber: number; // 1..12
  uniqueCode: string; // e.g., "R2-B7"
  status: 'active' | 'disabled';
  note?: string;
  updatedAt: string;
}

export interface ClassroomConfig {
  id: ClassroomId;
  name: string;
  floor: FloorId;
  floorLabel: string;
  description: string;
  blackboardLabel: string;
  doorSide: ClassroomDoorSide;
  rows: ClassroomRowConfig[];
  cluePlacement: ClassroomCluePlacement | null;
  updatedAt: string;
}
