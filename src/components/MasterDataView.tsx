import { useEffect, useState } from 'react';
import {
  BookOpen,
  GraduationCap,
  Plus,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  EXTRA_SUBJECT_TEMPLATES,
  GRADE_LEVEL_PRESETS,
  type ExtraSubjectTemplate,
} from '../data/gradePresets';
import type {
  GradeLevelKey,
  SchoolSettings,
  Student,
  Subject,
} from '../types/assessment';

interface MasterDataViewProps {
  settings: SchoolSettings;
  subjects: Subject[];
  students: Student[];
  onAddStudent: (student: Omit<Student, 'id'>) => void;
  onImportStudents: (items: Array<Omit<Student, 'id'>>) => void;
  onUpdateStudent: (studentId: string, patch: Partial<Omit<Student, 'id'>>) => void;
  onRequestDeleteStudent: (student: Student) => void;
  onAddSubjectCustom: (name: string, shortName: string) => void;
  onAddSubjectFromTemplate: (template: ExtraSubjectTemplate) => void;
  onRequestDeleteSubject: (subject: Subject) => void;
  onRequestApplyGradePreset: (gradeLevel: GradeLevelKey, withSampleScores: boolean) => void;
  onUpdateSubject: (subjectId: string, patch: Partial<Omit<Subject, 'id' | 'topicGroups'>>) => void;
  onAddTopicGroup: (subjectId: string) => void;
  onUpdateTopicGroup: (
    subjectId: string,
    topicId: string,
    patch: { code?: string; title?: string; summary?: string }
  ) => void;
  onDeleteTopicGroup: (subjectId: string, topicId: string) => void;
}

type MasterSubTab = 'students' | 'subjects';

function parseBulkStudentsText(rawText: string): Array<Omit<Student, 'id'>> {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: Array<Omit<Student, 'id'>> = [];
  for (const line of lines) {
    const sep = line.includes(';') ? ';' : line.includes(',') ? ',' : null;
    if (sep) {
      const parts = line.split(sep).map((p) => p.trim());
      if (parts.length >= 2) {
        const firstIsDigits = /^\d{4,}$/.test(parts[0]);
        const nisn = firstIsDigits ? parts[0] : /^\d{4,}$/.test(parts[1]) ? parts[1] : '';
        const name = firstIsDigits ? parts[1] : parts[0];
        if (name) {
          parsed.push({
            nisn: nisn || '-',
            name,
            generalFormativeNote: parts[2] ?? '',
          });
        }
        continue;
      }
    }
    if (/^(no|nisn|nama)/i.test(line)) continue;
    parsed.push({
      nisn: '-',
      name: line,
      generalFormativeNote: '',
    });
  }
  return parsed;
}

