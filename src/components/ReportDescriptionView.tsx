import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Minus,
  Printer,
  RotateCcw,
  Search,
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
  createDefaultAdjustmentConfig,
  getEffectiveKktp,
  isAdjustmentActive,
  makeRecordKey,
} from '../utils/calculations';

interface ReportDescriptionViewProps {
  settings: SchoolSettings;
  subjects: Subject[];
  activeSubjectId: string;
  onSelectSubject: (subjectId: string) => void;
  students: Student[];
  records: Record<string, StudentSubjectRecord>;
  adjustments: Record<string, SubjectAdjustmentConfig>;
  onUpdateDescription: (studentId: string, subjectId: string, text: string) => void;
  onRegenerateSingle: (studentId: string, subjectId: string) => void;
  onRegenerateSubjectAll: (subjectId: string, forceOverwriteCustom: boolean) => void;
  onExportSubjectCsv: (subjectId: string) => void;
  onPrint: (docType: PrintDocumentType, subjectId: string) => void;
}

type DescFilter = 'all' | 'needs_guidance' | 'critical_sas' | 'custom';

export function ReportDescriptionView({
  settings,
  subjects,
  activeSubjectId,
  onSelectSubject,
  students,
  records,
  adjustments,
  onUpdateDescription,
  onRegenerateSingle,
  onRegenerateSubjectAll,
  onExportSubjectCsv,
  onPrint,
}: ReportDescriptionViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<DescFilter>('all');
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === activeSubjectId) ?? subjects[0],
    [subjects, activeSubjectId]
  );

  if (!activeSubject) return null;

  const adjConfig = adjustments[activeSubject.id] ?? createDefaultAdjustmentConfig();
  const effectiveKktp = getEffectiveKktp(activeSubject, settings);
  const { min: observedMinRaw } = computeObservedMinMaxRaw(
    students,
    activeSubject,
    records,
    settings
  );
  const { min: observedMinSas, max: observedMaxSas } = computeObservedMinMaxSas(
    students,
    activeSubject,
    records
  );

  const filteredStudents = students.filter((student) => {
    const q = searchQuery.trim().toLowerCase();
    if (
      q &&
      !student.name.toLowerCase().includes(q) &&
      !student.nisn.toLowerCase().includes(q)
    ) {
      return false;
    }

    const rec = records[makeRecordKey(student.id, activeSubject.id)];
    const metrics = computeStudentSubjectMetrics(
      student.id,
      activeSubject,
      rec,
      adjConfig,
      settings,
      observedMinRaw,
      observedMinSas,
      observedMaxSas
    );

    if (filterMode === 'needs_guidance') {
      return metrics.finalScore !== null && !metrics.isTuntasFinal;
    }
    if (filterMode === 'critical_sas') {
      return metrics.sasSeverity === 'critical_low';
    }
    if (filterMode === 'custom') {
      return Boolean(rec?.isCustomDescription);
    }
    return true;
  });

  const handleBulkGenerate = (overwriteCustom: boolean) => {
    onRegenerateSubjectAll(activeSubject.id, overwriteCustom);
    setBulkMessage(
      overwriteCustom
        ? `Seluruh deskripsi ${activeSubject.name} disusun ulang otomatis.`
        : `Deskripsi otomatis ${activeSubject.name} diperbarui (suntingan manual dipertahankan).`
    );
    window.setTimeout(() => setBulkMessage(null), 3200);
  };

  return (
    <div className="space-y-6">
      {/* Subject Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
          {subjects.map((subj) => {
            const isActive = subj.id === activeSubject.id;
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => onSelectSubject(subj.id)}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {subj.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onExportSubjectCsv(activeSubject.id)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => onPrint('deskripsi_mapel', activeSubject.id)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Printer className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
            <span>Cetak Deskripsi</span>
          </button>
        </div>
      </div>

      {/* Generator Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Generator Deskripsi Capaian Rapor Otomatis (PPA 2025) — {activeSubject.name}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Menyusun narasi santun dan membangun berdasarkan capaian TP tertinggi serta kompetensi yang perlu bimbingan (KKTP {effectiveKktp}). Teks dapat disunting langsung.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleBulkGenerate(false)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Generate Otomatis</span>
          </button>
          <button
            type="button"
            onClick={() => handleBulkGenerate(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <span>Reset Semua ke Otomatis</span>
          </button>
        </div>
      </div>

      {bulkMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {bulkMessage}
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama siswa..."
            className="w-60 rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
          {(
            [
              { id: 'all', label: 'Semua Siswa' },
              { id: 'needs_guidance', label: 'Perlu Bimbingan' },
              { id: 'critical_sas', label: 'SAS <50' },
              { id: 'custom', label: 'Diedit Manual' },
            ] as Array<{ id: DescFilter; label: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilterMode(opt.id)}
              className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                filterMode === opt.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Student Description List */}
      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {filteredStudents.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">
            Tidak ada siswa yang sesuai kriteria filter.
          </div>
        ) : (
          filteredStudents.map((student, index) => {
            const rec = records[makeRecordKey(student.id, activeSubject.id)];
            const metrics = computeStudentSubjectMetrics(
              student.id,
              activeSubject,
              rec,
              adjConfig,
              settings,
              observedMinRaw,
              observedMinSas,
              observedMaxSas
            );

            return (
              <div
                key={student.id}
                className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12"
              >
                {/* Left Column: Diagnostic Context */}
                <div className="space-y-2 lg:col-span-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {index + 1}. {student.name}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono-tabular">NISN {student.nisn}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular font-semibold text-slate-800">
                          Akhir: {metrics.finalScore ?? '-'}
                        </span>
                        {isAdjustmentActive(adjConfig) &&
                          adjConfig.appliedToFinal &&
                          metrics.rawFinal !== null &&
                          metrics.rawFinal !== metrics.finalScore && (
                            <>
                              <span aria-hidden="true">/</span>
                              <span className="font-mono-tabular text-slate-500">
                                Mentah {metrics.rawFinal}
                              </span>
                            </>
                          )}
                      </div>
                    </div>

                    <div className="text-xs shrink-0">
                      {metrics.finalScore === null ? (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Belum Dinilai</span>
                        </span>
                      ) : metrics.isTuntasFinal ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Tuntas</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Perlu Bimbingan</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Highest & Lowest TP indicators as plain unboxed text */}
                  <div className="space-y-1 pt-1 text-xs text-slate-600">
                    {metrics.highestTopic && (
                      <div>
                        <span className="font-medium text-emerald-700">Capaian Terkuat:</span>{' '}
                        {metrics.highestTopic.topic.code} ({metrics.highestTopic.topic.title}) ·{' '}
                        <span className="font-mono-tabular font-semibold text-slate-800">
                          {metrics.highestTopic.score}
                        </span>
                      </div>
                    )}
                    {metrics.lowestTopic &&
                      metrics.lowestTopic.topic.id !== metrics.highestTopic?.topic.id && (
                        <div>
                          <span className="font-medium text-amber-700">Perlu Penguatan:</span>{' '}
                          {metrics.lowestTopic.topic.code} ({metrics.lowestTopic.topic.title}) ·{' '}
                          <span className="font-mono-tabular font-semibold text-slate-800">
                            {metrics.lowestTopic.score}
                          </span>
                        </div>
                      )}
                    {metrics.sas !== null && (
                      <div>
                        <span
                          className={`font-medium ${
                            metrics.sasSeverity === 'critical_low'
                              ? 'text-red-700'
                              : metrics.sasSeverity === 'below_kktp'
                                ? 'text-amber-700'
                                : 'text-slate-600'
                          }`}
                        >
                          Nilai SAS:
                        </span>{' '}
                        <span className="font-mono-tabular font-semibold text-slate-800">
                          {metrics.sas}
                        </span>
                        {metrics.simulatedSas !== null &&
                          metrics.simulatedSas !== metrics.sas && (
                            <span className="font-mono-tabular text-sky-700 font-medium">
                              {' '}
                              (Katrol: {metrics.simulatedSas})
                            </span>
                          )}
                        {metrics.sasSeverity === 'critical_low' && (
                          <span className="text-red-700"> · Sangat rendah (perlu remedial SAS)</span>
                        )}
                        {metrics.sasSeverity === 'below_kktp' && (
                          <span className="text-amber-700"> · Di bawah KKTP</span>
                        )}
                      </div>
                    )}
                    {rec?.formativeNote && (
                      <div className="pt-1 text-[11px] italic text-slate-500">
                        Catatan formatif: &ldquo;{rec.formativeNote}&rdquo;
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Editable Report Description */}
                <div className="space-y-2 lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span
                        className={
                          rec?.isCustomDescription
                            ? 'font-semibold text-sky-700'
                            : 'font-medium text-slate-600'
                        }
                      >
                        {rec?.isCustomDescription
                          ? 'Diedit Manual oleh Guru'
                          : 'Disusun Otomatis (PPA 2025)'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {(rec?.reportDescription ?? '').length} karakter
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRegenerateSingle(student.id, activeSubject.id)}
                      className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-semibold text-sky-700 hover:text-sky-800 hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Buat Ulang Otomatis</span>
                    </button>
                  </div>

                  <textarea
                    rows={3}
                    aria-label={`Deskripsi rapor ${activeSubject.name} untuk ${student.name}`}
                    value={rec?.reportDescription ?? ''}
                    onChange={(e) =>
                      onUpdateDescription(student.id, activeSubject.id, e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
