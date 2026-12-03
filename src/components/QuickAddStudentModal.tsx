import { useState } from 'react';
import { Plus, Upload, UserPlus, X } from 'lucide-react';
import type { Student } from '../types/assessment';

interface QuickAddStudentModalProps {
  open: boolean;
  classPhase: string;
  students: Student[];
  onClose: () => void;
  onAddStudent: (student: Omit<Student, 'id'>) => void;
  onImportStudents: (items: Array<Omit<Student, 'id'>>) => void;
}

type ModalMode = 'single' | 'bulk';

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

export function QuickAddStudentModal({
  open,
  classPhase,
  students,
  onClose,
  onAddStudent,
  onImportStudents,
}: QuickAddStudentModalProps) {
  const [mode, setMode] = useState<ModalMode>('single');
  const [name, setName] = useState('');
  const [nisn, setNisn] = useState('');
  const [note, setNote] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) return null;

  const parsedBulk = parseBulkStudentsText(bulkText);

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddStudent({
      name: trimmed,
      nisn: nisn.trim() || '-',
      generalFormativeNote: note.trim(),
    });
    setName('');
    setNisn('');
    setNote('');
    setFeedback(`"${trimmed}" berhasil ditambahkan ke ${classPhase}.`);
    window.setTimeout(() => setFeedback(null), 3000);
  };

  const handleBulkSubmit = () => {
    if (parsedBulk.length === 0) return;
    onImportStudents(parsedBulk);
    setBulkText('');
    setFeedback(`${parsedBulk.length} siswa berhasil ditambahkan ke ${classPhase}.`);
    window.setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-student-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="quick-add-student-title"
                className="text-base font-semibold text-slate-900"
              >
                Tambah Data Siswa — {classPhase}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Siswa baru langsung terhubung ke seluruh mata pelajaran dan Kelompok TP pada {classPhase}. Saat ini terdaftar {students.length} siswa.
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

        <div className="p-6 space-y-5">
          {/* Segmented Switcher */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`cursor-pointer whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'single'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tambah Satu Siswa
            </button>
            <button
              type="button"
              onClick={() => setMode('bulk')}
              className={`cursor-pointer whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'bulk'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Impor Daftar Nama / CSV
            </button>
          </div>

          {mode === 'single' ? (
            <form onSubmit={handleSingleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap Siswa
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Muhammad Fatih Al-Ayyubi"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NISN
                  </label>
                  <input
                    type="text"
                    value={nisn}
                    onChange={(e) => setNisn(e.target.value)}
                    placeholder="0155821920"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono-tabular text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Formatif Awal Wali Kelas (Opsional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Catatan proses belajar, keaktifan, atau kebutuhan bimbingan awal..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Selesai
                </button>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Simpan Siswa ke {classPhase}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tempel Daftar Nama atau Data CSV (<span className="font-mono-tabular">NISN, Nama Siswa</span>)
                </label>
                <textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'0175300311, Aulia Zahra\n0175300312, Rayyan Pratama\nSiti Khadijah'}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/40 px-3 py-2 font-mono-tabular text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  {parsedBulk.length > 0
                    ? `${parsedBulk.length} siswa siap ditambahkan ke ${classPhase}`
                    : 'Masukkan minimal satu baris nama siswa'}
                </span>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    disabled={parsedBulk.length === 0}
                    onClick={handleBulkSubmit}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Impor {parsedBulk.length || ''} Siswa</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {feedback && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
              {feedback}
            </div>
          )}

          {/* Compact Current Roster Summary */}
          <div className="border-t border-slate-100 pt-4">
            <div className="text-xs font-semibold text-slate-700 mb-2">
              Daftar Siswa Terdaftar di {classPhase} ({students.length})
            </div>
            {students.length === 0 ? (
              <div className="text-xs text-slate-500">Belum ada siswa di kelas ini.</div>
            ) : (
              <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-700">
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {students.map((st, idx) => (
                    <div key={st.id} className="truncate py-0.5">
                      <span className="font-mono-tabular text-slate-400 mr-1.5">
                        {idx + 1}.
                      </span>
                      <span className="font-medium text-slate-800">{st.name}</span>
                      {st.nisn && st.nisn !== '-' && (
                        <span className="ml-1.5 font-mono-tabular text-[11px] text-slate-400">
                          ({st.nisn})
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
