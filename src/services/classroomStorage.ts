import { defaultClass15Config } from '@/data/classrooms/class15';
import { defaultClass16Config } from '@/data/classrooms/class16';
import { defaultClass17Config } from '@/data/classrooms/class17';
import type { ClassroomConfig, ClassroomId } from '@/types/classroom';

const CLASSROOM_STORAGE_KEY = 'cq_ljcca_classroom_configs_v1';
export const CLASSROOM_UPDATED_EVENT = 'cq-classrooms-updated';

const DEFAULTS: Record<ClassroomId, ClassroomConfig> = {
  'class-15': defaultClass15Config,
  'class-16': defaultClass16Config,
  'class-17': defaultClass17Config,
};

function clone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export function formatBenchId(rowNumber: number, benchNumber: number): string {
  return `R${rowNumber}-B${benchNumber}`;
}

export function isValidBenchPosition(
  classroom: ClassroomConfig,
  rowNumber: number,
  benchNumber: number
): boolean {
  const row = classroom.rows.find((r) => r.rowNumber === rowNumber);
  if (!row) return false;
  return Number.isInteger(benchNumber) && benchNumber >= 1 && benchNumber <= row.benchCount;
}

export function loadAllClassrooms(): Record<ClassroomId, ClassroomConfig> {
  try {
    const raw = localStorage.getItem(CLASSROOM_STORAGE_KEY);
    if (!raw) {
      return {
        'class-15': clone(defaultClass15Config),
        'class-16': clone(defaultClass16Config),
        'class-17': clone(defaultClass17Config),
      };
    }
    const parsed = JSON.parse(raw) as Partial<Record<ClassroomId, ClassroomConfig>>;
    return {
      'class-15': parsed['class-15'] ?? clone(defaultClass15Config),
      'class-16': parsed['class-16'] ?? clone(defaultClass16Config),
      'class-17': parsed['class-17'] ?? clone(defaultClass17Config),
    };
  } catch {
    return {
      'class-15': clone(defaultClass15Config),
      'class-16': clone(defaultClass16Config),
      'class-17': clone(defaultClass17Config),
    };
  }
}

export function getClassroomConfig(classroomId: ClassroomId): ClassroomConfig {
  const all = loadAllClassrooms();
  return all[classroomId] ?? clone(DEFAULTS[classroomId]);
}

export function saveClassroomConfig(config: ClassroomConfig): ClassroomConfig {
  const all = loadAllClassrooms();
  const updated: ClassroomConfig = {
    ...clone(config),
    updatedAt: new Date().toISOString(),
  };

  if (updated.cluePlacement) {
    if (
      !isValidBenchPosition(
        updated,
        updated.cluePlacement.rowNumber,
        updated.cluePlacement.benchNumber
      )
    ) {
      updated.cluePlacement = null;
    } else {
      updated.cluePlacement.uniqueCode = formatBenchId(
        updated.cluePlacement.rowNumber,
        updated.cluePlacement.benchNumber
      );
    }
  }

  all[updated.id] = updated;
  try {
    localStorage.setItem(CLASSROOM_STORAGE_KEY, JSON.stringify(all));
    window.dispatchEvent(
      new CustomEvent(CLASSROOM_UPDATED_EVENT, { detail: { classroomId: updated.id } })
    );
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function resetClassroomConfig(classroomId: ClassroomId): ClassroomConfig {
  return saveClassroomConfig(clone(DEFAULTS[classroomId]));
}
