import { useRef, useState } from 'react';
import {
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  FileUp,
  Upload,
} from 'lucide-react';
import type { Student } from '../types/assessment';
import {
  downloadStudentImportTemplate,
  parseBulkStudentsText,
  SAMPLE_IMPORT_TEMPLATE_TEXT,
} from '../utils/studentImport';

interface StudentImportPanelProps {
  classPhase: string;
  existingStudents: Student[];
  onImportStudents: (items: Array<Omit<Student, 'id'>>) => void;
  onClose?: () => void;
  submitLabel?: string;
}

export function StudentImportPanel({
  classPhase,
  existingStudents,
  onImportStudents,
  onClose,
  submitLabel,
}: StudentImportPanelProps) {
  const [bulkText, setBulkText] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsedRows = parseBulkStudentsText(bulkText, existingStudents);
  const duplicateCount = parsedRows.filter((r) => r.isDuplicate).length;
  const readyRows = skipDuplicates
    ? parsedRows.filter((r) => !r.isDuplicate)
    : parsedRows;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      setBulkText(content);
      setFileNotice(`File "${file.name}" berhasil dimuat.`);
      window.setTimeout(() => setFileNotice(null), 3500);
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleLoadSample = () => {
    setBulkText(SAMPLE_IMPORT_TEMPLATE_TEXT);
    setFileNotice('Contoh format templat dimuat ke kotak isian.');
    window.setTimeout(() => setFileNotice(null), 3000);
  };

  const handleSubmit = () => {
    if (readyRows.length === 0) return;
    onImportStudents(
      readyRows.map((row) => ({
        nisn: row.nisn,
        name: row.name,
        generalFormativeNote: row.generalFormativeNote,
      }))
    );
    setBulkText('');
    setImportFeedback(
      `${readyRows.length} siswa berhasil diimpor ke ${classPhase}.`
    );
    window.setTimeout(() => setImportFeedback(null), 3500);
  };

  return (
    <div className="space-y-3.5">
      {/* Template & File Upload Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadStudentImportTemplate(classPhase)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-sky-300 hover:bg-sky-50 transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>Unduh Templat CSV</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 transition-colors"
          >
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Unggah File (.csv / .txt)</span>
          </button>

          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <ClipboardPaste className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Isi Contoh Format</span>
          </button>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
          <span>Dukung salin-tempel langsung dari Excel</span>
        </span>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.tsv,.txt,text/csv,text/plain"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Textarea */}
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Tempel Data dari Excel/CSV atau Unggah File (<span className="font-mono-tabular">NISN, Nama Lengkap, Catatan</span>)
        </label>
        <textarea
          rows={4}
          value={bulkText}
          onChange={(e) => setBulkText(e.target.value)}
          placeholder={'NISN,Nama Lengkap Siswa,Catatan Formatif Awal\n0175300311,Aulia Zahra,Aktif berdiskusi\n0175300312,Rayyan Pratama,'}
          className="w-full rounded-lg border border-slate-200 bg-slate-50/40 px-3 py-2 font-mono-tabular text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none"
        />
      </div>

      {fileNotice && (
        <div className="text-xs font-medium text-sky-700">{fileNotice}</div>
      )}

      {/* Live Preview Table before Import */}
      {parsedRows.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700">
              Pratinjau Impor ({readyRows.length} siap masuk{duplicateCount > 0 ? ` · ${duplicateCount} sudah terdaftar` : ''})
            </span>

            {duplicateCount > 0 && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-600">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="rounded border-slate-300 accent-sky-700"
                />
                <span>Lewati siswa yang sudah terdaftar</span>
              </label>
            )}
          </div>

          <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full border-collapse text-left text-[11px]">
              <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="w-9 px-2.5 py-1.5 text-center font-semibold">No</th>
                  <th className="w-28 px-2.5 py-1.5 font-semibold">NISN</th>
                  <th className="px-2.5 py-1.5 font-semibold">Nama Siswa</th>
                  <th className="px-2.5 py-1.5 font-semibold">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parsedRows.map((row, idx) => (
                  <tr
                    key={`${row.nisn}-${row.name}-${idx}`}
                    className={
                      row.isDuplicate && skipDuplicates
                        ? 'bg-amber-50/40 text-slate-400 line-through'
                        : 'text-slate-800'
                    }
                  >
                    <td className="px-2.5 py-1.5 text-center font-mono-tabular text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-2.5 py-1.5 font-mono-tabular">{row.nisn}</td>
                    <td className="px-2.5 py-1.5 font-medium">
                      {row.name}
                      {row.isDuplicate && (
                        <span className="ml-1.5 text-[10px] font-normal text-amber-700 no-underline">
                          (Sudah ada)
                        </span>
                      )}
                    </td>
                    <td className="px-2.5 py-1.5 text-slate-500 truncate max-w-[180px]">
                      {row.generalFormativeNote || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-slate-500">
          {readyRows.length > 0
            ? `${readyRows.length} siswa siap ditambahkan ke ${classPhase}`
            : parsedRows.length > 0
              ? 'Seluruh baris sudah terdaftar di kelas ini'
              : 'Unduh templat, unggah CSV, atau tempel daftar siswa'}
        </span>

        <div className="flex items-center gap-2.5">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Tutup
            </button>
          )}
          <button
            type="button"
            disabled={readyRows.length === 0}
            onClick={handleSubmit}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {submitLabel ?? `Impor ${readyRows.length || ''} Siswa`}
            </span>
          </button>
        </div>
      </div>

      {importFeedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
          {importFeedback}
        </div>
      )}
    </div>
  );
}
