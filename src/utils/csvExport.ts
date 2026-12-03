import type {
  SchoolSettings,
  Student,
  StudentSubjectRecord,
  Subject,
  SubjectAdjustmentConfig,
} from '../types/assessment';
import {
  computeObservedMinMaxRaw,
  computeObservedMinMaxSas,
  computeStudentSubjectMetrics,
  createDefaultAdjustmentConfig,
  makeRecordKey,
} from './calculations';

function escapeCsvField(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(filename: string, rows: Array<Array<string | number | null | undefined>>) {
  const csvContent = rows.map((row) => row.map(escapeCsvField).join(',')).join('\r\n');
  // UTF-8 BOM so Indonesian Excel parses UTF-8 & diacritics cleanly
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportCrossSubjectCsv(
  settings: SchoolSettings,
  subjects: Subject[],
  students: Student[],
  records: Record<string, StudentSubjectRecord>,
  adjustments: Record<string, SubjectAdjustmentConfig>
) {
  const minRawBySubject: Record<string, number> = {};
  const sasRangeBySubject: Record<string, { min: number; max: number }> = {};
  for (const subj of subjects) {
    minRawBySubject[subj.id] = computeObservedMinMaxRaw(students, subj, records, settings).min;
    sasRangeBySubject[subj.id] = computeObservedMinMaxSas(students, subj, records);
  }

  const headerRow = [
    'No',
    'NISN',
    'Nama Siswa',
    ...subjects.flatMap((s) => [`${s.shortName} (Mentah)`, `${s.shortName} (Akhir)`]),
    'Rata-rata Akhir',
    'Mapel Tuntas',
    'Catatan Formatif Umum',
  ];

  const rows: Array<Array<string | number | null | undefined>> = [
    [`REKAP NILAI ${subjects.length} MATA PELAJARAN (PPA 2025) - ${settings.schoolName}`],
    [
      `NPSN: ${settings.npsn}`,
      `Kelas/Fase: ${settings.classPhase}`,
      `Tahun Ajaran/Semester: ${settings.academicYearSemester}`,
      `Wali Kelas: ${settings.teacherName}`,
    ],
    [],
    headerRow,
  ];

  students.forEach((student, idx) => {
    const finalScores: number[] = [];
    let tuntasCount = 0;

    const subjectCells: Array<number | string> = [];
    for (const subj of subjects) {
      const adj = adjustments[subj.id] ?? createDefaultAdjustmentConfig();
      const sasRange = sasRangeBySubject[subj.id] ?? { min: 0, max: 100 };
      const metrics = computeStudentSubjectMetrics(
        student.id,
        subj,
        records[makeRecordKey(student.id, subj.id)],
        adj,
        settings,
        minRawBySubject[subj.id],
        sasRange.min,
        sasRange.max
      );
      subjectCells.push(metrics.rawFinal ?? '');
      subjectCells.push(metrics.finalScore ?? '');
      if (metrics.finalScore !== null) finalScores.push(metrics.finalScore);
      if (metrics.isTuntasFinal) tuntasCount += 1;
    }

    const avgFinal =
      finalScores.length > 0
        ? Math.round((finalScores.reduce((a, b) => a + b, 0) / finalScores.length) * 10) / 10
        : '';

    rows.push([
      idx + 1,
      student.nisn,
      student.name,
      ...subjectCells,
      avgFinal,
      `${tuntasCount}/${subjects.length}`,
      student.generalFormativeNote,
    ]);
  });

  const safeClass = settings.classPhase.replace(/[^a-zA-Z0-9]+/g, '_');
  triggerCsvDownload(`Rekap_${subjects.length}_Mapel_${safeClass}.csv`, rows);
}

export function exportSubjectDetailCsv(
  settings: SchoolSettings,
  subject: Subject,
  students: Student[],
  records: Record<string, StudentSubjectRecord>,
  adjustmentConfig: SubjectAdjustmentConfig
) {
  const observedMinRaw = computeObservedMinMaxRaw(students, subject, records, settings).min;
  const { min: observedMinSas, max: observedMaxSas } = computeObservedMinMaxSas(
    students,
    subject,
    records
  );

  const headerRow = [
    'No',
    'NISN',
    'Nama Siswa',
    ...subject.topicGroups.map((tg) => `${tg.code}: ${tg.title}`),
    'SAS Asli',
    'SAS Katrol/Simulasi',
    'Nilai Mentah',
    'Nilai Akhir Mapel',
    'Status Ketuntasan',
    'TP Perlu Penguatan',
    'Catatan Formatif Mapel',
    'Deskripsi Capaian Rapor (PPA 2025)',
  ];

  const rows: Array<Array<string | number | null | undefined>> = [
    [`REKAP NILAI & DESKRIPSI MAPEL ${subject.name.toUpperCase()} - ${settings.schoolName}`],
    [
      `Kelas/Fase: ${settings.classPhase}`,
      `Tahun Ajaran: ${settings.academicYearSemester}`,
      `KKTP: ${subject.customKktp ?? settings.globalKktp}`,
      `Bobot: LM ${settings.weightLingkupMateri}% + SAS ${settings.weightSas}%`,
    ],
    [],
    headerRow,
  ];

  students.forEach((student, idx) => {
    const rec = records[makeRecordKey(student.id, subject.id)];
    const metrics = computeStudentSubjectMetrics(
      student.id,
      subject,
      rec,
      adjustmentConfig,
      settings,
      observedMinRaw,
      observedMinSas,
      observedMaxSas
    );

    const tpScores = subject.topicGroups.map((tg) => rec?.topicScores[tg.id]?.score ?? '');
    const flaggedCodes = subject.topicGroups
      .filter((tg) => {
        const entry = rec?.topicScores[tg.id];
        return entry?.needsReinforcement || (entry?.score !== null && entry?.score !== undefined && entry.score < metrics.effectiveKktp);
      })
      .map((tg) => tg.code)
      .join('; ');

    rows.push([
      idx + 1,
      student.nisn,
      student.name,
      ...tpScores,
      metrics.sas ?? '',
      metrics.simulatedSas ?? '',
      metrics.rawFinal ?? '',
      metrics.finalScore ?? '',
      metrics.finalScore === null
        ? 'Belum Dinilai'
        : metrics.isTuntasFinal
          ? 'Tuntas'
          : 'Perlu Penguatan',
      flaggedCodes || '-',
      rec?.formativeNote || '',
      rec?.reportDescription || '',
    ]);
  });

  const safeSubject = subject.name.replace(/[^a-zA-Z0-9]+/g, '_');
  triggerCsvDownload(`Nilai_Deskripsi_${safeSubject}.csv`, rows);
}
