import type {
  SchoolSettings,
  Student,
  StudentSubjectRecord,
  Subject,
  SubjectAdjustmentConfig,
  TopicGroup,
} from '../types/assessment';

export type SasSeverity = 'none' | 'normal' | 'below_kktp' | 'critical_low';

export interface RawScoreBreakdown {
  rataLM: number | null;
  sas: number | null;
  rawFinal: number | null;
  scoredTopicCount: number;
  hasAnyScore: boolean;
}

export interface StudentSubjectMetrics {
  studentId: string;
  subjectId: string;
  rataLM: number | null;
  sas: number | null;
  simulatedSas: number | null;
  sasSeverity: SasSeverity;
  sasTpGap: number | null;
  rawFinal: number | null;
  simulatedFinal: number | null;
  finalScore: number | null;
  delta: number;
  effectiveKktp: number;
  isTuntasRaw: boolean;
  isTuntasFinal: boolean;
  flaggedTopicCount: number;
  highestTopic: { topic: TopicGroup; score: number } | null;
  lowestTopic: { topic: TopicGroup; score: number } | null;
}

export interface TopicMasteryStats {
  topic: TopicGroup;
  scoredCount: number;
  tuntasCount: number;
  needsReinforcementCount: number;
  averageScore: number | null;
}

export interface SubjectSummaryStats {
  subject: Subject;
  effectiveKktp: number;
  observedMinRaw: number;
  observedMaxRaw: number;
  observedMinSas: number;
  observedMaxSas: number;
  avgRaw: number | null;
  avgSimulated: number | null;
  avgFinal: number | null;
  tuntasRawCount: number;
  tuntasFinalCount: number;
  needsGuidanceCount: number;
  criticalSasCount: number;
  totalScoredStudents: number;
  topicStats: TopicMasteryStats[];
}

export function makeRecordKey(studentId: string, subjectId: string): string {
  return `${studentId}::${subjectId}`;
}

export function getEffectiveKktp(subject: Subject, settings: SchoolSettings): number {
  return subject.customKktp !== null && Number.isFinite(subject.customKktp)
    ? subject.customKktp
    : settings.globalKktp;
}

export function createDefaultAdjustmentConfig(): SubjectAdjustmentConfig {
  return {
    enabled: false,
    appliedToFinal: false,
    mode: 'scale_floor',
    scaleFactor: 1.12,
    minFloor: 68,
    maxCap: 100,
    sasFloorEnabled: false,
    sasMinFloor: 65,
    sasKatrolMode: 'off',
    sasTargetMax: 96,
    sasScaleFactor: 1.45,
    sasTpBlendWeight: 65,
  };
}

export function isAdjustmentActive(config: SubjectAdjustmentConfig): boolean {
  return (
    config.enabled ||
    config.sasFloorEnabled ||
    (config.sasKatrolMode !== undefined && config.sasKatrolMode !== 'off')
  );
}

export function getSasSeverity(
  sas: number | null,
  effectiveKktp: number
): SasSeverity {
  if (sas === null) return 'none';
  if (sas < 50 || sas <= effectiveKktp - 25) return 'critical_low';
  if (sas < effectiveKktp) return 'below_kktp';
  return 'normal';
}

export function computeWeightedScore(
  rataLM: number | null,
  sas: number | null,
  settings: SchoolSettings
): number | null {
  if (rataLM === null && sas === null) return null;

  const wLM = settings.weightLingkupMateri;
  const wSas = settings.weightSas;
  const totalWeight = wLM + wSas || 100;

  let combined: number;
  if (rataLM !== null && sas !== null) {
    combined = Math.round((rataLM * wLM + sas * wSas) / totalWeight);
  } else if (rataLM !== null) {
    combined = Math.round(rataLM);
  } else {
    combined = Math.round(sas as number);
  }

  return clampScore(combined);
}

