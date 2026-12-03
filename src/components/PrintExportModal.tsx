import { FileSpreadsheet, Printer, X } from 'lucide-react';
import type { PrintDocumentType, Subject } from '../types/assessment';

interface PrintExportModalProps {
  open: boolean;
  subjects: Subject[];
  activeSubjectId: string;
  onClose: () => void;
  onPrint: (docType: PrintDocumentType, subjectId: string) => void;
  onExportCrossCsv: () => void;
  onExportSubjectCsv: (subjectId: string) => void;
}

export function PrintExportModal({
  open,
  subjects,
  activeSubjectId,
  onClose,
  onPrint,
  onExportCrossCsv,
  onExportSubjectCsv,
}: PrintExportModalProps) {
  if (!open) return null;

  const activeSubject = subjects.find((s) => s.id === activeSubjectId) ?? subjects[0];

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-export-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 id="print-export-title" className="text-base font-semibold text-slate-900">
              Cetak Administrasi & Ekspor CSV
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Dokumen cetak dilengkapi kop sekolah dan kolom tanda tangan wali kelas serta kepala sekolah.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <h3 className="text-xs font-semibold text-slate-700 mb-2.5">
              Cetak Lembar Administrasi (PDF / Printer)
            </h3>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onPrint('rekap_5_mapel', activeSubject?.id ?? '')}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 text-left hover:border-sky-300 hover:bg-sky-50/40 transition-colors"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Cetak Rekap Lintas {subjects.length} Mapel
                  </div>
                  <div className="text-xs text-slate-500">
                    Nilai akhir seluruh mapel, rata-rata kelas, ketuntasan, dan ringkasan TP
                  </div>
                </div>
                <Printer className="h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
              </button>

              {activeSubject && (
                <>
                  <button
                    type="button"
                    onClick={() => onPrint('nilai_mapel', activeSubject.id)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 text-left hover:border-sky-300 hover:bg-sky-50/40 transition-colors"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        Cetak Daftar Nilai: {activeSubject.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        Skor per Kelompok TP, SAS, Nilai Mentah vs Akhir, dan status KKTP
                      </div>
                    </div>
                    <Printer className="h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onPrint('deskripsi_mapel', activeSubject.id)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 text-left hover:border-sky-300 hover:bg-sky-50/40 transition-colors"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        Cetak Deskripsi Rapor: {activeSubject.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        Nilai akhir beserta narasi capaian PPA 2025 tiap siswa
                      </div>
                    </div>
                    <Printer className="h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-semibold text-slate-700 mb-2.5">
              Unduh Arsip Spreadsheet (CSV)
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={onExportCrossCsv}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>CSV Rekap {subjects.length} Mapel</span>
              </button>

              {activeSubject && (
                <button
                  type="button"
                  onClick={() => onExportSubjectCsv(activeSubject.id)}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <span className="truncate">CSV {activeSubject.shortName}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
