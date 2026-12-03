import {
  createDefaultAppState,
  createDefaultClassWorkspace,
} from '../data/defaultData';
import { inferGradeLevelFromClassPhase } from '../data/gradePresets';
import type {
  AppState,
  AssessmentRepository,
  ClassWorkspaceData,
  GradeLevelKey,
} from '../types/assessment';

const STORAGE_KEY = 'rekap_nilai_sd_ppa2025_v1';

const ALL_GRADES: GradeLevelKey[] = [
  'kelas_1',
  'kelas_2',
  'kelas_3',
  'kelas_4',
  'kelas_5',
  'kelas_6',
];

function normalizeLoadedState(parsed: Partial<AppState>): AppState | null {
  if (
    !parsed ||
    !parsed.settings ||
    !Array.isArray(parsed.subjects) ||
    !Array.isArray(parsed.students) ||
    !parsed.records ||
    !parsed.adjustments
  ) {
    return null;
  }

  const gradeLevel: GradeLevelKey =
    parsed.settings.gradeLevel ??
    inferGradeLevelFromClassPhase(parsed.settings.classPhase || '');

  const normalizedAdjustments = { ...parsed.adjustments };
  for (const subj of parsed.subjects) {
    const currentAdj = normalizedAdjustments[subj.id];
    if (currentAdj) {
      normalizedAdjustments[subj.id] = {
        ...currentAdj,
        sasFloorEnabled: currentAdj.sasFloorEnabled ?? false,
        sasMinFloor: currentAdj.sasMinFloor ?? 65,
        sasKatrolMode:
          currentAdj.sasKatrolMode ??
          (currentAdj.sasFloorEnabled ? 'scale_floor' : 'off'),
        sasTargetMax: currentAdj.sasTargetMax ?? 96,
        sasScaleFactor: currentAdj.sasScaleFactor ?? 1.45,
        sasTpBlendWeight: currentAdj.sasTpBlendWeight ?? 65,
      };
    }
  }

  const normalizedSettings = {
    ...parsed.settings,
    gradeLevel,
  };

  const classes = {} as Record<GradeLevelKey, ClassWorkspaceData>;
  for (const key of ALL_GRADES) {
    const existingClass = parsed.classes?.[key];
    if (existingClass && Array.isArray(existingClass.subjects) && Array.isArray(existingClass.students)) {
      classes[key] = {
        ...existingClass,
        markdownNotes: existingClass.markdownNotes ?? '',
      };
    } else if (key === gradeLevel) {
      classes[key] = {
        gradeLevel: key,
        classPhase: normalizedSettings.classPhase,
        subjects: parsed.subjects,
        students: parsed.students,
        records: parsed.records,
        adjustments: normalizedAdjustments,
        markdownNotes: '',
      };
    } else {
      classes[key] = createDefaultClassWorkspace(key, normalizedSettings);
    }
  }

  const activeClass = classes[gradeLevel];

  return {
    version: 2,
    settings: normalizedSettings,
    subjects: activeClass.subjects,
    students: activeClass.students,
    records: activeClass.records,
    adjustments: activeClass.adjustments,
    classes,
    updatedAt: parsed.updatedAt ?? new Date().toISOString(),
  };
}

/**
 * Implementasi repositori berbasis localStorage.
 * Antarmuka AssessmentRepository dibuat seragam agar mudah diganti dengan
 * implementasi SupabaseRepository pada tahap integrasi database berikutnya.
 */
export class LocalStorageAssessmentRepository implements AssessmentRepository {
  load(): AppState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createDefaultAppState();
        this.save(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw) as Partial<AppState>;
      const normalized = normalizeLoadedState(parsed);
      if (!normalized) {
        const fallback = createDefaultAppState();
        this.save(fallback);
        return fallback;
      }
      return normalized;
    } catch {
      return createDefaultAppState();
    }
  }

  save(state: AppState): void {
    try {
      const payload: AppState = {
        ...state,
        updatedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Abaikan apabila kuota penyimpanan browser penuh atau mode privat membatasi akses
    }
  }

  reset(): AppState {
    const fresh = createDefaultAppState();
    this.save(fresh);
    return fresh;
  }
}

export const assessmentRepository = new LocalStorageAssessmentRepository();

export function downloadJsonBackup(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const datePart = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `Cadangan_Rekap_Nilai_SD_${datePart}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseJsonBackup(rawText: string): AppState | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<AppState>;
    const normalized = normalizeLoadedState(parsed);
    if (!normalized) return null;
    return {
      ...normalized,
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