export function computeRawScore(
  record: StudentSubjectRecord | undefined,
  subject: Subject,
  settings: SchoolSettings
): RawScoreBreakdown {
  if (!record) {
    return {
      rataLM: null,
      sas: null,
      rawFinal: null,
      scoredTopicCount: 0,
      hasAnyScore: false,
    };
  }

  const validTopicScores: number[] = [];
  for (const tg of subject.topicGroups) {
    const entry = record.topicScores[tg.id];
    if (entry && entry.score !== null && Number.isFinite(entry.score)) {
      validTopicScores.push(clampScore(entry.score));
    }
  }

  const rataLM =
    validTopicScores.length > 0
      ? validTopicScores.reduce((acc, v) => acc + v, 0) / validTopicScores.length
      : null;

  const sas =
    record.sasScore !== null && Number.isFinite(record.sasScore)
      ? clampScore(record.sasScore)
      : null;

  const hasAnyScore = rataLM !== null || sas !== null;
  if (!hasAnyScore) {
    return {
      rataLM: null,
      sas: null,
      rawFinal: null,
      scoredTopicCount: 0,
      hasAnyScore: false,
    };
  }

  const rawFinal = computeWeightedScore(rataLM, sas, settings);

  return {
    rataLM: rataLM !== null ? Math.round(rataLM * 10) / 10 : null,
    sas,
    rawFinal,
    scoredTopicCount: validTopicScores.length,
    hasAnyScore: true,
  };
}

export function computeSimulatedScore(
  rawScore: number | null,
  config: SubjectAdjustmentConfig,
  observedMinRaw: number
): number | null {
  if (rawScore === null) return null;

  if (config.mode === 'scale_floor') {
    const scaled = Math.round(rawScore * config.scaleFactor);
    return Math.min(config.maxCap, Math.max(config.minFloor, scaled));
  }

  const safeMin = Math.min(observedMinRaw, 99);
  if (rawScore <= safeMin) {
    return Math.min(config.maxCap, Math.max(config.minFloor, Math.round(config.minFloor)));
  }
  const ratio = (rawScore - safeMin) / (100 - safeMin);
  const mapped = Math.round(config.minFloor + ratio * (config.maxCap - config.minFloor));
  return Math.min(config.maxCap, Math.max(config.minFloor, mapped));
}

export function computeObservedMinMaxSas(
  students: Student[],
  subject: Subject,
  records: Record<string, StudentSubjectRecord>
): { min: number; max: number } {
  const values: number[] = [];
  for (const s of students) {
    const rec = records[makeRecordKey(s.id, subject.id)];
    if (rec && rec.sasScore !== null && Number.isFinite(rec.sasScore)) {
      values.push(clampScore(rec.sasScore));
    }
  }
  if (values.length === 0) return { min: 0, max: 100 };
  return {
    min: Math.min(...values),
    max: Math.max(...values),
  };
}

export function computeSimulatedSas(
  rawSas: number | null,
  rataLM: number | null,
  config: SubjectAdjustmentConfig,
  observedMinSas: number,
  observedMaxSas: number
): number | null {
  if (rawSas === null) return null;

  const effectiveMode =
    config.sasKatrolMode && config.sasKatrolMode !== 'off'
      ? config.sasKatrolMode
      : config.sasFloorEnabled
        ? 'scale_floor'
        : 'off';

  if (effectiveMode === 'off') return rawSas;

  const maxCap = config.maxCap ?? 100;
  const floor = config.sasMinFloor ?? 65;

  if (effectiveMode === 'range_convert') {
    const targetMax = Math.max(floor, config.sasTargetMax ?? 96);
    if (observedMaxSas <= observedMinSas) {
      return clampScore(Math.max(floor, rawSas));
    }
    const ratio = (rawSas - observedMinSas) / (observedMaxSas - observedMinSas);
    const converted = Math.round(floor + ratio * (targetMax - floor));
    return clampScore(Math.min(maxCap, Math.max(floor, converted)));
  }

  if (effectiveMode === 'tp_blend') {
    if (rataLM !== null && rawSas < rataLM) {
      const weight = Math.max(0, Math.min(100, config.sasTpBlendWeight ?? 65));
      const blended = Math.round(rawSas + ((rataLM - rawSas) * weight) / 100);
      return clampScore(Math.min(maxCap, Math.max(floor, blended)));
    }
    return clampScore(Math.min(maxCap, Math.max(floor, rawSas)));
  }

  // scale_floor
  const factor = config.sasScaleFactor ?? 1;
  const scaled = Math.round(rawSas * factor);
  return clampScore(Math.min(maxCap, Math.max(floor, scaled)));
}

