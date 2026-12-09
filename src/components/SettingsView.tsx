import { useRef, useState } from 'react';
import { Download, LogIn, LogOut, RotateCcw, Save, Upload } from 'lucide-react';
import { GRADE_LEVEL_PRESETS } from '../data/gradePresets';
import type { AppState, GradeLevelKey, SchoolSettings } from '../types/assessment';

interface SettingsViewProps {
  settings: SchoolSettings;
  state: AppState;
  userEmail: string | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateSettings: (patch: Partial<SchoolSettings>) => void;
  onSelectClass: (gradeLevel: GradeLevelKey) => void;
  onRequestApplyGradePreset: (gradeLevel: GradeLevelKey, withSampleScores: boolean) => void;
  onManualSave: () => void;
  onDownloadBackup: () => void;
  onRestoreBackup: (rawText: string) => boolean;
  onRequestResetDefault: () => void;
}

export function SettingsView({
  settings,
  state,
  userEmail,
  authBusy,
  onSignIn,
  onSignOut,
  onUpdateSettings,
  onSelectClass,
  onRequestApplyGradePreset,
  onManualSave,
  onDownloadBackup,
  onRestoreBackup,
  onRequestResetDefault,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [restoreFeedback, setRestoreFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const handleWeightLmChange = (val: number) => {
    const clampedLm = Math.max(0, Math.min(100, Math.round(val)));
    onUpdateSettings({
      weightLingkupMateri: clampedLm,
      weightSas: 100 - clampedLm,
    });
  };

  const handleWeightSasChange = (val: number) => {
    const clampedSas = Math.max(0, Math.min(100, Math.round(val)));
    onUpdateSettings({
      weightSas: clampedSas,
      weightLingkupMateri: 100 - clampedSas,
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onRestoreBackup(String(reader.result ?? ''));
      setRestoreFeedback(
        ok
          ? { type: 'ok', text: 'Data cadangan berhasil dipulihkan.' }
          : {
              type: 'err',
              text: 'Berkas JSON tidak valid atau format tidak sesuai.',
            }
      );
      window.setTimeout(() => setRestoreFeedback(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const formattedUpdated = (() => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(state.updatedAt));
    } catch {
      return '-';
    }
  })();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-base font-semibold text-slate-900">
          Identitas Sekolah, Parameter KKTP & Pengaturan Bobot
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Seluruh perubahan langsung tersimpan otomatis ke penyimpanan peramban dan digunakan pada header cetak maupun rumus nilai akhir.
        </p>
      </div>

      {/* School & Class Identity */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3">
          1. Identitas Sekolah & Wali Kelas
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nama Sekolah
            </label>
            <input
              type="text"
              value={settings.schoolName}
              onChange={(e) => onUpdateSettings({ schoolName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              NPSN
            </label>
            <input
              type="text"
              value={settings.npsn}
              onChange={(e) => onUpdateSettings({ npsn: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono-tabular text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Jenjang Kelas SD (Kelas 1 – Kelas 6)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={settings.gradeLevel}
                onChange={(e) => {
                  const key = e.target.value as GradeLevelKey;
                  onSelectClass(key);
                }}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              >
                {(Object.keys(GRADE_LEVEL_PRESETS) as GradeLevelKey[]).map((key) => {
                  const p = GRADE_LEVEL_PRESETS[key];
                  return (
                    <option key={key} value={key}>
                      {p.classPhase}
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                onClick={() => onRequestApplyGradePreset(settings.gradeLevel, false)}
                className="cursor-pointer whitespace-nowrap rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 transition-colors"
              >
                Sesuaikan Mapel & TP
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Label Kelas / Fase (Rapor & Cetak)
            </label>
            <input
              type="text"
              value={settings.classPhase}
              onChange={(e) => onUpdateSettings({ classPhase: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Tahun Ajaran & Semester
            </label>
            <input
              type="text"
              value={settings.academicYearSemester}
              onChange={(e) =>
                onUpdateSettings({ academicYearSemester: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nama Wali Kelas / Guru Kelas
            </label>
            <input
              type="text"
              value={settings.teacherName}
              onChange={(e) => onUpdateSettings({ teacherName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              NIP Wali Kelas
            </label>
            <input
              type="text"
              value={settings.teacherNip}
              onChange={(e) => onUpdateSettings({ teacherNip: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono-tabular text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nama Kepala Sekolah (untuk Lembar Cetak)
            </label>
            <input
              type="text"
              value={settings.principalName}
              onChange={(e) => onUpdateSettings({ principalName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              NIP Kepala Sekolah
            </label>
            <input
              type="text"
              value={settings.principalNip}
              onChange={(e) => onUpdateSettings({ principalNip: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono-tabular text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* KKTP & Weighting Rules */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3">
          2. KKTP Umum & Bobot Nilai Akhir Mapel
        </h3>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              KKTP / Batas Ketercapaian Umum
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={settings.globalKktp}
              onChange={(e) =>
                onUpdateSettings({
                  globalKktp: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono-tabular text-sm font-semibold text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Dapat disesuaikan per mapel pada menu Master Data.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Bobot Rata-rata Lingkup Materi (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={settings.weightLingkupMateri}
              onChange={(e) => handleWeightLmChange(Number(e.target.value) || 0)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono-tabular text-sm font-semibold text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Bobot Sumatif Akhir Semester / SAS (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={settings.weightSas}
              onChange={(e) => handleWeightSasChange(Number(e.target.value) || 0)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono-tabular text-sm font-semibold text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
          Rumus Nilai Mentah Aktif:{' '}
          <span className="font-mono-tabular font-semibold text-slate-900">
            (Rata-rata Lingkup Materi × {settings.weightLingkupMateri}%) + (Nilai SAS × {settings.weightSas}%)
          </span>
        </div>
      </section>

      {/* Storage, Cloud Account, Backup & Reset */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h3 className="text-sm font-semibold text-slate-900">
            3. Akun Guru, Penyimpanan Data, Cadangan & Reset
          </h3>
          <span className="text-xs text-slate-500">
            Terakhir disimpan: {formattedUpdated}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-slate-600">
          {userEmail
            ? `Anda masuk sebagai ${userEmail}. Seluruh data siswa, mata pelajaran, nilai, deskripsi rapor, dan catatan kelas tersimpan otomatis ke database akun Anda serta dicadangkan di peramban.`
            : 'Masuk dengan akun Google untuk menyimpan seluruh data siswa, nilai, dan deskripsi rapor secara permanen di database lintas perangkat, atau gunakan cadangan file JSON.'}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {userEmail ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>Keluar ({userEmail})</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignIn}
              className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-50 transition-colors"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{authBusy ? 'Menghubungkan...' : 'Masuk Akun Google'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onManualSave();
              setSavedNotice(true);
              window.setTimeout(() => setSavedNotice(false), 2500);
            }}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 transition-colors"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Simpan Sekarang</span>
          </button>

          <button
            type="button"
            onClick={onDownloadBackup}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
            <span>Unduh Cadangan JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Upload className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
            <span>Pulihkan dari JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={onRequestResetDefault}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors sm:ml-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset ke Data Contoh Bawaan</span>
          </button>
        </div>

        {savedNotice && (
          <div className="text-xs font-medium text-emerald-700">
            {userEmail
              ? 'Data berhasil disimpan ke database akun Anda dan peramban.'
              : 'Data berhasil disimpan ke penyimpanan peramban.'}
          </div>
        )}
        {restoreFeedback && (
          <div
            className={`text-xs font-medium ${
              restoreFeedback.type === 'ok' ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {restoreFeedback.text}
          </div>
        )}
      </section>
    </div>
  );
}
