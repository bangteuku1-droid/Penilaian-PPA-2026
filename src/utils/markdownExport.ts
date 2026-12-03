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
  computeSubjectSummary,
  createDefaultAdjustmentConfig,
  makeRecordKey,
} from './calculations';

export function buildClassMarkdownReport(
  settings: SchoolSettings,
  subjects: Subject[],
  students: Student[],
  records: Record<string, StudentSubjectRecord>,
  adjustments: Record<string, SubjectAdjustmentConfig>,
  markdownNotes: string
): string {
  const dateLabel = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const lines: string[] = [
    `# Rekap Nilai & Catatan Kelas — ${settings.classPhase}`,
    '',
    `- **Sekolah:** ${settings.schoolName} (NPSN: ${settings.npsn})`,
    `- **Tahun Ajaran / Semester:** ${settings.academicYearSemester}`,
    `- **Wali Kelas:** ${settings.teacherName} (NIP. ${settings.teacherNip})`,
    `- **KKTP Umum:** ${settings.globalKktp} · **Bobot:** ${settings.weightLingkupMateri}% Lingkup Materi + ${settings.weightSas}% SAS`,
    `- **Tanggal Ekspor:** ${dateLabel}`,
    '',
    '## 1. Ringkasan Capaian Per Mata Pelajaran',
    '',
    '| Mata Pelajaran | KKTP | Rata-rata Mentah | Rata-rata Akhir | Siswa Tuntas | SAS <50 |',
    '| :--- | :---: | :---: | :---: | :---: | :---: |',
  ];

  const minRawBySubject: Record<string, number> = {};
  const sasRangeBySubject: Record<string, { min: number; max: number }> = {};
  for (const subj of subjects) {
    minRawBySubject[subj.id] = computeObservedMinMaxRaw(
      students,
      subj,
      records,
      settings
    ).min;
    sasRangeBySubject[subj.id] = computeObservedMinMaxSas(students, subj, records);
    const adj = adjustments[subj.id] ?? createDefaultAdjustmentConfig();
    const sSum = computeSubjectSummary(subj, students, records, adj, settings);
    lines.push(
      `| ${subj.name} | ${sSum.effectiveKktp} | ${sSum.avgRaw !== null ? sSum.avgRaw.toFixed(1) : '-'} | ${sSum.avgFinal !== null ? sSum.avgFinal.toFixed(1) : '-'} | ${sSum.tuntasFinalCount}/${sSum.totalScoredStudents} | ${sSum.criticalSasCount} |`
    );
  }

  lines.push('', '## 2. Rekap Nilai Akhir Siswa', '');
  const headerCols = [
    'No',
    'Nama Siswa',
    ...subjects.map((s) => s.shortName),
    'Rata-rata',
    'Tuntas',
  ];
  lines.push(`| ${headerCols.join(' | ')} |`);
  lines.push(
    `| :---: | :--- | ${subjects.map(() => ':---:').join(' | ')} | :---: | :---: |`
  );

  const guidanceList: string[] = [];

  students.forEach((student, idx) => {
    const scores: number[] = [];
    let tuntasCount = 0;
    const lowDetails: string[] = [];

    const cells = subjects.map((subj) => {
      const adj = adjustments[subj.id] ?? createDefaultAdjustmentConfig();
      const sasRange = sasRangeBySubject[subj.id] ?? { min: 0, max: 100 };
      const m = computeStudentSubjectMetrics(
        student.id,
        subj,
        records[makeRecordKey(student.id, subj.id)],
        adj,
        settings,
        minRawBySubject[subj.id] ?? 0,
        sasRange.min,
        sasRange.max
      );
      if (m.finalScore !== null) scores.push(m.finalScore);
      if (m.isTuntasFinal) {
        tuntasCount += 1;
      } else if (m.finalScore !== null) {
        lowDetails.push(`${subj.shortName}: ${m.finalScore}`);
      }
      if (m.sasSeverity === 'critical_low') {
        lowDetails.push(`SAS ${subj.shortName} (${m.sas})`);
      }
      return m.finalScore !== null ? String(m.finalScore) : '-';
    });

    if (lowDetails.length > 0) {
      guidanceList.push(`- **${student.name}** — ${lowDetails.join(', ')}`);
    }

    const avg =
      scores.length > 0
        ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)
        : '-';

    lines.push(
      `| ${idx + 1} | ${student.name} | ${cells.join(' | ')} | ${avg} | ${tuntasCount}/${subjects.length} |`
    );
  });

  lines.push('', '## 3. Daftar Prioritas Penguatan & Remedial', '');
  if (guidanceList.length === 0) {
    lines.push('- Seluruh siswa pada kelas ini telah memenuhi batas ketercapaian (KKTP).');
  } else {
    lines.push(...guidanceList);
  }

  if (markdownNotes.trim()) {
    lines.push('', '## 4. Catatan Guru & Jurnal Pembelajaran Kelas', '', markdownNotes.trim());
  }

  return lines.join('\n');
}

export function downloadMarkdownFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