export function computeObservedMinMaxRaw(
  students: Student[],
  subject: Subject,
  records: Record<string, StudentSubjectRecord>,
  settings: SchoolSettings
): { min: number; max: number } {
  const raws: number[] = [];
  for (const s of students) {
    const rec = records[makeRecordKey(s.id, subject.id)];
    const { rawFinal } = computeRawScore(rec, subject, settings);
    if (rawFinal !== null) raws.push(rawFinal);
  }
  if (raws.length === 0) return { min: 0, max: 100 };
  return {
    min: Math.min(...raws),
    max: Math.max(...raws),
  };
}

export function computeStudentSubjectMetrics(
  studentId: string,
  subject: Subject,
  record: StudentSubjectRecord | undefined,
  adjustmentConfig: SubjectAdjustmentConfig,
  settings: SchoolSettings,
  observedMinRaw: number,
  observedMinSas = 0,
  observedMaxSas = 100
): StudentSubjectMetrics {
  const effectiveKktp = getEffectiveKktp(subject, settings);
  const raw = computeRawScore(record, subject, settings);

  const sasKatrolActive =
    adjustmentConfig.sasFloorEnabled ||
    (adjustmentConfig.sasKatrolMode !== undefined &&
      adjustmentConfig.sasKatrolMode !== 'off');

  const simulatedSas = sasKatrolActive
    ? computeSimulatedSas(
        raw.sas,
        raw.rataLM,
        adjustmentConfig,
        observedMinSas,
        observedMaxSas
      )
    : raw.sas;

  const baseForSimulation = sasKatrolActive
    ? computeWeightedScore(raw.rataLM, simulatedSas, settings)
    : raw.rawFinal;

  const anySimActive = isAdjustmentActive(adjustmentConfig);

  const simulatedFinal = !anySimActive
    ? raw.rawFinal
    : adjustmentConfig.enabled
      ? computeSimulatedScore(baseForSimulation, adjustmentConfig, observedMinRaw)
      : baseForSimulation;

  const finalScore =
    anySimActive && adjustmentConfig.appliedToFinal ? simulatedFinal : raw.rawFinal;

  const delta =
    raw.rawFinal !== null && simulatedFinal !== null ? simulatedFinal - raw.rawFinal : 0;

  const sasSeverity = getSasSeverity(raw.sas, effectiveKktp);
  const sasTpGap =
    raw.rataLM !== null && raw.sas !== null
      ? Math.round((raw.rataLM - raw.sas) * 10) / 10
      : null;

  let highestTopic: { topic: TopicGroup; score: number } | null = null;
  let lowestTopic: { topic: TopicGroup; score: number } | null = null;
  let flaggedTopicCount = 0;

  if (record) {
    for (const tg of subject.topicGroups) {
      const entry = record.topicScores[tg.id];
      if (!entry) continue;
      if (entry.needsReinforcement) flaggedTopicCount += 1;
      if (entry.score !== null && Number.isFinite(entry.score)) {
        const s = clampScore(entry.score);
        if (!highestTopic || s > highestTopic.score) {
          highestTopic = { topic: tg, score: s };
        }
        if (!lowestTopic || s < lowestTopic.score) {
          lowestTopic = { topic: tg, score: s };
        }
      }
    }
  }

  return {
    studentId,
    subjectId: subject.id,
    rataLM: raw.rataLM,
    sas: raw.sas,
    simulatedSas,
    sasSeverity,
    sasTpGap,
    rawFinal: raw.rawFinal,
    simulatedFinal,
    finalScore,
    delta,
    effectiveKktp,
    isTuntasRaw: raw.rawFinal !== null && raw.rawFinal >= effectiveKktp,
    isTuntasFinal: finalScore !== null && finalScore >= effectiveKktp,
    flaggedTopicCount,
    highestTopic,
    lowestTopic,
  };
}