export function MasterDataView({
  settings,
  subjects,
  students,
  onAddStudent,
  onImportStudents,
  onUpdateStudent,
  onRequestDeleteStudent,
  onAddSubjectCustom,
  onAddSubjectFromTemplate,
  onRequestDeleteSubject,
  onRequestApplyGradePreset,
  onUpdateSubject,
  onAddTopicGroup,
  onUpdateTopicGroup,
  onDeleteTopicGroup,
}: MasterDataViewProps) {
  const [subTab, setSubTab] = useState<MasterSubTab>('subjects');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects[0]?.id ?? ''
  );

  // Grade preset preview selector
  const [targetGrade, setTargetGrade] = useState<GradeLevelKey>(settings.gradeLevel);

  useEffect(() => {
    setTargetGrade(settings.gradeLevel);
  }, [settings.gradeLevel]);

  // Add custom subject state
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectShort, setNewSubjectShort] = useState('');

  // Manual add student state
  const [newName, setNewName] = useState('');
  const [newNisn, setNewNisn] = useState('');
  const [newNote, setNewNote] = useState('');

  // Bulk import state
  const [bulkText, setBulkText] = useState('');
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const parsedBulk = parseBulkStudentsText(bulkText);
  const selectedSubject =
    subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0];
  const activePreset = GRADE_LEVEL_PRESETS[targetGrade];
  const currentFase = GRADE_LEVEL_PRESETS[settings.gradeLevel]?.fase ?? 'Fase C';

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddStudent({
      name: trimmed,
      nisn: newNisn.trim() || '-',
      generalFormativeNote: newNote.trim(),
    });
    setNewName('');
    setNewNisn('');
    setNewNote('');
  };

  const handleBulkImport = () => {
    if (parsedBulk.length === 0) return;
    onImportStudents(parsedBulk);
    setBulkText('');
    setImportNotice(`${parsedBulk.length} siswa berhasil ditambahkan ke daftar kelas.`);
    window.setTimeout(() => setImportNotice(null), 3000);
  };

  const handleCreateCustomSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newSubjectName.trim();
    if (!trimmedName) return;
    const trimmedShort =
      newSubjectShort.trim() ||
      (trimmedName.length > 12 ? trimmedName.slice(0, 12) : trimmedName);
    onAddSubjectCustom(trimmedName, trimmedShort);
    setNewSubjectName('');
    setNewSubjectShort('');
  };

  const existingSubjectNamesLower = new Set(
    subjects.map((s) => s.name.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Sub-tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Master Data Siswa, Jenjang Kelas 1–6, Mapel & Kelompok TP
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Pilih jenjang kelas (Fase A, B, C), tambah mata pelajaran lain sesuai kebutuhan sekolah, serta kelola daftar siswa dan Kelompok TP.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setSubTab('subjects')}
            className={`inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              subTab === 'subjects'
                ? 'bg-sky-700 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mapel & TP ({subjects.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('students')}
            className={`inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              subTab === 'students'
                ? 'bg-sky-700 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Daftar Siswa {settings.classPhase} ({students.length})</span>
          </button>
        </div>
      </div>

      {subTab === 'students' ? (
        <div className="space-y-6">
          {/* Add Manual + Quick Import Split */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Manual Form */}
            <form
              onSubmit={handleCreateStudent}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Tambah Siswa Manual
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tambahkan satu siswa baru beserta NISN dan catatan awal bila ada.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap Siswa
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Contoh: Nadia Putri Lestari"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NISN
                  </label>
                  <input
                    type="text"
                    value={newNisn}
                    onChange={(e) => setNewNisn(e.target.value)}
                    placeholder="0145821911"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono-tabular text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Formatif Awal (Opsional)
                </label>
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Catatan proses belajar atau gaya belajar siswa..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tambah Siswa</span>
                </button>
              </div>
            </form>

            {/* Quick CSV / Paste Import */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Impor Cepat Daftar Nama / CSV
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tempel satu nama per baris, atau format <span className="font-mono-tabular">NISN, Nama Siswa</span> dari Excel/CSV.
                </p>
              </div>

              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'0145821911, Arif Rahman Hakim\n0145821912, Zahra Aulia Putri\nBudi Santoso'}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/40 px-3 py-2 font-mono-tabular text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-500">
                  {parsedBulk.length > 0
                    ? `${parsedBulk.length} siswa siap diimpor`
                    : 'Belum ada baris siap impor'}
                </span>

                <button
                  type="button"
                  disabled={parsedBulk.length === 0}
                  onClick={handleBulkImport}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Impor ke Daftar Siswa</span>
                </button>
              </div>

              {importNotice && (
                <div className="text-xs font-medium text-emerald-700">{importNotice}</div>
              )}
            </div>
          </div>

          {/* Student List Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="w-12 px-3 py-3 text-center font-semibold">No</th>
                    <th className="w-36 px-3 py-3 font-semibold">NISN</th>
                    <th className="w-64 px-3 py-3 font-semibold">Nama Lengkap</th>
                    <th className="px-3 py-3 font-semibold">Catatan Formatif Umum</th>
                    <th className="w-20 px-3 py-3 text-center font-semibold">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        Daftar siswa masih kosong. Silakan tambah manual atau impor dari daftar nama di atas.
                      </td>
                    </tr>
                  ) : (
                    students.map((student, idx) => (
                      <tr key={student.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 text-center font-mono-tabular text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label={`NISN ${student.name}`}
                            value={student.nisn}
                            onChange={(e) =>
                              onUpdateStudent(student.id, { nisn: e.target.value })
                            }
                            className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono-tabular text-xs text-slate-800 focus:border-sky-600 focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label={`Nama siswa ${student.name}`}
                            value={student.name}
                            onChange={(e) =>
                              onUpdateStudent(student.id, { name: e.target.value })
                            }
                            className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            aria-label={`Catatan formatif umum ${student.name}`}
                            value={student.generalFormativeNote}
                            onChange={(e) =>
                              onUpdateStudent(student.id, {
                                generalFormativeNote: e.target.value,
                              })
                            }
                            placeholder="Catatan pengamatan proses belajar..."
                            className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-sky-600 focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => onRequestDeleteStudent(student)}
                            aria-label={`Hapus ${student.name}`}
                            className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Grade Level Selector (Kelas 1 - Kelas 6) & Add Subject Section */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Jenjang Kelas 1 - 6 Preset Switcher */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 lg:col-span-7">
              <div className="flex items-start gap-3">
                <GraduationCap className="h-5 w-5 text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Pilih Jenjang Kelas SD (Kelas 1 s.d. Kelas 6)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Memuat susunan mata pelajaran serta Kelompok TP / Lingkup Materi khusus sesuai fase kelas yang Anda ajar.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {(Object.keys(GRADE_LEVEL_PRESETS) as GradeLevelKey[]).map((key) => {
                  const preset = GRADE_LEVEL_PRESETS[key];
                  const isSelected = targetGrade === key;
                  const isCurrent = settings.gradeLevel === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTargetGrade(key)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-2 text-center transition-colors ${
                        isSelected
                          ? 'border-sky-700 bg-sky-700 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-semibold">{preset.label}</div>
                      <div
                        className={`text-[10px] ${
                          isSelected ? 'text-sky-100' : 'text-slate-400'
                        }`}
                      >
                        {preset.fase}
                        {isCurrent ? ' · Aktif' : ''}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                <div className="font-semibold text-slate-900">
                  Pratinjau {activePreset.classPhase} ({activePreset.subjects.length} Mapel)
                </div>
                <p className="mt-1 text-slate-600">{activePreset.summary}</p>
                <div className="mt-2 text-[11px] text-slate-500">
                  Mapel: {activePreset.subjects.map((s) => s.name).join(' · ')}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                  <button
                    type="button"
                    onClick={() => onRequestApplyGradePreset(targetGrade, false)}
                    className="cursor-pointer whitespace-nowrap rounded-lg bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 transition-colors"
                  >
                    Terapkan Mapel & TP {activePreset.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestApplyGradePreset(targetGrade, true)}
                    className="cursor-pointer whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    Terapkan + Isi Contoh Nilai {activePreset.label}
                  </button>
                </div>
              </div>
            </section>

            {/* Tambah Mata Pelajaran Lain */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 lg:col-span-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Tambah Mata Pelajaran Lain
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tambahkan mapel tambahan (PJOK, Bahasa Inggris, Agama, Mulok, atau mapel kustom) beserta TP awal sesuai {currentFase}.
                </p>
              </div>

              <div>
                <div className="text-[11px] font-medium text-slate-500 mb-2">
                  Tambah Cepat Mapel SD ({currentFase}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EXTRA_SUBJECT_TEMPLATES.map((tpl) => {
                    const alreadyExists = existingSubjectNamesLower.has(
                      tpl.name.toLowerCase()
                    );
                    return (
                      <button
                        key={tpl.key}
                        type="button"
                        disabled={alreadyExists}
                        onClick={() => onAddSubjectFromTemplate(tpl)}
                        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:border-sky-300 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-45 transition-colors"
                      >
                        <Plus className="h-3 w-3 text-sky-700" aria-hidden="true" />
                        <span>{tpl.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <form
                onSubmit={handleCreateCustomSubject}
                className="border-t border-slate-100 pt-3 space-y-3"
              >
                <div className="text-[11px] font-medium text-slate-500">
                  Atau Buat Mapel Kustom:
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    placeholder="Nama Mapel (misal: Koding SD)"
                    className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newSubjectShort}
                    onChange={(e) => setNewSubjectShort(e.target.value)}
                    placeholder="Singkatan"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                  <span>Tambah Mapel Kustom</span>
                </button>
              </form>
            </section>
          </div>

          {/* Subject Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
            {subjects.map((subj) => {
              const isActive = subj.id === selectedSubject?.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(subj.id)}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-sky-700 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {subj.name} ({subj.topicGroups.length} TP)
                </button>
              );
            })}
          </div>

          {selectedSubject && (
            <div className="space-y-6">
              {/* Subject Identity & Per-Subject KKTP */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Identitas Mata Pelajaran & Batas Ketercapaian (KKTP)
                  </h3>

                  {subjects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRequestDeleteSubject(selectedSubject)}
                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hapus Mapel Ini</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Mata Pelajaran
                    </label>
                    <input
                      type="text"
                      value={selectedSubject.name}
                      onChange={(e) =>
                        onUpdateSubject(selectedSubject.id, { name: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Singkatan Tabel Rekap
                    </label>
                    <input
                      type="text"
                      value={selectedSubject.shortName}
                      onChange={(e) =>
                        onUpdateSubject(selectedSubject.id, {
                          shortName: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      KKTP Mapel Ini
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSubject(selectedSubject.id, {
                            customKktp:
                              selectedSubject.customKktp === null
                                ? settings.globalKktp
                                : null,
                          })
                        }
                        className={`cursor-pointer whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          selectedSubject.customKktp === null
                            ? 'border-sky-700 bg-sky-50 text-sky-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {selectedSubject.customKktp === null
                          ? `Ikuti Global (${settings.globalKktp})`
                          : 'Kustom Mapel'}
                      </button>

                      {selectedSubject.customKktp !== null && (
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={selectedSubject.customKktp}
                          onChange={(e) => {
                            const val = Math.max(
                              0,
                              Math.min(100, Number(e.target.value) || 0)
                            );
                            onUpdateSubject(selectedSubject.id, { customKktp: val });
                          }}
                          className="w-20 rounded-lg border border-slate-200 bg-white px-3 py-2 text-right font-mono-tabular text-xs font-semibold text-slate-900 focus:border-sky-600 focus:outline-none"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Topic Groups / Lingkup Materi List */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Kelompok TP / Lingkup Materi — {selectedSubject.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Ringkasan TP digunakan langsung oleh generator deskripsi capaian rapor otomatis PPA 2025.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAddTopicGroup(selectedSubject.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tambah Kelompok TP</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-200 border-t border-slate-200">
                  {selectedSubject.topicGroups.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      Belum ada Kelompok TP. Klik &ldquo;Tambah Kelompok TP&rdquo; untuk membuat lingkup materi.
                    </div>
                  ) : (
                    selectedSubject.topicGroups.map((tg) => (
                      <div
                        key={tg.id}
                        className="grid grid-cols-1 gap-3 py-4 md:grid-cols-12 md:items-start"
                      >
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Kode
                          </label>
                          <input
                            type="text"
                            value={tg.code}
                            onChange={(e) =>
                              onUpdateTopicGroup(selectedSubject.id, tg.id, {
                                code: e.target.value,
                              })
                            }
                            placeholder="LM 1"
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono-tabular text-xs font-semibold text-slate-900 focus:border-sky-600 focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-4">
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Judul Lingkup Materi (Header Tabel)
                          </label>
                          <input
                            type="text"
                            value={tg.title}
                            onChange={(e) =>
                              onUpdateTopicGroup(selectedSubject.id, tg.id, {
                                title: e.target.value,
                              })
                            }
                            placeholder="Judul singkat lingkup materi..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-5">
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Ringkasan Kompetensi TP (Untuk Narasi Rapor)
                          </label>
                          <input
                            type="text"
                            value={tg.summary}
                            onChange={(e) =>
                              onUpdateTopicGroup(selectedSubject.id, tg.id, {
                                summary: e.target.value,
                              })
                            }
                            placeholder="contoh: mengoperasikan hitung pecahan dan desimal..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-sky-600 focus:outline-none"
                          />
                        </div>

                        <div className="flex justify-end md:col-span-1 md:pt-5">
                          <button
                            type="button"
                            onClick={() => onDeleteTopicGroup(selectedSubject.id, tg.id)}
                            aria-label={`Hapus ${tg.code}`}
                            className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
