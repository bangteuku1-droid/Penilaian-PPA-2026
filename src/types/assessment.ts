export type GradeLevelKey =
  | 'kelas_1'
  | 'kelas_2'
  | 'kelas_3'
  | 'kelas_4'
  | 'kelas_5'
  | 'kelas_6';

export interface SchoolSettings {
  schoolName: string;
  npsn: string;
  gradeLevel: GradeLevelKey;
  classPhase: string;
  academicYearSemester: string;
  teacherName: string;
  teacherNip: string;
  principalName: string;
  principalNip: string;
  globalKktp: number;
  weightLingkupMateri: number;
  weightSas: number;
}

export interface TopicGroup {
  id: string;
  code: string;
  title: string;
  summary: string;
}

export interface Subject {
  id: string;
  name: string;
  shortName: string;
  customKktp: number | null;
  topicGroups: TopicGroup[];
}

export interface Student {
  id: string;
  name: string;
  nisn: string;
  generalFormativeNote: string;
}

export interface TopicScoreEntry {
  score: number | null;
  needsReinforcement: boolean;
}

export interface StudentSubjectRecord {
  studentId: string;
  subjectId: string;
  topicScores: Record<string, TopicScoreEntry>;
  sasScore: number | null;
  formativeNote: string;
  reportDescription: string;
  isCustomDescription: boolean;
}

export type AdjustmentMode = 'scale_floor' | 'proportional_range';

export type SasKatrolMode = 'off' | 'range_convert' | 'scale_floor' | 'tp_blend';

export interface SubjectAdjustmentConfig {
  enabled: boolean;
  appliedToFinal: boolean;
  mode: AdjustmentMode;
  scaleFactor: number;
  minFloor: number;
  maxCap: number;
  sasFloorEnabled: boolean;
  sasMinFloor: number;
  sasKatrolMode: SasKatrolMode;
  sasTargetMax: number;
  sasScaleFactor: number;
  sasTpBlendWeight: number;
}

export interface ClassWorkspaceData {
  gradeLevel: GradeLevelKey;
  classPhase: string;
  subjects: Subject[];
  students: Student[];
  records: Record<string, StudentSubjectRecord>;
  adjustments: Record<string, SubjectAdjustmentConfig>;
  markdownNotes: string;
}

export interface AppState {
  version: number;
  settings: SchoolSettings;
  subjects: Subject[];
  students: Student[];
  records: Record<string, StudentSubjectRecord>;
  adjustments: Record<string, SubjectAdjustmentConfig>;
  classes: Record<GradeLevelKey, ClassWorkspaceData>;
  updatedAt: string;
}

export type MainTab = 'input' | 'deskripsi' | 'rekap' | 'master' | 'pengaturan';

export type PrintDocumentType = 'rekap_5_mapel' | 'nilai_mapel' | 'deskripsi_mapel';

export interface AssessmentRepository {
  load(): Promise<AppState> | AppState;
  save(state: AppState): Promise<void> | void;
  reset(): Promise<AppState> | AppState;
}
