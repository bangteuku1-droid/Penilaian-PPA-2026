import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Save,
  Upload,
} from 'lucide-react';

interface SaveMenuButtonProps {
  updatedAt: string;
  onManualSave: () => void;
  onDownloadJson: () => void;
  onRestoreJson: (rawText: string) => boolean;
  onExportCrossCsv: () => void;
}

export function SaveMenuButton({
  updatedAt,
  onManualSave,
  onDownloadJson,
  onRestoreJson,
  onExportCrossCsv,
}: SaveMenuButtonProps) {
  const [open, setOpen] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const timeLabel = (() => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date(updatedAt));
    } catch {
      return '-';
    }
  })();

  const handleSaveClick = () => {
    onManualSave();
    setSavedToast(true);
    setOpen(false);
    window.setTimeout(() => setSavedToast(false), 2500);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onRestoreJson(String(reader.result ?? ''));
      setRestoreMessage(
        ok ? 'Cadangan JSON berhasil dimuat.' : 'Format file JSON tidak sesuai.'
      );
      window.setTimeout(() => setRestoreMessage(null), 3200);
    };
    reader.readAsText(file);
    e.target.value = '';
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative flex items-center gap-2.5">
      {savedToast && (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tersimpan ({timeLabel})</span>
        </span>
      )}
      {restoreMessage && (
        <span className="text-[11px] font-medium text-sky-700">{restoreMessage}</span>
      )}

      <div className="inline-flex rounded-lg border border-slate-200 bg-white">
        <button
          type="button"
          onClick={handleSaveClick}
          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-l-lg px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
        >
          <Save className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
          <span>Simpan</span>
        </button>
        <button
          type="button"
          aria-label="Buka menu opsi simpan"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="cursor-pointer rounded-r-lg border-l border-slate-200 px-2 py-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors"
        >
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <div className="px-3 py-1.5 text-[11px] text-slate-500 border-b border-slate-100 mb-1">
            Terakhir tersimpan: <span className="font-mono-tabular font-medium text-slate-700">{timeLabel}</span>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={handleSaveClick}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            <Save className="h-3.5 w-3.5 text-sky-700 shrink-0" aria-hidden="true" />
            <span>Simpan ke Peramban Sekarang</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onDownloadJson();
              setOpen(false);
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-sky-700 shrink-0" aria-hidden="true" />
            <span>Simpan Cadangan File (.json)</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onExportCrossCsv();
              setOpen(false);
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>Simpan Rekap Tabel (.csv)</span>
          </button>

          <div className="my-1 border-t border-slate-100" />

          <button
            type="button"
            role="menuitem"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span>Muat File Cadangan (.json)</span>
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
