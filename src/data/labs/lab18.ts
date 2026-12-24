import type { LabConfig } from '@/types/lab';

/**
 * Default configurable interior layout for Lab 18 (3 double-sided rows × 20 positions = 60 computers).
 * Editable from the Admin Panel (Indoor Lab Management) and persisted in LocalStorage.
 */
export const defaultLab18Config: LabConfig = {
  id: 'lab-18',
  name: 'Lab 18',
  floor: 'first',
  floorLabel: 'First Floor',
  description:
    'Computer Lab 18 on the First Floor upper-right wing. Features three numbered workstation rows, an entrance door, and an instructor desk.',
  entrancePosition: 'bottom-right',
  hasAdminDesk: true,
  rows: [
    {
      id: 'lab18-row-1',
      label: 'Row 1',
      seatCount: 20,
      startNumber: 1,
      numberingDirection: 'top-to-bottom',
      doubleSided: true,
    },
    {
      id: 'lab18-row-2',
      label: 'Row 2',
      seatCount: 20,
      startNumber: 1,
      numberingDirection: 'top-to-bottom',
      doubleSided: true,
    },
    {
      id: 'lab18-row-3',
      label: 'Row 3',
      seatCount: 20,
      startNumber: 1,
      numberingDirection: 'top-to-bottom',
      doubleSided: true,
    },
  ],
  cluePlacement: {
    id: 'clue-lab-18',
    rowId: 'lab18-row-2',
    positionNumber: 7,
    status: 'active',
    note: 'Look carefully near the workstation at Row 2 — Position 7.',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
  updatedAt: '2026-12-23T00:00:00.000Z',
};
