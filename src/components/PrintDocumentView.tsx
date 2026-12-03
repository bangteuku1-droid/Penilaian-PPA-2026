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

interface PrintDocumentViewProps {
  docType: PrintDocumentType;
  settings: SchoolSettings;
  subjects: Subject[];
  activeSubjectId: string;
  students: Student[];
  records: Record<string, StudentSubjectRecord>;
  adjustments: Record<string, SubjectAdjustmentConfig>;
}

export function PrintDocumentView({
  docType,
  settings,
  subjects,
  activeSubjectId,
  students,
  records,
  adjustments,
}: PrintDocumentViewProps) {
  const activeSubject = subjects.find((s) => s.id === activeSubjectId) ?? subjects[0];
  const todayLabel = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const titleMap: Record<PrintDocumentType, string> = {
    rekap_5_mapel: `REKAPITULASI NILAI AKHIR ${subjects.length} MATA PELAJARAN (PPA 2025)`,
    nilai_mapel: `DAFTAR NILAI LINGKUP MATERI & SAS — ${activeSubject?.name.toUpperCase() ?? ''}`,
    deskripsi_mapel: `LAPORAN DESKRIPSI CAPAIAN RAPOR — ${activeSubject?.name.toUpperCase() ?? ''}`,
  };

  return (
    <div className="print-only hidden bg-white text-slate-900">
      {/* Kop Sekolah */}
      <div className="border-b-2 border-slate-900 pb-3 mb-4">
        <div className="text-center">
          <div className="text-base font-bold tracking-wide uppercase">
            {settings.schoolName}
          </div>
          <div className="text-xs text-slate-700 mt-0.5">
            NPSN: {settings.npsn} · {settings.classPhase} · Tahun Ajaran {settings.academicYearSemester}
          </div>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="font-bold text-slate-900">{titleMap[docType]}</div>
        <div className="text-slate-700">
          Bobot Penilaian: Lingkup Materi {settings.weightLingkupMateri}% + SAS {settings.weightSas}% · KKTP Umum: {settings.globalKktp}
        </div>
      </div>

      {/* Isi Dokumen Sesuai Jenis */}
      {docType === 'rekap_5_mapel' && (
        <table className="w-full text-[11px] border-collapse">
          <thead>
            <tr className="bg-slate-100 text-left">
              <th className="w-8 text-center">No</th>
              <th className="w-24">NISN</th>
              <th>Nama Siswa</th>
              {subjects.map((subj) => (
                <th key={subj.id} className="text-right w-20">
                  {subj.shortName}
                </th>
              ))}
              <th className="text-right w-20">Rata-rata</th>
              <th className="text-center w-20">Tuntas</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student, idx) => {
              const scores: number[] = [];
              let tuntas = 0;
              return (
                <tr key={student.id}>
                  <td className="text-center font-mono-tabular">{idx + 1}</td>
                  <td className="font-mono-tabular">{student.nisn}</td>
                  <td className="font-medium">{student.name}</td>
                  {subjects.map((subj) => {
                    const minRaw = computeObservedMinMaxRaw(students, subj, records, settings).min;
                    const { min: minSas, max: maxSas } = computeObservedMinMaxSas(students, subj, records);
                    const adj = adjustments[subj.id] ?? createDefaultAdjustmentConfig();
                    const m = computeStudentSubjectMetrics(
                      student.id,
                      subj,
                      records[makeRecordKey(student.id, subj.id)],
                      adj,
                      settings,
                      minRaw,
                      minSas,
                      maxSas
                    );
                    if (m.finalScore !== null) scores.push(m.finalScore);
                    if (m.isTuntasFinal) tuntas += 1;
                    return (
                      <td key={subj.id} className="text-right font-mono-tabular">
                        {m.finalScore ?? '-'}
                      </td>
                    );
                  })}
                  <td className="text-right font-mono-tabular font-semibold">
                    {scores.length > 0
                      ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)
                      : '-'}
                  </td>
                  <td className="text-center font-mono-tabular">
                    {tuntas}/{subjects.length}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {docType === 'nilai_mapel' && activeSubject && (
        <>
          <div className="mb-2 text-[11px] text-slate-700">
            KKTP {activeSubject.name}: {getEffectiveKktp(activeSubject, settings)}
            {(() => {
              const adj = adjustments[activeSubject.id] ?? createDefaultAdjustmentConfig();
              if (!isAdjustmentActive(adj) || !adj.appliedToFinal) return '';
              const parts: string[] = [];
              if (adj.sasKatrolMode && adj.sasKatrolMode !== 'off') {
                parts.push(`Katrol SAS (${adj.sasKatrolMode}, Floor ${adj.sasMinFloor})`);
              } else if (adj.sasFloorEnabled) {
                parts.push(`Floor SAS ${adj.sasMinFloor}`);
              }
              if (adj.enabled) {
                parts.push(
                  adj.mode === 'scale_floor'
                    ? `Skala ${adj.scaleFactor.toFixed(2)}x, Floor ${adj.minFloor}`
                    : `Konversi Proporsional, Floor ${adj.minFloor}`
                );
              }
              return ` · Penyesuaian Diterapkan (${parts.join(' + ')})`;
            })()}
          </div>
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-slate-100 text-left">
                <th className="w-8 text-center">No</th>
                <th className="w-24">NISN</th>
                <th>Nama Siswa</th>
                {activeSubject.topicGroups.map((tg) => (
                  <th key={tg.id} className="text-right">
                    {tg.code}
                  </th>
                ))}
                <th className="text-right w-14">SAS</th>
                <th className="text-right w-16">Mentah</th>
                <th className="text-right w-16">Akhir</th>
                <th className="w-28">Status</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student, idx) => {
                const rec = records[makeRecordKey(student.id, activeSubject.id)];
                const minRaw = computeObservedMinMaxRaw(
                  students,
                  activeSubject,
                  records,
                  settings
                ).min;
                const { min: minSas, max: maxSas } = computeObservedMinMaxSas(
                  students,
                  activeSubject,
                  records
                );
                const adj = adjustments[activeSubject.id] ?? createDefaultAdjustmentConfig();
                const m = computeStudentSubjectMetrics(
                  student.id,
                  activeSubject,
                  rec,
                  adj,
                  settings,
                  minRaw,
                  minSas,
                  maxSas
                );
                return (
                  <tr key={student.id}>
                    <td className="text-center font-mono-tabular">{idx + 1}</td>
                    <td className="font-mono-tabular">{student.nisn}</td>
                    <td className="font-medium">{student.name}</td>
                    {activeSubject.topicGroups.map((tg) => {
                      const entry = rec?.topicScores[tg.id];
                      return (
                        <td key={tg.id} className="text-right font-mono-tabular">
                          {entry?.score ?? '-'}
                          {entry?.needsReinforcement ? '*' : ''}
                        </td>
                      );
                    })}
                    <td className="text-right font-mono-tabular">
                      {m.sas ?? '-'}
                      {adj.appliedToFinal &&
                      m.simulatedSas !== null &&
                      m.sas !== null &&
                      m.simulatedSas !== m.sas
                        ? ` → ${m.simulatedSas}`
                        : ''}
                    </td>
                    <td className="text-right font-mono-tabular">{m.rawFinal ?? '-'}</td>
                    <td className="text-right font-mono-tabular font-semibold">
                      {m.finalScore ?? '-'}
                    </td>
                    <td>
                      {m.finalScore === null
                        ? 'Belum Dinilai'
                        : m.isTuntasFinal
                          ? 'Tuntas'
                          : 'Perlu Penguatan'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="mt-2 text-[10px] text-slate-600">
            Catatan: Tanda (*) menandakan Kelompok TP yang ditandai perlu penguatan/remidial.
          </div>
        </>
      )}

      {docType === 'deskripsi_mapel' && activeSubject && (
        <table className="w-full text-[11px] border-collapse">
          <thead>
            <tr className="bg-slate-100 text-left">
              <th className="w-8 text-center">No</th>
              <th className="w-44">Nama Siswa</th>
              <th className="w-16 text-right">Nilai</th>
              <th>Deskripsi Capaian Rapor (PPA 2025)</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student, idx) => {
              const rec = records[makeRecordKey(student.id, activeSubject.id)];
              const minRaw = computeObservedMinMaxRaw(
                students,
                activeSubject,
                records,
                settings
              ).min;
              const { min: minSas, max: maxSas } = computeObservedMinMaxSas(
                students,
                activeSubject,
                records
              );
              const adj = adjustments[activeSubject.id] ?? createDefaultAdjustmentConfig();
              const m = computeStudentSubjectMetrics(
                student.id,
                activeSubject,
                rec,
                adj,
                settings,
                minRaw,
                minSas,
                maxSas
              );
              return (
                <tr key={student.id} className="print-break-inside-avoid">
                  <td className="text-center font-mono-tabular align-top">{idx + 1}</td>
                  <td className="align-top">
                    <div className="font-semibold">{student.name}</div>
                    <div className="text-[10px] text-slate-600 font-mono-tabular">
                      NISN: {student.nisn}
                    </div>
                  </td>
                  <td className="text-right font-mono-tabular font-semibold align-top">
                    {m.finalScore ?? '-'}
                  </td>
                  <td className="align-top leading-relaxed">
                    {rec?.reportDescription || '-'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {/* Blok Pengesahan Tanda Tangan */}
      <div className="print-break-inside-avoid mt-8 grid grid-cols-2 gap-12 text-xs">
        <div className="pl-6">
          <div>Mengetahui,</div>
          <div className="font-semibold">Kepala Sekolah {settings.schoolName}</div>
          <div className="h-16" />
          <div className="font-semibold underline underline-offset-2">
            {settings.principalName || '........................................'}
          </div>
          <div>NIP. {settings.principalNip || '-'}</div>
        </div>
        <div className="pl-12">
          <div>{todayLabel}</div>
          <div className="font-semibold">Wali Kelas / Guru {settings.classPhase}</div>
          <div className="h-16" />
          <div className="font-semibold underline underline-offset-2">
            {settings.teacherName || '........................................'}
          </div>
          <div>NIP. {settings.teacherNip || '-'}</div>
        </div>
      </div>
    </div>
  );
}
