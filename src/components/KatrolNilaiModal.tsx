import { useMemo } from 'react';
import {
  ArrowRight,
  BookCheck,
  CheckCircle2,
  Scale,
  X,
} from 'lucide-react';
import type {
  SasKatrolMode,
  SchoolSettings,
  Student,
  StudentSubjectRecord,
  Subject,
  SubjectAdjustmentConfig,
} from '../types/assessment';
import {
  computeObservedMinMaxRaw,
  computeObservedMinMaxSas,
  computeSimulatedSas,
  computeStudentSubjectMetrics,
  computeSubjectSummary,
  createDefaultAdjustmentConfig,
  makeRecordKey,
} from '../utils/calculations';

interface KatrolNilaiModalProps {
  open: boolean;
  settings: SchoolSettings;
  subjects: Subject[];
  activeSubjectId: string;
  onSelectSubject: (subjectId: string) => void;
  students: Student[];
  records: Record<string, StudentSubjectRecord>;
  adjustments: Record<string, SubjectAdjustmentConfig>;
  onUpdateAdjustment: (
    subjectId: string,
    patch: Partial<SubjectAdjustmentConfig>
  ) => void;
  onClose: () => void;
}

const KATROL_MODES: Array<{
  id: SasKatrolMode;
  title: string;
  desc: string;
}> = [
  {
    id: 'range_convert',
    title: 'Konversi Rentang Proporsional SAS',
    desc: 'Memetakan skor SAS terendah s.d. tertinggi kelas secara linear ke rentang target baru (misal SAS 20 → 70, SAS tertinggi → 96) tanpa mengubah peringkat.',
  },
  {
    id: 'scale_floor',
    title: 'Katrol Skala + Batas Bawah (Floor)',
    desc: 'Mengalikan SAS mentah dengan faktor pengali dan menjaga agar tidak turun di bawah batas minimal yang ditetapkan guru.',
  },
  {
    id: 'tp_blend',
    title: 'Penyetaraan Berbasis TP Harian (PPA)',
    desc: 'Mengangkat skor SAS yang anjlok jauh di bawah rata-rata Tujuan Pembelajaran (TP) harian menuju capaian proses belajar siswa.',
  },
  {
    id: 'off',
    title: 'Nonaktif (Gunakan SAS Mentah)',
    desc: 'Tidak melakukan konversi atau katrol khusus pada nilai SAS.',
  },
];

