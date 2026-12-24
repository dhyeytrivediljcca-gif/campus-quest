import type { ClassroomConfig } from '@/types/classroom';

/**
 * Classroom 17 Interior Configuration (4 rows × 12 benches = 48 benches).
 * Independent and editable via Admin Panel (Classroom Management) in LocalStorage.
 */
export const defaultClass17Config: ClassroomConfig = {
  id: 'class-17',
  name: 'Class 17',
  floor: 'first',
  floorLabel: 'First Floor',
  description:
    'First Floor upper-left classroom beside the main arrival staircase. Features 4 rows × 12 benches (48 benches total).',
  blackboardLabel: 'BLACKBOARD / WHITEBOARD',
  doorSide: 'right-front',
  rows: [
    { id: 'c17-row-1', rowNumber: 1, label: 'Row 1', benchCount: 12 },
    { id: 'c17-row-2', rowNumber: 2, label: 'Row 2', benchCount: 12 },
    { id: 'c17-row-3', rowNumber: 3, label: 'Row 3', benchCount: 12 },
    { id: 'c17-row-4', rowNumber: 4, label: 'Row 4', benchCount: 12 },
  ],
  cluePlacement: {
    id: 'clue-class-17',
    rowNumber: 1,
    benchNumber: 10,
    uniqueCode: 'R1-B10',
    status: 'active',
    note: 'Check the rear corner of Row 1 — Bench 10 (R1-B10) for the paper chit.',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
  updatedAt: '2026-12-23T00:00:00.000Z',
};
