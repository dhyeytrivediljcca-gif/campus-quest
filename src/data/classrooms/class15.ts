import type { ClassroomConfig } from '@/types/classroom';

/**
 * Classroom 15 Interior Configuration (4 rows × 12 benches = 48 benches).
 * Independent and editable via Admin Panel (Classroom Management) in LocalStorage.
 */
export const defaultClass15Config: ClassroomConfig = {
  id: 'class-15',
  name: 'Class 15',
  floor: 'first',
  floorLabel: 'First Floor',
  description:
    'First Floor left-wing lecture classroom with 4 parallel bench rows (12 benches each, 48 total), front blackboard, and teacher desk.',
  blackboardLabel: 'BLACKBOARD / WHITEBOARD',
  doorSide: 'right-front',
  rows: [
    { id: 'c15-row-1', rowNumber: 1, label: 'Row 1', benchCount: 12 },
    { id: 'c15-row-2', rowNumber: 2, label: 'Row 2', benchCount: 12 },
    { id: 'c15-row-3', rowNumber: 3, label: 'Row 3', benchCount: 12 },
    { id: 'c15-row-4', rowNumber: 4, label: 'Row 4', benchCount: 12 },
  ],
  cluePlacement: {
    id: 'clue-class-15',
    rowNumber: 2,
    benchNumber: 7,
    uniqueCode: 'R2-B7',
    status: 'active',
    note: 'Look underneath the bench desk surface at Row 2 — Bench 7 (R2-B7).',
    updatedAt: '2026-12-23T00:00:00.000Z',
  },
  updatedAt: '2026-12-23T00:00:00.000Z',
};
