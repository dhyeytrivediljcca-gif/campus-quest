import { defaultLab18Config } from '@/data/labs/lab18';
import { defaultLab19Config } from '@/data/labs/lab19';
import type { LabConfig, LabId, LabRowConfig } from '@/types/lab';

const LAB_STORAGE_KEY = 'cq_ljcca_lab_configs_v1';
export const LAB_UPDATED_EVENT = 'cq-labs-updated';

const DEFAULTS: Record<LabId, LabConfig> = {
  'lab-18': defaultLab18Config,
  'lab-19': defaultLab19Config,
};

function clone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export function getRowPositionNumbers(row: LabRowConfig): number[] {
  const nums = Array.from({ length: row.seatCount }, (_, i) => row.startNumber + i);
  return row.numberingDirection === 'bottom-to-top' ? nums.reverse() : nums;
}

export function isValidCluePosition(
  lab: LabConfig,
  rowId: string,
  positionNumber: number
): boolean {
  const row = lab.rows.find((r) => r.id === rowId);
  if (!row) return false;
  const min = row.startNumber;
  const max = row.startNumber + row.seatCount - 1;
  return Number.isInteger(positionNumber) && positionNumber >= min && positionNumber <= max;
}

function upgradeLegacyRows(config: LabConfig): LabConfig {
  const needsUpgrade = config.rows.some((r) => r.doubleSided === undefined);
  if (!needsUpgrade) return config;
  return {
    ...config,
    rows: config.rows.map((r) =>
      r.doubleSided === undefined
        ? {
            ...r,
            doubleSided: true,
            seatCount: r.seatCount === 10 ? 20 : r.seatCount,
          }
        : r
    ),
  };
}

export function loadAllLabs(): Record<LabId, LabConfig> {
  try {
    const raw = localStorage.getItem(LAB_STORAGE_KEY);
    if (!raw) {
      return {
        'lab-18': clone(defaultLab18Config),
        'lab-19': clone(defaultLab19Config),
      };
    }
    const parsed = JSON.parse(raw) as Partial<Record<LabId, LabConfig>>;
    return {
      'lab-18': parsed['lab-18'] ? upgradeLegacyRows(parsed['lab-18']) : clone(defaultLab18Config),
      'lab-19': parsed['lab-19'] ? upgradeLegacyRows(parsed['lab-19']) : clone(defaultLab19Config),
    };
  } catch {
    return {
      'lab-18': clone(defaultLab18Config),
      'lab-19': clone(defaultLab19Config),
    };
  }
}

export function getLabConfig(labId: LabId): LabConfig {
  const all = loadAllLabs();
  return all[labId] ?? clone(DEFAULTS[labId]);
}

export function saveLabConfig(config: LabConfig): LabConfig {
  const all = loadAllLabs();
  const updated: LabConfig = {
    ...clone(config),
    updatedAt: new Date().toISOString(),
  };

  // Validate clue placement against current rows before saving
  if (updated.cluePlacement) {
    const valid = isValidCluePosition(
      updated,
      updated.cluePlacement.rowId,
      updated.cluePlacement.positionNumber
    );
    if (!valid) {
      updated.cluePlacement = null;
    }
  }

  all[updated.id] = updated;
  try {
    localStorage.setItem(LAB_STORAGE_KEY, JSON.stringify(all));
    window.dispatchEvent(new CustomEvent(LAB_UPDATED_EVENT, { detail: { labId: updated.id } }));
  } catch {
    // Ignore quota errors
  }
  return updated;
}

export function resetLabConfig(labId: LabId): LabConfig {
  return saveLabConfig(clone(DEFAULTS[labId]));
}
