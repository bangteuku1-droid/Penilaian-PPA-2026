import { Fragment, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flag,
  MessageSquareText,
  Minus,
  RefreshCw,
  Scale,
  Search,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react';
import type {
  AdjustmentMode,
  MainTab,
  SchoolSettings,
  Student,
  StudentSubjectRecord,
  Subject,
  SubjectAdjustmentConfig,
} from '../types/assessment';
import {
  clampScore,
  computeObservedMinMaxRaw,
  computeObservedMinMaxSas,
  computeSimulatedScore,
  computeStudentSubjectMetrics,
  computeSubjectSummary,
  createDefaultAdjustmentConfig,
  getEffectiveKktp,
  isAdjustmentActive,
  makeRecordKey,
} from '../utils/calculations';

interface GradeInputWorkspaceProps {
  settings: SchoolSettings;
  subjects: Subject[];
  activeSubjectId: string;
  onSelectSubject: (subjectId: string) => void;
  students: Student[];
  records: Record<string, StudentSubjectRecord>;
  adjustments: Record<string, SubjectAdjustmentConfig>;
  onUpdateTopicScore: (
    studentId: string,
    subjectId: string,
    topicId: string,
    score: number | null
  ) => void;
  onToggleTopicReinforcement: (
    studentId: string,
    subjectId: string,
    topicId: string
  ) => void;
  onUpdateSasScore: (
    studentId: string,
    subjectId: string,
    score: number | null
  ) => void;
  onUpdateFormativeNote: (
    studentId: string,
    subjectId: string,
    note: string
  ) => void;
  onUpdateGeneralNote: (studentId: string, note: string) => void;
  onUpdateAdjustment: (
    subjectId: string,
    patch: Partial<SubjectAdjustmentConfig>
  ) => void;
  onRegenerateSubjectDescriptions: (subjectId: string) => void;
  onNavigateTab: (tab: MainTab) => void;
  onOpenQuickAddStudent: () => void;
  onOpenKatrolModal: () => void;
}

type StatusFilter = 'all' | 'needs_guidance' | 'critical_sas' | 'tuntas';

export function GradeInputWorkspace({
  settings,
  subjects,
  activeSubjectId,
  onSelectSubject,
  students,
  records,
  adjustments,
  onUpdateTopicScore,
  onToggleTopicReinforcement,
  onUpdateSasScore,
  onUpdateFormativeNote,
  onUpdateGeneralNote,
  onUpdateAdjustment,
  onRegenerateSubjectDescriptions,
  onNavigateTab,
  onOpenQuickAddStudent,
  onOpenKatrolModal,
}: GradeInputWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [simPanelExpanded, setSimPanelExpanded] = useState(true);
  const [expandedNoteStudentId, setExpandedNoteStudentId] = useState<string | null>(null);
  const [regenNotice, setRegenNotice] = useState(false);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === activeSubjectId) ?? subjects[0],
    [subjects, activeSubjectId]
  );

  const subjectSummaries = useMemo(() => {
    const map: Record<string, ReturnType<typeof computeSubjectSummary>> = {};
    for (const subj of subjects) {
      const adj = adjustments[subj.id] ?? createDefaultAdjustmentConfig();
      map[subj.id] = computeSubjectSummary(subj, students, records, adj, settings);
    }
    return map;
  }, [subjects, students, records, adjustments, settings]);

  if (!activeSubject) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm text-slate-600">Belum ada mata pelajaran terdaftar.</p>
        <button
          type="button"
          onClick={() => onNavigateTab('master')}
          className="mt-4 cursor-pointer rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
        >
          Kelola Master Data
        </button>
      </div>
    );
  }

  const adjConfig = adjustments[activeSubject.id] ?? createDefaultAdjustmentConfig();
  const simActive = isAdjustmentActive(adjConfig);
  const sasKatrolOn =
    adjConfig.sasFloorEnabled ||
    (adjConfig.sasKatrolMode !== undefined && adjConfig.sasKatrolMode !== 'off');
  const summary = subjectSummaries[activeSubject.id];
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

  const simTuntasCount = students.filter((st) => {
    const m = computeStudentSubjectMetrics(
      st.id,
      activeSubject,
      records[makeRecordKey(st.id, activeSubject.id)],
      adjConfig,
      settings,
      observedMinRaw,
      observedMinSas,
      observedMaxSas
    );
    return m.simulatedFinal !== null && m.simulatedFinal >= effectiveKktp;
  }).length;

  const totalReinforcementFlags = summary.topicStats.reduce(
    (acc, ts) => acc + ts.needsReinforcementCount,
    0
  );

  const filteredStudents = students.filter((st) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      st.name.toLowerCase().includes(q) ||
      st.nisn.toLowerCase().includes(q);
    if (!matchesSearch) return false;

    if (statusFilter === 'all') return true;
    const m = computeStudentSubjectMetrics(
      st.id,
      activeSubject,
      records[makeRecordKey(st.id, activeSubject.id)],
      adjConfig,
      settings,
      observedMinRaw,
      observedMinSas,
      observedMaxSas
    );
    if (statusFilter === 'tuntas') return m.isTuntasFinal;
    if (statusFilter === 'critical_sas') return m.sasSeverity === 'critical_low';
    return m.finalScore !== null && !m.isTuntasFinal;
  });

  const handleScoreInputChange = (
    rawInput: string,
    callback: (parsed: number | null) => void
  ) => {
    if (rawInput.trim() === '') {
      callback(null);
      return;
    }
    const parsed = Number(rawInput);
    if (!Number.isNaN(parsed)) {
      callback(clampScore(parsed));
    }
  };

  const handleRegenClick = () => {
    onRegenerateSubjectDescriptions(activeSubject.id);
    setRegenNotice(true);
    window.setTimeout(() => setRegenNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Subject Selector Segmented Bar */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
        {subjects.map((subj) => {
          const isActive = subj.id === activeSubject.id;
          const sSum = subjectSummaries[subj.id];
          return (
            <button
              key={subj.id}
              type="button"
              onClick={() => {
                onSelectSubject(subj.id);
                setExpandedNoteStudentId(null);
              }}
              className={`flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                isActive
                  ? 'bg-sky-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>{subj.name}</span>
              <span
                className={`font-mono-tabular text-[11px] font-medium ${
                  isActive ? 'text-sky-100' : 'text-slate-400'
                }`}
              >
                {sSum?.avgFinal !== null ? sSum.avgFinal.toFixed(1) : '-'}
              </span>
            </button>
          );
        })}
      </div>

      {/* 4-Column Subject KPI Strip */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Rata-rata Mentah</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono-tabular text-2xl font-semibold text-slate-900">
              {summary.avgRaw !== null ? summary.avgRaw.toFixed(1) : '-'}
            </span>
            <span className="text-xs text-slate-500">KKTP {effectiveKktp}</span>
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Rata-rata Akhir Rapor</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono-tabular text-2xl font-semibold text-sky-700">
              {summary.avgFinal !== null ? summary.avgFinal.toFixed(1) : '-'}
            </span>
            {simActive &&
              adjConfig.appliedToFinal &&
              summary.avgRaw !== null &&
              summary.avgFinal !== null &&
              summary.avgFinal !== summary.avgRaw && (
                <span className="font-mono-tabular text-xs font-medium text-emerald-700">
                  +{ (summary.avgFinal - summary.avgRaw).toFixed(1) } penyesuaian
                </span>
              )}
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Ketuntasan Kelas</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono-tabular text-2xl font-semibold text-slate-900">
              {summary.tuntasFinalCount}/{summary.totalScoredStudents}
            </span>
            <span className="text-xs text-slate-500">siswa tuntas</span>
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">TP & SAS Perlu Penguatan</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono-tabular text-2xl font-semibold text-amber-700">
              {totalReinforcementFlags}
            </span>
            <span className="text-xs text-slate-500">
              TP {summary.criticalSasCount > 0 ? `· ${summary.criticalSasCount} SAS <50` : 'perlu penguatan'}
            </span>
          </div>
        </div>
      </div>

      {/* Per-Subject Measurable Score Adjustment Simulation Panel */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <SlidersHorizontal className="h-4 w-4 text-sky-700 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Simulasi Penyesuaian Skor Terukur — {activeSubject.name}
              </h2>
              <p className="text-xs text-slate-500">
                Bandingkan Nilai Mentah vs Nilai Akhir secara transparan saat nilai kelas banyak yang rendah.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenKatrolModal}
              className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                sasKatrolOn
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
              }`}
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {sasKatrolOn ? 'Katrol SAS Aktif' : 'Katrol & Konversi SAS'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateAdjustment(activeSubject.id, {
                  enabled: !adjConfig.enabled,
                  appliedToFinal:
                    !adjConfig.enabled || sasKatrolOn ? adjConfig.appliedToFinal : false,
                })
              }
              className={`cursor-pointer whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                adjConfig.enabled
                  ? 'border-sky-700 bg-sky-50 text-sky-800 hover:bg-sky-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {adjConfig.enabled ? 'Simulasi Akhir Aktif' : 'Simulasi Skor Akhir'}
            </button>

            <button
              type="button"
              onClick={() => setSimPanelExpanded((prev) => !prev)}
              aria-label={simPanelExpanded ? 'Ciutkan panel simulasi' : 'Buka panel simulasi'}
              className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
            >
              {simPanelExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {simPanelExpanded && (
          <div className="border-t border-slate-100 px-5 py-4">
            {!adjConfig.enabled && sasKatrolOn ? (
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900">
                    Katrol & Konversi SAS Aktif ({adjConfig.sasKatrolMode === 'range_convert' ? 'Konversi Rentang Proporsional' : adjConfig.sasKatrolMode === 'tp_blend' ? 'Penyetaraan TP Harian' : 'Skala + Floor'}, Minimal SAS {adjConfig.sasMinFloor})
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-slate-600">
                    <span>
                      Rata-rata:{' '}
                      <strong className="font-mono-tabular text-slate-900">
                        {summary.avgRaw !== null ? summary.avgRaw.toFixed(1) : '-'}
                      </strong>{' '}
                      →{' '}
                      <strong className="font-mono-tabular text-sky-700">
                        {summary.avgSimulated !== null ? summary.avgSimulated.toFixed(1) : '-'}
                      </strong>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span>
                      Ketuntasan:{' '}
                      <strong className="font-mono-tabular text-slate-900">
                        {summary.tuntasRawCount}
                      </strong>{' '}
                      →{' '}
                      <strong className="font-mono-tabular text-emerald-700">
                        {simTuntasCount} siswa
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenKatrolModal}
                    className="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Ubah Parameter Katrol
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateAdjustment(activeSubject.id, {
                        appliedToFinal: !adjConfig.appliedToFinal,
                      })
                    }
                    className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 font-semibold transition-colors ${
                      adjConfig.appliedToFinal
                        ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        : 'bg-sky-700 text-white hover:bg-sky-800'
                    }`}
                  >
                    {adjConfig.appliedToFinal
                      ? 'Kembalikan ke Nilai Mentah'
                      : 'Terapkan ke Nilai Akhir Rapor'}
                  </button>
                </div>
              </div>
            ) : !adjConfig.enabled ? (
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <span>
                  Simulasi penyesuaian skor untuk <strong>{activeSubject.name}</strong> belum diaktifkan. Jika nilai SAS siswa rendah (misal 20–35), gunakan <strong>Katrol & Konversi SAS</strong> atau <strong>Simulasi Skor Akhir</strong>.
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onOpenKatrolModal}
                    className="cursor-pointer whitespace-nowrap font-semibold text-sky-700 hover:underline"
                  >
                    Buka Menu Katrol SAS
                  </button>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => onUpdateAdjustment(activeSubject.id, { enabled: true })}
                    className="cursor-pointer whitespace-nowrap font-semibold text-slate-700 hover:underline"
                  >
                    Aktifkan Simulasi Skor Akhir
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
                {/* Mode & Sliders */}
                <div className="space-y-4 lg:col-span-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-slate-600 mr-1">Metode:</span>
                    {(
                      [
                        { id: 'scale_floor', label: 'Faktor Skala + Batas Bawah' },
                        { id: 'proportional_range', label: 'Konversi Rentang Proporsional' },
                      ] as Array<{ id: AdjustmentMode; label: string }>
                    ).map((modeOpt) => (
                      <button
                        key={modeOpt.id}
                        type="button"
                        onClick={() =>
                          onUpdateAdjustment(activeSubject.id, { mode: modeOpt.id })
                        }
                        className={`cursor-pointer whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                          adjConfig.mode === modeOpt.id
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {modeOpt.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {adjConfig.mode === 'scale_floor' ? (
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <label
                            htmlFor="scale-factor-range"
                            className="font-medium text-slate-700"
                          >
                            Faktor Skala Pengali
                          </label>
                          <span className="font-mono-tabular font-semibold text-sky-700">
                            {adjConfig.scaleFactor.toFixed(2)}x
                          </span>
                        </div>
                        <input
                          id="scale-factor-range"
                          type="range"
                          min={1.0}
                          max={1.4}
                          step={0.01}
                          value={adjConfig.scaleFactor}
                          onChange={(e) =>
                            onUpdateAdjustment(activeSubject.id, {
                              scaleFactor: Number(e.target.value),
                            })
                          }
                          className="w-full accent-sky-700 cursor-pointer"
                        />
                        <div className="mt-1 flex justify-between text-[11px] text-slate-400 font-mono-tabular">
                          <span>1.00x</span>
                          <span>1.20x</span>
                          <span>1.40x</span>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                        <div className="font-semibold text-slate-800">
                          Pemetaan Linear Terukur
                        </div>
                        <p className="mt-1 leading-relaxed">
                          Rentang skor terendah kelas (<span className="font-mono-tabular font-semibold">{observedMinRaw}</span>–100) dikonversi proporsional menjadi (<span className="font-mono-tabular font-semibold">{adjConfig.minFloor}</span>–{adjConfig.maxCap}).
                        </p>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <label
                          htmlFor="min-floor-range"
                          className="font-medium text-slate-700"
                        >
                          Batas Bawah Skor (Floor)
                        </label>
                        <span className="font-mono-tabular font-semibold text-sky-700">
                          {adjConfig.minFloor}
                        </span>
                      </div>
                      <input
                        id="min-floor-range"
                        type="range"
                        min={0}
                        max={80}
                        step={1}
                        value={adjConfig.minFloor}
                        onChange={(e) =>
                          onUpdateAdjustment(activeSubject.id, {
                            minFloor: Number(e.target.value),
                          })
                        }
                        className="w-full accent-sky-700 cursor-pointer"
                      />
                      <div className="mt-1 flex justify-between text-[11px] text-slate-400 font-mono-tabular">
                        <span>0</span>
                        <span>50</span>
                        <span>65</span>
                        <span>80</span>
                      </div>
                    </div>
                  </div>

                  {/* Batas Bawah & Katrol Khusus SAS (Penanganan SAS 20/35) */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-slate-800">
                          Katrol / Konversi Nilai SAS (Penanganan SAS Rendah)
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Angkat skor SAS yang sangat rendah (misal 20–35) melalui Menu Katrol SAS sebelum masuk bobot rapor.
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={onOpenKatrolModal}
                          className="cursor-pointer whitespace-nowrap rounded-md border border-sky-300 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-800 hover:bg-sky-100 transition-colors"
                        >
                          Buka Menu Katrol SAS
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAdjustment(activeSubject.id, {
                              sasFloorEnabled: !adjConfig.sasFloorEnabled,
                              sasKatrolMode: !adjConfig.sasFloorEnabled ? 'range_convert' : 'off',
                            })
                          }
                          className={`cursor-pointer whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            sasKatrolOn
                              ? 'border-sky-700 bg-sky-700 text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {sasKatrolOn ? 'Katrol Aktif' : 'Aktifkan Floor SAS'}
                        </button>
                      </div>
                    </div>

                    {adjConfig.sasFloorEnabled && (
                      <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-2.5">
                        <label
                          htmlFor="sas-floor-range"
                          className="text-xs font-medium text-slate-700 shrink-0"
                        >
                          Minimal Skor SAS Simulasi:
                        </label>
                        <input
                          id="sas-floor-range"
                          type="range"
                          min={30}
                          max={75}
                          step={1}
                          value={adjConfig.sasMinFloor}
                          onChange={(e) =>
                            onUpdateAdjustment(activeSubject.id, {
                              sasMinFloor: Number(e.target.value),
                            })
                          }
                          className="flex-1 min-w-[140px] accent-sky-700 cursor-pointer"
                        />
                        <span className="font-mono-tabular text-xs font-bold text-sky-700 w-8 text-right">
                          {adjConfig.sasMinFloor}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Impact Comparison & Apply Toggle */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 lg:col-span-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">Dampak Simulasi Kelas</span>
                    <span className="font-mono-tabular text-slate-500">
                      Simulasi skor 50 → {computeSimulatedScore(50, adjConfig, observedMinRaw)}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-4 text-sm">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500">Rata-rata:</span>
                      <span className="font-mono-tabular font-medium text-slate-700">
                        {summary.avgRaw !== null ? summary.avgRaw.toFixed(1) : '-'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span className="font-mono-tabular font-bold text-sky-700">
                        {summary.avgSimulated !== null ? summary.avgSimulated.toFixed(1) : '-'}
                      </span>
                    </div>

                    <span className="text-slate-300" aria-hidden="true">·</span>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500">Tuntas:</span>
                      <span className="font-mono-tabular font-medium text-slate-700">
                        {summary.tuntasRawCount}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span className="font-mono-tabular font-bold text-emerald-700">
                        {simTuntasCount} siswa
                      </span>
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                    <span className="text-[11px] font-medium text-slate-600">
                      {adjConfig.appliedToFinal
                        ? 'Status: Diterapkan ke Nilai Akhir Rapor'
                        : 'Status: Mode pratinjau (Nilai Akhir masih Mentah)'}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAdjustment(activeSubject.id, {
                          appliedToFinal: !adjConfig.appliedToFinal,
                        })
                      }
                      className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                        adjConfig.appliedToFinal
                          ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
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
            )}
          </div>
        )}
      </section>

      {/* Toolbar above Table */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau NISN siswa..."
              className="w-60 rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'needs_guidance', label: 'Perlu Penguatan' },
                { id: 'critical_sas', label: `SAS <50 (${summary.criticalSasCount})` },
                { id: 'tuntas', label: 'Tuntas' },
              ] as Array<{ id: StatusFilter; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  statusFilter === opt.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {regenNotice && (
            <span className="text-xs font-medium text-emerald-700">
              Deskripsi otomatis diperbarui
            </span>
          )}
          <button
            type="button"
            onClick={onOpenQuickAddStudent}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tambah Siswa</span>
          </button>
          <button
            type="button"
            onClick={handleRegenClick}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
            <span>Perbarui Deskripsi Otomatis</span>
          </button>
        </div>
      </div>

      {/* Main High-Density Grade Table */}
      {students.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Belum ada data siswa di {settings.classPhase}.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Tambahkan siswa secara manual atau impor daftar nama langsung untuk kelas ini.
          </p>
          <button
            type="button"
            onClick={onOpenQuickAddStudent}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tambah Data Siswa</span>
          </button>
        </div>
      ) : activeSubject.topicGroups.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            Mata pelajaran {activeSubject.name} belum memiliki Kelompok TP / Lingkup Materi.
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('master')}
            className="mt-4 cursor-pointer rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
          >
            Atur Kelompok TP
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="w-10 px-3 py-3 text-center font-semibold">No</th>
                  <th className="sticky left-0 z-10 min-w-[200px] border-r border-slate-200 bg-slate-50 px-3 py-3 font-semibold">
                    Nama Siswa
                  </th>
                  {activeSubject.topicGroups.map((tg) => (
                    <th key={tg.id} className="min-w-[130px] px-3 py-3 font-semibold">
                      <div className="text-slate-900">{tg.code}</div>
                      <div
                        className="mt-0.5 max-w-[140px] truncate text-[11px] font-normal text-slate-500"
                        title={`${tg.title} — ${tg.summary}`}
                      >
                        {tg.title}
                      </div>
                    </th>
                  ))}
                  <th className="w-24 px-3 py-3 text-right font-semibold">
                    <div>SAS</div>
                    <div className="mt-0.5 text-[11px] font-normal text-slate-500">
                      Bobot {settings.weightSas}%
                    </div>
                  </th>
                  <th className="w-24 px-3 py-3 text-right font-semibold">
                    <div>Mentah</div>
                    <div className="mt-0.5 text-[11px] font-normal text-slate-500">
                      LM {settings.weightLingkupMateri}%
                    </div>
                  </th>
                  <th className="w-28 px-3 py-3 text-right font-semibold">
                    <div>{simActive && !adjConfig.appliedToFinal ? 'Akhir / Sim' : 'Akhir Mapel'}</div>
                    <div className="mt-0.5 text-[11px] font-normal text-slate-500">
                      KKTP {effectiveKktp}
                    </div>
                  </th>
                  <th className="w-32 px-3 py-3 font-semibold">Status</th>
                  <th className="w-28 px-3 py-3 text-center font-semibold">Formatif</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={activeSubject.topicGroups.length + 7}
                      className="px-4 py-8 text-center text-xs text-slate-500"
                    >
                      Tidak ada siswa yang sesuai filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student, idx) => {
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
                    const isNoteOpen = expandedNoteStudentId === student.id;
                    const hasAnyNote = Boolean(
                      rec?.formativeNote?.trim() || student.generalFormativeNote?.trim()
                    );

                    return (
                      <Fragment key={student.id}>
                        <tr className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-3 py-2.5 text-center font-mono-tabular text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="sticky left-0 z-10 border-r border-slate-100 bg-white px-3 py-2.5">
                            <div className="font-semibold text-slate-900">{student.name}</div>
                            <div className="font-mono-tabular text-[11px] text-slate-400">
                              NISN {student.nisn}
                            </div>
                          </td>

                          {activeSubject.topicGroups.map((tg) => {
                            const entry = rec?.topicScores[tg.id] ?? {
                              score: null,
                              needsReinforcement: false,
                            };
                            const isLow =
                              entry.score !== null && entry.score < effectiveKktp;
                            return (
                              <td key={tg.id} className="px-3 py-2">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    aria-label={`Nilai ${tg.code} untuk ${student.name}`}
                                    value={entry.score ?? ''}
                                    onChange={(e) =>
                                      handleScoreInputChange(e.target.value, (val) =>
                                        onUpdateTopicScore(
                                          student.id,
                                          activeSubject.id,
                                          tg.id,
                                          val
                                        )
                                      )
                                    }
                                    placeholder="-"
                                    className={`no-spinner w-14 rounded-md border px-2 py-1.5 text-right font-mono-tabular text-xs font-medium focus:border-sky-600 focus:outline-none ${
                                      isLow
                                        ? 'border-amber-300 bg-amber-50/60 text-amber-900'
                                        : 'border-slate-200 bg-white text-slate-900'
                                    }`}
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onToggleTopicReinforcement(
                                        student.id,
                                        activeSubject.id,
                                        tg.id
                                      )
                                    }
                                    title={
                                      entry.needsReinforcement
                                        ? 'Ditandai Perlu Penguatan / Remidial (klik untuk batal)'
                                        : 'Tandai Perlu Penguatan / Remidial'
                                    }
                                    aria-label={`Tandai perlu penguatan ${tg.code} untuk ${student.name}`}
                                    aria-pressed={entry.needsReinforcement}
                                    className={`cursor-pointer rounded-md border p-1.5 transition-colors ${
                                      entry.needsReinforcement
                                        ? 'border-amber-400 bg-amber-100 text-amber-800'
                                        : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-600'
                                    }`}
                                  >
                                    <Flag className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                            );
                          })}

                          {/* SAS Input */}
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              aria-label={`Nilai SAS ${activeSubject.name} untuk ${student.name}`}
                              value={rec?.sasScore ?? ''}
                              onChange={(e) =>
                                handleScoreInputChange(e.target.value, (val) =>
                                  onUpdateSasScore(student.id, activeSubject.id, val)
                                )
                              }
                              placeholder="-"
                              className={`no-spinner w-16 rounded-md border px-2 py-1.5 text-right font-mono-tabular text-xs font-medium focus:border-sky-600 focus:outline-none ${
                                metrics.sasSeverity === 'critical_low'
                                  ? 'border-red-300 bg-red-50/70 text-red-900'
                                  : metrics.sasSeverity === 'below_kktp'
                                    ? 'border-amber-300 bg-amber-50/60 text-amber-900'
                                    : 'border-slate-200 bg-white text-slate-900'
                              }`}
                            />
                            {sasKatrolOn &&
                            metrics.sas !== null &&
                            metrics.simulatedSas !== null &&
                            metrics.simulatedSas !== metrics.sas ? (
                              <div className="mt-0.5 font-mono-tabular text-[10px] font-medium text-sky-700">
                                Katrol: {metrics.simulatedSas}
                              </div>
                            ) : metrics.sasSeverity === 'critical_low' ? (
                              <div className="mt-0.5 text-[10px] font-medium text-red-700">
                                SAS Kritis
                              </div>
                            ) : null}
                          </td>

                          {/* Nilai Mentah */}
                          <td className="px-3 py-2.5 text-right font-mono-tabular text-slate-600">
                            {metrics.rawFinal ?? '-'}
                          </td>

                          {/* Nilai Akhir Mapel + Simulasi Comparison */}
                          <td className="px-3 py-2.5 text-right">
                            <div className="font-mono-tabular text-sm font-bold text-slate-900">
                              {metrics.finalScore ?? '-'}
                            </div>
                            {simActive &&
                              metrics.rawFinal !== null &&
                              metrics.simulatedFinal !== null && (
                                <div
                                  className={`font-mono-tabular text-[11px] ${
                                    adjConfig.appliedToFinal
                                      ? 'text-emerald-700'
                                      : 'text-sky-700'
                                  }`}
                                >
                                  {adjConfig.appliedToFinal
                                    ? `Mentah ${metrics.rawFinal}`
                                    : `Sim: ${metrics.simulatedFinal}`}
                                </div>
                              )}
                          </td>

                          {/* Explicit Status Label + Icon */}
                          <td className="px-3 py-2.5">
                            {metrics.finalScore === null ? (
                              <span className="inline-flex items-center gap-1.5 text-slate-400">
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Belum Dinilai</span>
                              </span>
                            ) : metrics.isTuntasFinal ? (
                              <div>
                                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>Tuntas</span>
                                </span>
                                {metrics.sasSeverity === 'critical_low' && (
                                  <div className="mt-0.5 text-[10px] font-medium text-red-700">
                                    Perlu Remedial SAS ({metrics.sas})
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div>
                                <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>Perlu Penguatan</span>
                                </span>
                                {metrics.sasSeverity === 'critical_low' && (
                                  <div className="mt-0.5 text-[10px] font-medium text-red-700">
                                    SAS Sangat Rendah ({metrics.sas})
                                  </div>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Formative Notes Drawer Button */}
                          <td className="px-3 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedNoteStudentId(isNoteOpen ? null : student.id)
                              }
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                isNoteOpen
                                  ? 'border-sky-700 bg-sky-50 text-sky-800'
                                  : hasAnyNote
                                    ? 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                                    : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                              }`}
                            >
                              <MessageSquareText className="h-3 w-3" aria-hidden="true" />
                              <span>{isNoteOpen ? 'Tutup' : 'Catatan'}</span>
                            </button>
                          </td>
                        </tr>

                        {/* Expandable Formative Feedback Row */}
                        {isNoteOpen && (
                          <tr className="bg-slate-50/70">
                            <td
                              colSpan={activeSubject.topicGroups.length + 7}
                              className="px-5 py-4"
                            >
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    Catatan Formatif Mapel {activeSubject.name} — {student.name}
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={rec?.formativeNote ?? ''}
                                    onChange={(e) =>
                                      onUpdateFormativeNote(
                                        student.id,
                                        activeSubject.id,
                                        e.target.value
                                      )
                                    }
                                    placeholder="Catat pengamatan proses belajar, kendala khusus TP, atau rencana tindak lanjut penguatan..."
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    Catatan Formatif Umum Wali Kelas (Lintas Mapel)
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={student.generalFormativeNote}
                                    onChange={(e) =>
                                      onUpdateGeneralNote(student.id, e.target.value)
                                    }
                                    placeholder="Catat sikap belajar, kebiasaan kerja kelompok, atau perkembangan umum siswa..."
                                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                                  />
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-2.5 text-[11px] text-slate-500">
            <div>
              Ikon bendera di samping skor menandai Kelompok TP yang memerlukan penguatan / remidial khusus.
            </div>
            <div className="font-mono-tabular">
              Bobot Aktif: Lingkup Materi {settings.weightLingkupMateri}% + SAS {settings.weightSas}%
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
