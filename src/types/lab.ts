import type { FloorId } from './game';

export type LabId = 'lab-18' | 'lab-19';
export type LabEntrancePosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
export type SeatNumberingDirection = 'top-to-bottom' | 'bottom-to-top';

export interface LabRowConfig {
  id: string;
  label: string;
  seatCount: number;
  startNumber: number;
  numberingDirection: SeatNumberingDirection;
  /** When true, splits seats evenly on both Left and Right sides of the row bench */
  doubleSided?: boolean;
}

export interface LabCluePlacement {
  id: string;
  rowId: string;
  positionNumber: number;
  status: 'active' | 'disabled';
  note?: string;
  updatedAt: string;
}

export interface LabConfig {
  id: LabId;
  name: string;
  floor: FloorId;
  floorLabel: string;
  description: string;
  entrancePosition: LabEntrancePosition;
  hasAdminDesk: boolean;
  rows: LabRowConfig[];
  cluePlacement: LabCluePlacement | null;
  updatedAt: string;
}