export function KatrolNilaiModal({
  open,
  settings,
  subjects,
  activeSubjectId,
  onSelectSubject,
  students,
  records,
  adjustments,
  onUpdateAdjustment,
  onClose,
}: KatrolNilaiModalProps) {
  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === activeSubjectId) ?? subjects[0],
    [subjects, activeSubjectId]
  );

  if (!open || !activeSubject) return null;

  const adjConfig = adjustments[activeSubject.id] ?? createDefaultAdjustmentConfig();
  const effectiveSasMode: SasKatrolMode =
    adjConfig.sasKatrolMode && adjConfig.sasKatrolMode !== 'off'
      ? adjConfig.sasKatrolMode
      : adjConfig.sasFloorEnabled
        ? 'scale_floor'
        : 'off';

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
  const summary = computeSubjectSummary(
    activeSubject,
    students,
    records,
    adjConfig,
    settings
  );

  const studentRows = students.map((student) => {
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
    return { student, metrics };
  });

  const simTuntasCount = studentRows.filter(
    ({ metrics }) =>
      metrics.simulatedFinal !== null &&
      metrics.simulatedFinal >= metrics.effectiveKktp
  ).length;

  const handleSelectMode = (mode: SasKatrolMode) => {
    onUpdateAdjustment(activeSubject.id, {
      sasKatrolMode: mode,
      sasFloorEnabled: mode !== 'off',
    });
  };

  const sampleConverted20 = computeSimulatedSas(
    20,
    72,
    { ...adjConfig, sasKatrolMode: effectiveSasMode === 'off' ? 'range_convert' : effectiveSasMode },
    observedMinSas,
    observedMaxSas
  );

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="katrol-nilai-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700">
              <Scale className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="katrol-nilai-title"
                className="text-base font-semibold text-slate-900"
              >
                Menu Katrol & Konversi Nilai SAS — {settings.classPhase}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Kalibrasi nilai SAS rendah (misal skor 20 atau 35) secara terukur, proporsional, dan transparan sesuai kaidah PPA 2025.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Subject Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/70 px-6 py-2.5">
          {subjects.map((subj) => {
            const isActive = subj.id === activeSubject.id;
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => onSelectSubject(subj.id)}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-sky-700 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {subj.name}
              </button>
            );
          })}
        </div>

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Panduan Kepatuhan PPA 2025 */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4">
            <div className="flex items-start gap-3">
              <BookCheck className="h-4 w-4 text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs leading-relaxed text-slate-700">
                <span className="font-semibold text-slate-900">
                  Kesesuaian Aturan PPA 2025 Kemendikdasmen:
                </span>{' '}
                Pengolahan nilai rapor dapat menggunakan konversi rentang skor atau penyetaraan hasil asesmen (katrol terukur) apabila tingkat kesulitan soal SAS menyebabkan sebaran skor rendah atau setelah dilakukan pembelajaran remedial. Syarat akuntabilitas tetap terjaga: <strong>nilai mentah asli tidak dihapus</strong>, <strong>konversi bersifat adil/proporsional</strong>, dan siswa bersangkutan tetap mendapatkan <strong>catatan penguatan/remedial</strong>.
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Method & Parameters */}
            <div className="space-y-4 lg:col-span-6">
              <div>
                <h3 className="text-xs font-semibold text-slate-800 mb-2">
                  1. Pilih Metode Katrol / Konversi Nilai SAS
                </h3>
                <div className="space-y-2">
                  {KATROL_MODES.map((m) => {
                    const isSelected = effectiveSasMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSelectMode(m.id)}
                        className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                          isSelected
                            ? 'border-sky-700 bg-sky-50/60'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-semibold ${
                              isSelected ? 'text-sky-900' : 'text-slate-900'
                            }`}
                          >
                            {m.title}
                          </span>
                          {isSelected && (
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-sky-700 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                          {m.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {effectiveSasMode !== 'off' && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      2. Atur Parameter Konversi ({activeSubject.shortName})
                    </span>
                    <span className="font-mono-tabular text-[11px] text-sky-700 font-semibold">
                      Contoh SAS 20 → {sampleConverted20}
                    </span>
                  </div>

                  {/* Target Lower Floor (30..85) */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label htmlFor="modal-sas-floor" className="font-medium text-slate-700">
                        Batas Bawah Target SAS (Floor)
                      </label>
                      <span className="font-mono-tabular font-bold text-sky-700">
                        {adjConfig.sasMinFloor}
                      </span>
                    </div>
                    <input
                      id="modal-sas-floor"
                      type="range"
                      min={30}
                      max={85}
                      step={1}
                      value={adjConfig.sasMinFloor}
                      onChange={(e) =>
                        onUpdateAdjustment(activeSubject.id, {
                          sasMinFloor: Number(e.target.value),
                        })
                      }
                      className="w-full accent-sky-700 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono-tabular">
                      <span>30</span>
                      <span>60</span>
                      <span>70 (KKTP)</span>
                      <span>85</span>
                    </div>
                  </div>

                  {effectiveSasMode === 'range_convert' && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="modal-sas-tmax" className="font-medium text-slate-700">
                          Target Atas Konversi SAS (Untuk Nilai Tertinggi Kelas {observedMaxSas})
                        </label>
                        <span className="font-mono-tabular font-bold text-sky-700">
                          {adjConfig.sasTargetMax}
                        </span>
                      </div>
                      <input
                        id="modal-sas-tmax"
                        type="range"
                        min={75}
                        max={100}
                        step={1}
                        value={adjConfig.sasTargetMax}
                        onChange={(e) =>
                          onUpdateAdjustment(activeSubject.id, {
                            sasTargetMax: Number(e.target.value),
                          })
                        }
                        className="w-full accent-sky-700 cursor-pointer"
                      />
                      <div className="mt-1 text-[11px] text-slate-500">
                        Rentang SAS mentah kelas (<span className="font-mono-tabular font-semibold">{observedMinSas}–{observedMaxSas}</span>) dipetakan ke (<span className="font-mono-tabular font-semibold">{adjConfig.sasMinFloor}–{adjConfig.sasTargetMax}</span>).
                      </div>
                    </div>
                  )}

                  {effectiveSasMode === 'scale_floor' && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="modal-sas-scale" className="font-medium text-slate-700">
                          Faktor Pengali SAS
                        </label>
                        <span className="font-mono-tabular font-bold text-sky-700">
                          {adjConfig.sasScaleFactor.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        id="modal-sas-scale"
                        type="range"
                        min={1.0}
                        max={2.5}
                        step={0.05}
                        value={adjConfig.sasScaleFactor}
                        onChange={(e) =>
                          onUpdateAdjustment(activeSubject.id, {
                            sasScaleFactor: Number(e.target.value),
                          })
                        }
                        className="w-full accent-sky-700 cursor-pointer"
                      />
                    </div>
                  )}

                  {effectiveSasMode === 'tp_blend' && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="modal-sas-blend" className="font-medium text-slate-700">
                          Bobot Penarikan ke Rata-rata TP Harian
                        </label>
                        <span className="font-mono-tabular font-bold text-sky-700">
                          {adjConfig.sasTpBlendWeight}%
                        </span>
                      </div>
                      <input
                        id="modal-sas-blend"
                        type="range"
                        min={10}
                        max={100}
                        step={5}
                        value={adjConfig.sasTpBlendWeight}
                        onChange={(e) =>
                          onUpdateAdjustment(activeSubject.id, {
                            sasTpBlendWeight: Number(e.target.value),
                          })
                        }
                        className="w-full accent-sky-700 cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Live Comparison Table */}
            <div className="space-y-3 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-800">
                  Pratinjau Perbandingan Siswa ({activeSubject.name})
                </h3>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500">Tuntas:</span>
                  <span className="font-mono-tabular font-semibold text-slate-700">
                    {summary.tuntasRawCount}
                  </span>
                  <ArrowRight className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  <span className="font-mono-tabular font-bold text-emerald-700">
                    {simTuntasCount}/{students.length} siswa
                  </span>
                </div>
              </div>

              <div className="max-h-[380px] overflow-y-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">Nama Siswa</th>
                      <th className="px-2.5 py-2.5 text-right font-semibold">Rata TP</th>
                      <th className="px-2.5 py-2.5 text-right font-semibold">SAS Asli</th>
                      <th className="px-2.5 py-2.5 text-right font-semibold">SAS Katrol</th>
                      <th className="px-2.5 py-2.5 text-right font-semibold">Akhir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {studentRows.map(({ student, metrics }) => (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {student.name}
                        </td>
                        <td className="px-2.5 py-2 text-right font-mono-tabular text-slate-600">
                          {metrics.rataLM !== null ? metrics.rataLM.toFixed(0) : '-'}
                        </td>
                        <td
                          className={`px-2.5 py-2 text-right font-mono-tabular font-semibold ${
                            metrics.sasSeverity === 'critical_low'
                              ? 'text-red-700'
                              : 'text-slate-700'
                          }`}
                        >
                          {metrics.sas ?? '-'}
                        </td>
                        <td className="px-2.5 py-2 text-right font-mono-tabular font-bold text-sky-700">
                          {metrics.simulatedSas ?? '-'}
                        </td>
                        <td className="px-2.5 py-2 text-right font-mono-tabular">
                          <span className="text-slate-400 mr-1">
                            {metrics.rawFinal ?? '-'}
                          </span>
                          <span className="text-slate-300 mr-1">→</span>
                          <span
                            className={`font-bold ${
                              metrics.simulatedFinal !== null &&
                              metrics.simulatedFinal >= metrics.effectiveKktp
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {metrics.simulatedFinal ?? '-'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Apply Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-4">
          <div className="text-xs text-slate-600">
            {adjConfig.appliedToFinal ? (
              <span className="font-semibold text-emerald-700">
                Status: Hasil Katrol / Konversi sudah diterapkan ke Nilai Akhir Rapor.
              </span>
            ) : (
              <span>
                Status: Masih dalam mode pratinjau (Nilai Akhir masih memakai skor mentah).
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={effectiveSasMode === 'off' && !adjConfig.enabled}
              onClick={() =>
                onUpdateAdjustment(activeSubject.id, {
                  appliedToFinal: !adjConfig.appliedToFinal,
                })
              }
              className={`cursor-pointer whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                adjConfig.appliedToFinal
                  ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                  : 'bg-sky-700 text-white hover:bg-sky-800'
              }`}
            >
              {adjConfig.appliedToFinal
                ? 'Kembalikan ke Nilai Mentah'
                : 'Terapkan ke Nilai Akhir Rapor'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
