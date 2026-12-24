import type { StaircaseConnection } from '@/types/map';

/**
 * Configurable vertical staircase connections between Ground Floor and First Floor.
 * Edit these entries if stairwell orientations or floor connections are updated later.
 */
export const staircaseConnections: StaircaseConnection[] = [
  {
    id: 'conn-main-central-stairs',
    fromFloor: 'ground',
    fromStaircaseId: 'gf-main-staircase',
    toFloor: 'first',
    toStaircaseId: 'ff-main-arrival',
    directionLabel: 'UP TO FIRST FLOOR',
    fromPanelTitle: 'Go to First Floor',
    fromPanelSubtitle:
      'Main central staircase rises from the Ground Floor central foyer directly to the First Floor arrival landing.',
    fromActionLabel: 'Switch to First Floor',
    toPanelTitle: 'Connected to Ground Floor',
    toPanelSubtitle:
      'Arrival landing from the Ground Floor main central staircase. Opens into the First Floor central open area.',
    toActionLabel: 'Return to Ground Floor',
  },
];

export function findConnectionForStaircase(
  staircaseId: string
): { connection: StaircaseConnection; role: 'origin' | 'destination' } | null {
  for (const conn of staircaseConnections) {
    if (conn.fromStaircaseId === staircaseId) {
      return { connection: conn, role: 'origin' };
    }
    if (conn.toStaircaseId === staircaseId) {
      return { connection: conn, role: 'destination' };
    }
  }
  return null;
}
