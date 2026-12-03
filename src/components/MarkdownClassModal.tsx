import { Fragment, useMemo, useState } from 'react';
import { Check, Copy, Download, FileText, X } from 'lucide-react';
import type {
  SchoolSettings,
  Student,
  StudentSubjectRecord,
  Subject,
  SubjectAdjustmentConfig,
} from '../types/assessment';
import {
  buildClassMarkdownReport,
  downloadMarkdownFile,
} from '../utils/markdownExport';

interface MarkdownClassModalProps {
  open: boolean;
  settings: SchoolSettings;
  subjects: Subject[];
  students: Student[];
  records: Record<string, StudentSubjectRecord>;
  adjustments: Record<string, SubjectAdjustmentConfig>;
  markdownNotes: string;
  onUpdateMarkdownNotes: (notes: string) => void;
  onClose: () => void;
}

type MarkdownTab = 'report' | 'journal';

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono-tabular text-[11px] text-slate-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function SafeMarkdownPreview({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: Array<
    | { type: 'h1' | 'h2' | 'h3'; text: string }
    | { type: 'ul'; items: string[] }
    | { type: 'table'; header: string[]; rows: string[][] }
    | { type: 'p'; text: string }
  > = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }

    if (line.startsWith('### ')) {
      blocks.push({ type: 'h3', text: line.slice(4) });
      i += 1;
      continue;
    }
    if (line.startsWith('## ')) {
      blocks.push({ type: 'h2', text: line.slice(3) });
      i += 1;
      continue;
    }
    if (line.startsWith('# ')) {
      blocks.push({ type: 'h1', text: line.slice(2) });
      i += 1;
      continue;
    }

    if (line.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      const parseRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const header = parseRow(line);
      i += 2; // skip separator row
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', header, rows });
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      const items: string[] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))
      ) {
        items.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    blocks.push({ type: 'p', text: line });
    i += 1;
  }

  return (
    <div className="space-y-3 text-xs leading-relaxed text-slate-700">
      {blocks.map((block, bIdx) => {
        if (block.type === 'h1') {
          return (
            <h1 key={bIdx} className="text-base font-bold text-slate-900 border-b border-slate-200 pb-2">
              {renderInlineMarkdown(block.text)}
            </h1>
          );
        }
        if (block.type === 'h2') {
          return (
            <h2 key={bIdx} className="pt-2 text-sm font-semibold text-slate-900">
              {renderInlineMarkdown(block.text)}
            </h2>
          );
        }
        if (block.type === 'h3') {
          return (
            <h3 key={bIdx} className="pt-1 text-xs font-semibold text-slate-900">
              {renderInlineMarkdown(block.text)}
            </h3>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={bIdx} className="list-disc space-y-1 pl-5">
              {block.items.map((item, idx) => (
                <li key={idx}>{renderInlineMarkdown(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'table') {
          return (
            <div key={bIdx} className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-left text-[11px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    {block.header.map((h, hIdx) => (
                      <th key={hIdx} className="px-2.5 py-2 font-semibold">
                        {renderInlineMarkdown(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-2.5 py-1.5 font-mono-tabular">
                          {renderInlineMarkdown(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return <p key={bIdx}>{renderInlineMarkdown(block.text)}</p>;
      })}
    </div>
  );
}

export function MarkdownClassModal({
  open,
  settings,
  subjects,
  students,
  records,
  adjustments,
  markdownNotes,
  onUpdateMarkdownNotes,
  onClose,
}: MarkdownClassModalProps) {
  const [activeTab, setActiveTab] = useState<MarkdownTab>('report');
  const [showRawCode, setShowRawCode] = useState(false);
  const [copied, setCopied] = useState(false);

  const reportMarkdown = useMemo(
    () =>
      buildClassMarkdownReport(
        settings,
        subjects,
        students,
        records,
        adjustments,
        markdownNotes
      ),
    [settings, subjects, students, records, adjustments, markdownNotes]
  );

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        activeTab === 'report' ? reportMarkdown : markdownNotes
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownload = () => {
    const safeClass = settings.classPhase.replace(/[^a-zA-Z0-9]+/g, '_');
    const content = activeTab === 'report' ? reportMarkdown : markdownNotes;
    const prefix = activeTab === 'report' ? 'Laporan_Markdown' : 'Catatan_Markdown';
    downloadMarkdownFile(`${prefix}_${safeClass}.md`, content);
  };

  const insertSnippet = (snippet: string) => {
    const next = markdownNotes.trim() ? `${markdownNotes}\n${snippet}` : snippet;
    onUpdateMarkdownNotes(next);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="markdown-class-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="markdown-class-title"
                className="text-base font-semibold text-slate-900"
              >
                Markdown Kelas — {settings.classPhase}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Susun catatan jurnal kelas berformat Markdown serta salin atau unduh laporan kelas siap dokumentasi (.md).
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

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-3">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'report'
                  ? 'bg-sky-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Laporan Markdown Otomatis
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('journal')}
              className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'journal'
                  ? 'bg-sky-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Catatan Kelas (Editor Markdown)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'report' && (
              <button
                type="button"
                onClick={() => setShowRawCode((prev) => !prev)}
                className="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {showRawCode ? 'Lihat Pratinjau Rapi' : 'Lihat Teks Markdown'}
              </button>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span className="text-emerald-700">Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                  <span>Salin Markdown</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh .md</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'report' ? (
            showRawCode ? (
              <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono-tabular text-xs leading-relaxed text-slate-800">
                {reportMarkdown}
              </pre>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <SafeMarkdownPreview content={reportMarkdown} />
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Editor Catatan Markdown ({settings.classPhase})
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => insertSnippet('### Subjudul Baru\n')}
                      className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono-tabular text-[11px] text-slate-700 hover:bg-slate-100"
                    >
                      ### Judul
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet('- Poin tindak lanjut')}
                      className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono-tabular text-[11px] text-slate-700 hover:bg-slate-100"
                    >
                      - Daftar
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet('**Teks Penting**')}
                      className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono-tabular text-[11px] text-slate-700 hover:bg-slate-100"
                    >
                      **Tebal**
                    </button>
                  </div>
                </div>

                <textarea
                  rows={12}
                  value={markdownNotes}
                  onChange={(e) => onUpdateMarkdownNotes(e.target.value)}
                  placeholder="Tulis catatan jurnal kelas, rencana remedial, atau catatan rapat wali murid dalam format Markdown..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 font-mono-tabular text-xs leading-relaxed text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-slate-700">
                  Pratinjau Hasil Format
                </span>
                <div className="min-h-[260px] rounded-xl border border-slate-200 bg-white p-4">
                  {markdownNotes.trim() ? (
                    <SafeMarkdownPreview content={markdownNotes} />
                  ) : (
                    <p className="text-xs italic text-slate-400">
                      Belum ada catatan Markdown untuk kelas ini.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
