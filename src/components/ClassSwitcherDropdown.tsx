import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, GraduationCap, UserPlus } from 'lucide-react';
import { GRADE_LEVEL_PRESETS } from '../data/gradePresets';
import type { ClassWorkspaceData, GradeLevelKey } from '../types/assessment';

interface ClassSwitcherDropdownProps {
  activeGrade: GradeLevelKey;
  classes: Record<GradeLevelKey, ClassWorkspaceData>;
  onSelectClass: (gradeLevel: GradeLevelKey) => void;
  onOpenAddStudentForClass: (gradeLevel: GradeLevelKey) => void;
}

const ORDERED_GRADES: GradeLevelKey[] = [
  'kelas_1',
  'kelas_2',
  'kelas_3',
  'kelas_4',
  'kelas_5',
  'kelas_6',
];

export function ClassSwitcherDropdown({
  activeGrade,
  classes,
  onSelectClass,
  onOpenAddStudentForClass,
}: ClassSwitcherDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentClass = classes[activeGrade];
  const currentPreset = GRADE_LEVEL_PRESETS[activeGrade];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 hover:border-sky-300 hover:bg-sky-50/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
      >
        <GraduationCap className="h-3.5 w-3.5 text-sky-700 shrink-0" aria-hidden="true" />
        <span>{currentClass?.classPhase || currentPreset.classPhase}</span>
        <span className="font-mono-tabular font-normal text-slate-500">
          · {currentClass?.students.length ?? 0} Siswa
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Pilih Jenjang Kelas SD"
          className="absolute left-0 top-full z-40 mt-1.5 w-80 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-500 border-b border-slate-100 mb-1">
            Pilih Kelas SD (Data Siswa & TP Terpisah per Kelas)
          </div>

          <div className="space-y-0.5">
            {ORDERED_GRADES.map((gradeKey) => {
              const preset = GRADE_LEVEL_PRESETS[gradeKey];
              const cls = classes[gradeKey];
              const isSelected = gradeKey === activeGrade;
              const studentCount = cls?.students.length ?? 0;
              const subjectCount = cls?.subjects.length ?? preset.subjects.length;

              return (
                <div
                  key={gradeKey}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                    isSelected ? 'bg-sky-50/90' : 'hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelectClass(gradeKey);
                      setOpen(false);
                    }}
                    className="flex flex-1 cursor-pointer items-center gap-2 text-left"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center text-sky-700">
                      {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </span>
                    <div>
                      <div
                        className={`text-xs font-semibold ${
                          isSelected ? 'text-sky-900' : 'text-slate-800'
                        }`}
                      >
                        {cls?.classPhase || preset.classPhase}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono-tabular">
                        {studentCount} siswa · {subjectCount} mapel
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    title={`Tambah data siswa di ${preset.label}`}
                    onClick={() => {
                      onOpenAddStudentForClass(gradeKey);
                      setOpen(false);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-sky-300 hover:text-sky-700 transition-colors"
                  >
                    <UserPlus className="h-3 w-3" aria-hidden="true" />
                    <span>+ Siswa</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