export function computeSubjectSummary(
  subject: Subject,
  students: Student[],
  records: Record<string, StudentSubjectRecord>,
  adjustmentConfig: SubjectAdjustmentConfig,
  settings: SchoolSettings
): SubjectSummaryStats {
  const effectiveKktp = getEffectiveKktp(subject, settings);
  const { min: observedMinRaw, max: observedMaxRaw } = computeObservedMinMaxRaw(
    students,
    subject,
    records,
    settings
  );
  const { min: observedMinSas, max: observedMaxSas } = computeObservedMinMaxSas(
    students,
    subject,
    records
  );

  const metricsList = students.map((student) =>
    computeStudentSubjectMetrics(
      student.id,
      subject,
      records[makeRecordKey(student.id, subject.id)],
      adjustmentConfig,
      settings,
      observedMinRaw,
      observedMinSas,
      observedMaxSas
    )
  );

  const rawValues = metricsList.map((m) => m.rawFinal).filter((v): v is number => v !== null);
  const simValues = metricsList
    .map((m) => m.simulatedFinal)
    .filter((v): v is number => v !== null);
  const finalValues = metricsList
    .map((m) => m.finalScore)
    .filter((v): v is number => v !== null);

  const avg = (arr: number[]) =>
    arr.length > 0 ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : null;

  const topicStats: TopicMasteryStats[] = subject.topicGroups.map((topic) => {
    let scoredCount = 0;
    let tuntasCount = 0;
    let needsReinforcementCount = 0;
    let sum = 0;

    for (const student of students) {
      const rec = records[makeRecordKey(student.id, subject.id)];
      const entry = rec?.topicScores[topic.id];
      if (!entry) continue;
      if (entry.score !== null && Number.isFinite(entry.score)) {
        const s = clampScore(entry.score);
        scoredCount += 1;
        sum += s;
        if (s >= effectiveKktp && !entry.needsReinforcement) {
          tuntasCount += 1;
        } else {
          needsReinforcementCount += 1;
        }
      } else if (entry.needsReinforcement) {
        needsReinforcementCount += 1;
      }
    }

    return {
      topic,
      scoredCount,
      tuntasCount,
      needsReinforcementCount,
      averageScore: scoredCount > 0 ? Math.round((sum / scoredCount) * 10) / 10 : null,
    };
  });

  const tuntasRawCount = metricsList.filter((m) => m.isTuntasRaw).length;
  const tuntasFinalCount = metricsList.filter((m) => m.isTuntasFinal).length;
  const criticalSasCount = metricsList.filter((m) => m.sasSeverity === 'critical_low').length;
  const totalScoredStudents = rawValues.length;

  return {
    subject,
    effectiveKktp,
    observedMinRaw,
    observedMaxRaw,
    observedMinSas,
    observedMaxSas,
    avgRaw: avg(rawValues),
    avgSimulated: avg(simValues),
    avgFinal: avg(finalValues),
    tuntasRawCount,
    tuntasFinalCount,
    needsGuidanceCount: Math.max(0, totalScoredStudents - tuntasFinalCount),
    criticalSasCount,
    totalScoredStudents,
    topicStats,
  };
}

export function clampScore(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val)));
}
