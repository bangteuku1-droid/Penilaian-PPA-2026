import type { Student } from '../types/assessment';

export interface ParsedStudentRow {
  nisn: string;
  name: string;
  generalFormativeNote: string;
  isDuplicate: boolean;
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map((cell) => cell.trim());
  }

  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function detectDelimiter(line: string): string | null {
  if (line.includes('\t')) return '\t';
  if (line.includes(';')) return ';';
  if (line.includes(',')) return ',';
  return null;
}

function isHeaderRow(cells: string[]): boolean {
  const joined = cells.join(' ').toLowerCase();
  return (
    /(^|\b)(nisn|nama\s*siswa|nama\s*lengkap|catatan)(\b|$)/i.test(joined) &&
    !/\d{6,}/.test(joined)
  );
}

export function parseBulkStudentsText(
  rawText: string,
  existingStudents: Student[] = []
): ParsedStudentRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const existingNames = new Set(
    existingStudents.map((s) => s.name.trim().toLowerCase())
  );
  const existingNisns = new Set(
    existingStudents
      .map((s) => s.nisn.trim())
      .filter((n) => n && n !== '-')
  );

  const parsed: ParsedStudentRow[] = [];

  for (const line of lines) {
    const delimiter = detectDelimiter(line);

    if (delimiter) {
      const rawCells = splitDelimitedLine(line, delimiter);
      if (isHeaderRow(rawCells)) continue;

      let cells = rawCells;
      // Support Excel copy-paste with leading "No" column: [No, NISN, Nama, Catatan]
      if (
        cells.length >= 3 &&
        /^\d{1,3}\.?$/.test(cells[0]) &&
        (/^\d{4,}$/.test(cells[1]) || cells[1] === '-' || cells[1] === '')
      ) {
        cells = cells.slice(1);
      }

      if (cells.length >= 2) {
        const c0 = cells[0];
        const c1 = cells[1];
        const firstIsDigits = /^\d{4,}$/.test(c0) || c0 === '-';
        const secondIsDigits = /^\d{4,}$/.test(c1);

        let nisn = '-';
        let name = '';
        let note = '';

        if (firstIsDigits) {
          nisn = c0 || '-';
          name = c1;
          note = cells[2] ?? '';
        } else if (secondIsDigits) {
          name = c0;
          nisn = c1;
          note = cells[2] ?? '';
        } else {
          name = c0;
          note = c1;
        }

        const cleanName = name.trim();
        if (cleanName) {
          const cleanNisn = nisn.trim() || '-';
          const isDuplicate =
            existingNames.has(cleanName.toLowerCase()) ||
            (cleanNisn !== '-' && existingNisns.has(cleanNisn));
          parsed.push({
            nisn: cleanNisn,
            name: cleanName,
            generalFormativeNote: note.trim(),
            isDuplicate,
          });
        }
        continue;
      }
    }

    if (/^(no|nisn|nama(\s+siswa|\s+lengkap)?)$/i.test(line)) continue;
    const isDuplicate = existingNames.has(line.toLowerCase());
    parsed.push({
      nisn: '-',
      name: line,
      generalFormativeNote: '',
      isDuplicate,
    });
  }

  return parsed;
}

export const SAMPLE_IMPORT_TEMPLATE_TEXT = [
  'NISN,Nama Lengkap Siswa,Catatan Formatif Awal',
  '0175300311,Aulia Zahra,Aktif berdiskusi dan teliti',
  '0175300312,Rayyan Pratama,Perlu penguatan membaca pemahaman',
  '0175300313,Siti Khadijah,',
].join('\n');

export function downloadStudentImportTemplate(classPhase: string): void {
  const rows = [
    ['NISN', 'Nama Lengkap Siswa', 'Catatan Formatif Awal'],
    ['0175300311', 'Aulia Zahra', 'Aktif berdiskusi dan teliti'],
    ['0175300312', 'Rayyan Pratama', 'Perlu penguatan membaca pemahaman'],
    ['0175300313', 'Siti Khadijah', ''],
  ];

  const csvContent = rows
    .map((row) =>
      row
        .map((cell) =>
          /[",\n\r;]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell
        )
        .join(',')
    )
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeClass = classPhase.replace(/[^a-zA-Z0-9]+/g, '_');
  link.href = url;
  link.setAttribute('download', `Templat_Impor_Siswa_${safeClass}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
