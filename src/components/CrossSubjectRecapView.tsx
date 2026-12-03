import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';
import type {
  PrintDocumentType,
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
  isAdjustmentActive,
  makeRecordKey,
} from '../utils/calculations';

interface CrossSubjectRecapViewProps {
  settings: SchoolSettings;
  subjects: Subject[];
  students: Student[];
  records: Record<string, StudentSubjectRecord>;
  adjustments: Record<string, SubjectAdjustmentConfig>;
  onExportCrossCsv: () => void;
  onPrint: (docType: PrintDocumentType, subjectId: string) => void;
}

export function CrossSubjectRecapView({
  settings,
  subjects,
  students,
  records,
  adjustments,
  onExportCrossCsv,
  onPrint,
}: CrossSubjectRecapViewProps) {
  const [showRawComparison, setShowRawComparison] = useState(false);

  const minRawBySubject = useMemo(() => {
    const map: Record<string, number> = {};
    for (const subj of subjects) {
      map[subj.id] = computeObservedMinMaxRaw(students, subj, records, settings).min;
    }
    return map;
  }, [subjects, students, records, settings]);

  const sasRangeBySubject = useMemo(() => {
    const map: Record<string, { min: number; max: number }> = {};
    for (const subj of subjects) {
      map[subj.id] = computeObservedMinMaxSas(students, subj, records);
    }
    return map;
  }, [subjects, students, records]);

  const subjectSummaries = useMemo(
    () =>
      subjects.map((subj) => {
        const adj = adjustments[subj.id] ?? createDefaultAdjustmentConfig();
        return computeSubjectSummary(subj, students, records, adj, settings);
      }),
    [subjects, students, records, adjustments, settings]
  );

  const studentRows = useMemo(() => {
    return students.map((student) => {
      const perSubject = subjects.map((subj) => {
        const adj = adjustments[subj.id] ?? createDefaultAdjustmentConfig();
        const sasRange = sasRangeBySubject[subj.id] ?? { min: 0, max: 100 };
        return computeStudentSubjectMetrics(
          student.id,
          subj,
          records[makeRecordKey(student.id, subj.id)],
          adj,
          settings,
          minRawBySubject[subj.id] ?? 0,
          sasRange.min,
          sasRange.max
        );
      });

      const validFinals = perSubject
        .map((m) => m.finalScore)
        .filter((v): v is number => v !== null);
      const avgFinal =
        validFinals.length > 0
          ? validFinals.reduce((a, b) => a + b, 0) / validFinals.length
          : null;
      const tuntasCount = perSubject.filter((m) => m.isTuntasFinal).length;

      return {
        student,
        perSubject,
        avgFinal,
        tuntasCount,
      };
    });
  }, [students, subjects, adjustments, records, settings, minRawBySubject, sasRangeBySubject]);

  const overallClassAvg = useMemo(() => {
    const avgs = studentRows
      .map((r) => r.avgFinal)
      .filter((v): v is number => v !== null);
    if (avgs.length === 0) return null;
    return avgs.reduce((a, b) => a + b, 0) / avgs.length;
  }, [studentRows]);

  const fullyTuntasStudents = studentRows.filter(
    (r) => r.tuntasCount === subjects.length && subjects.length > 0
  ).length;

  return (
    <div className="space-y-8">
      {/* Header & Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Rekap Lintas {subjects.length} Mata Pelajaran & Ringkasan Kelas
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Membandingkan capaian nilai akhir seluruh siswa pada {subjects.length} mapel ({settings.classPhase}) serta ketercapaian tiap Kelompok TP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowRawComparison((prev) => !prev)}
            className={`cursor-pointer whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              showRawComparison
                ? 'border-sky-700 bg-sky-50 text-sky-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showRawComparison ? 'Sembunyikan Nilai Mentah' : 'Bandingkan Mentah vs Akhir'}
          </button>

          <button
            type="button"
            onClick={onExportCrossCsv}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </button>

          <button
            type="button"
            onClick={() => onPrint('rekap_5_mapel', subjects[0]?.id ?? '')}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 transition-colors"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cetak Rekap Kelas</span>
          </button>
        </div>
      </div>

      {/* 4-Column Class Overview */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Jumlah Siswa</div>
          <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900">
            {students.length}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">
            Rata-rata Kelas ({subjects.length} Mapel)
          </div>
          <div className="mt-1 font-mono-tabular text-2xl font-semibold text-sky-700">
            {overallClassAvg !== null ? overallClassAvg.toFixed(1) : '-'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Tuntas Semua Mapel</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono-tabular text-2xl font-semibold text-emerald-700">
              {fullyTuntasStudents}
            </span>
            <span className="text-xs text-slate-500">dari {students.length} siswa</span>
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Mapel Disesuaikan</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono-tabular text-2xl font-semibold text-slate-900">
              {
                subjects.filter((s) => {
                  const cfg = adjustments[s.id] ?? createDefaultAdjustmentConfig();
                  return isAdjustmentActive(cfg) && cfg.appliedToFinal;
                }).length
              }
            </span>
            <span className="text-xs text-slate-500">dari {subjects.length} mapel</span>
          </div>
        </div>
      </div>

      {/* Main Cross-Subject Matrix Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="w-10 px-3 py-3 text-center font-semibold">No</th>
                <th className="min-w-[210px] px-3 py-3 font-semibold">Nama Siswa</th>
                {subjects.map((subj, i) => {
                  const sSum = subjectSummaries[i];
                  return (
                    <th key={subj.id} className="w-28 px-3 py-3 text-right font-semibold">
                      <div className="text-slate-900">{subj.shortName}</div>
                      <div className="mt-0.5 text-[11px] font-normal text-slate-500">
                        KKTP {sSum.effectiveKktp}
                      </div>
                    </th>
                  );
                })}
                <th className="w-24 px-3 py-3 text-right font-semibold">Rata-rata</th>
                <th className="w-28 px-3 py-3 text-center font-semibold">Mapel Tuntas</th>
                <th className="min-w-[200px] px-3 py-3 font-semibold">Catatan Formatif Umum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {studentRows.map(({ student, perSubject, avgFinal, tuntasCount }, idx) => (
                <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-3 py-2.5 text-center font-mono-tabular text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-semibold text-slate-900">{student.name}</div>
                    <div className="font-mono-tabular text-[11px] text-slate-400">
                      NISN {student.nisn}
                    </div>
                  </td>

                  {perSubject.map((m) => (
                    <td key={m.subjectId} className="px-3 py-2.5 text-right">
                      <div
                        className={`font-mono-tabular text-sm font-semibold ${
                          m.finalScore === null
                            ? 'text-slate-400'
                            : m.isTuntasFinal
                              ? 'text-slate-900'
                              : 'text-amber-700'
                        }`}
                      >
                        {m.finalScore ?? '-'}
                      </div>
                      {m.sasSeverity === 'critical_low' && (
                        <div className="font-mono-tabular text-[10px] font-medium text-red-700">
                          SAS {m.sas}
                        </div>
                      )}
                      {showRawComparison &&
                        m.rawFinal !== null &&
                        m.finalScore !== null &&
                        m.rawFinal !== m.finalScore && (
                          <div className="font-mono-tabular text-[11px] text-slate-400">
                            Mentah {m.rawFinal}
                          </div>
                        )}
                    </td>
                  ))}

                  <td className="px-3 py-2.5 text-right font-mono-tabular text-sm font-bold text-sky-700">
                    {avgFinal !== null ? avgFinal.toFixed(1) : '-'}
                  </td>

                  <td className="px-3 py-2.5 text-center">
                    {tuntasCount === subjects.length ? (
                      <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {tuntasCount}/{subjects.length}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {tuntasCount}/{subjects.length}
                        </span>
                      </span>
                    )}
                  </td>

                  <td className="px-3 py-2.5 text-slate-600">
                    <div className="line-clamp-2 text-[11px] leading-relaxed">
                      {student.generalFormativeNote || '-'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>

            {/* Class Summary Footer */}
            <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-medium text-slate-700">
              <tr>
                <td colSpan={2} className="px-3 py-2.5 font-semibold text-slate-900">
                  Rata-rata Kelas (Nilai Akhir)
                </td>
                {subjectSummaries.map((sSum) => (
                  <td
                    key={sSum.subject.id}
                    className="px-3 py-2.5 text-right font-mono-tabular font-semibold text-slate-900"
                  >
                    {sSum.avgFinal !== null ? sSum.avgFinal.toFixed(1) : '-'}
                  </td>
                ))}
                <td className="px-3 py-2.5 text-right font-mono-tabular font-bold text-sky-700">
                  {overallClassAvg !== null ? overallClassAvg.toFixed(1) : '-'}
                </td>
                <td colSpan={2} className="px-3 py-2.5 text-xs text-slate-500">
                  Tuntas semua mapel: {fullyTuntasStudents}/{students.length} siswa
                </td>
              </tr>
              <tr className="border-t border-slate-200">
                <td colSpan={2} className="px-3 py-2 text-xs text-slate-600">
                  Siswa Tuntas per Mapel
                </td>
                {subjectSummaries.map((sSum) => (
                  <td
                    key={sSum.subject.id}
                    className="px-3 py-2 text-right font-mono-tabular text-xs text-emerald-700"
                  >
                    {sSum.tuntasFinalCount}/{sSum.totalScoredStudents}
                  </td>
                ))}
                <td colSpan={3} className="px-3 py-2 text-xs text-slate-500">
                  Angka merah/amber menandakan capaian di bawah KKTP atau SAS sangat rendah (&lt;50) yang perlu remedial.
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Ringkasan Ketercapaian per Kelompok TP (5 Mapel) */}
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Ringkasan Ketercapaian per Kelompok TP (Lingkup Materi)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Memetakan jumlah siswa tuntas dan perlu penguatan pada setiap Kelompok TP untuk merencanakan pembelajaran remidial klasikal.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {subjectSummaries.map((sSum) => (
            <div
              key={sSum.subject.id}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-baseline justify-between border-b border-slate-100 pb-2.5">
                <h4 className="text-sm font-semibold text-slate-900">
                  {sSum.subject.name}
                </h4>
                <span className="font-mono-tabular text-xs text-slate-500">
                  KKTP {sSum.effectiveKktp}
                </span>
              </div>

              <div className="mt-3 divide-y divide-slate-100">
                {sSum.topicStats.map((ts) => (
                  <div key={ts.topic.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-medium text-slate-800">
                        <span className="font-mono-tabular text-slate-500">
                          {ts.topic.code}
                        </span>{' '}
                        {ts.topic.title}
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-slate-900 shrink-0">
                        Rata {ts.averageScore !== null ? ts.averageScore.toFixed(1) : '-'}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center gap-3 text-[11px]">
                      <span className="text-emerald-700 font-medium font-mono-tabular">
                        Tuntas: {ts.tuntasCount}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span
                        className={`font-medium font-mono-tabular ${
                          ts.needsReinforcementCount > 0
                            ? 'text-amber-700'
                            : 'text-slate-500'
                        }`}
                      >
                        Perlu Penguatan: {ts.needsReinforcementCount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
