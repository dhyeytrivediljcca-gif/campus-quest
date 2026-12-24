import type { LabConfig } from '@/types/lab';

/**
 * Default configurable interior layout for Lab 19 (3 double-sided rows × 20 positions = 60 computers).
 * Independent from Lab 18 and editable from the Admin Panel (Indoor Lab Management).
 */
export const defaultLab19Config: LabConfig = {
  id: 'lab-19',
  name: 'Lab 19',
  floor: 'first',
  floorLabel: 'First Floor',
  description:
    'Computer Lab 19 on the First Floor right wing. Independently configurable rows, workstations, and physical clue placement.',
  entrancePosition: 'bottom-right',
  hasAdminDesk: true,
  rows: [
    {
      id: 'lab19-row-1',
      label: 'Row 1',
      seatCount: 20,
      startNumber: 1,
      numberingDirection: 'top-to-bottom',
      doubleSided: true,
    },
    {
      id: 'lab19-row-2',
      label: 'Row 2',
      seatCount: 20,
      startNumber: 1,
      numberingDirection: 'top-to-bottom',
      doubleSided: true,
    },
    {
      id: 'lab19-row-3',
      label: 'Row 3',
      seatCount: 20,
      startNumber: 1,
      numberingDirection: 'top-to-bottom',
      doubleSided: true,
    },
  ],
  cluePlacement: {
    id: 'clue-lab-19',
    rowId: 'lab19-row-1',
    positionNumber: 4,
    status: 'active',
    note: 'Inspect the desk surface at Row 1 — Position 4 for the hidden paper chit.',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
  updatedAt: '2026-12-23T00:00:00.000Z',
};
