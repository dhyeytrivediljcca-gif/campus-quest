import type { ClassroomConfig } from '@/types/classroom';

/**
 * Classroom 16 Interior Configuration (4 rows × 12 benches = 48 benches).
 * Independent and editable via Admin Panel (Classroom Management) in LocalStorage.
 */
export const defaultClass16Config: ClassroomConfig = {
  id: 'class-16',
  name: 'Class 16',
  floor: 'first',
  floorLabel: 'First Floor',
  description:
    'First Floor left-wing lecture classroom with 4 parallel bench rows (12 benches each, 48 total), front teaching podium, and blackboard.',
  blackboardLabel: 'BLACKBOARD / WHITEBOARD',
  doorSide: 'right-front',
  rows: [
    { id: 'c16-row-1', rowNumber: 1, label: 'Row 1', benchCount: 12 },
    { id: 'c16-row-2', rowNumber: 2, label: 'Row 2', benchCount: 12 },
    { id: 'c16-row-3', rowNumber: 3, label: 'Row 3', benchCount: 12 },
    { id: 'c16-row-4', rowNumber: 4, label: 'Row 4', benchCount: 12 },
  ],
  cluePlacement: {
    id: 'clue-class-16',
    rowNumber: 4,
    benchNumber: 3,
    uniqueCode: 'R4-B3',
    status: 'active',
    note: 'Inspect the bench side frame at Row 4 — Bench 3 (R4-B3).',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
  updatedAt: '2026-12-23T00:00:00.000Z',
};
