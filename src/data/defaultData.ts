import type {
  AppState,
  ClassWorkspaceData,
  GradeLevelKey,
  SchoolSettings,
  Student,
  StudentSubjectRecord,
  Subject,
  SubjectAdjustmentConfig,
} from '../types/assessment';
import {
  computeObservedMinMaxRaw,
  computeStudentSubjectMetrics,
  createDefaultAdjustmentConfig,
  makeRecordKey,
} from '../utils/calculations';
import { generatePpa2025Description } from '../utils/reportGenerator';
import { GRADE_LEVEL_PRESETS } from './gradePresets';

export const DEFAULT_SETTINGS: SchoolSettings = {
  schoolName: 'SD Negeri Pinto Rimba',
  npsn: '10102625',
  gradeLevel: 'kelas_6',
  classPhase: 'Kelas 6 / Fase C',
  academicYearSemester: '2026/2027 - Ganjil',
  teacherName: 'Cut Ratna Dewi, S.Pd.',
  teacherNip: '19870415 201503 2 004',
  principalName: 'Drs. Teuku Mansur, M.Pd.',
  principalNip: '19690812 199403 1 006',
  globalKktp: 70,
  weightLingkupMateri: 60,
  weightSas: 40,
};

export const DEFAULT_SUBJECTS: Subject[] = GRADE_LEVEL_PRESETS.kelas_6.subjects.map((s) => ({
  ...s,
  topicGroups: s.topicGroups.map((tg) => ({ ...tg })),
}));

export const DEFAULT_STUDENTS: Student[] = [
  {
    id: 'stu-01',
    nisn: '0145821901',
    name: 'Aisyah Putri Ramadhani',
    generalFormativeNote: 'Aktif berdiskusi kelompok, teliti mencatat poin penting, dan membantu teman saat kerja praktik.',
  },
  {
    id: 'stu-02',
    nisn: '0145821902',
    name: 'Muhammad Rizky Pratama',
    generalFormativeNote: 'Antusias dalam kegiatan praktikum IPAS dan seni, namun masih tergesa-gesa saat membaca soal hitungan.',
  },
  {
    id: 'stu-03',
    nisn: '0145821903',
    name: 'Siti Nurhaliza',
    generalFormativeNote: 'Tulisan rapi dan percaya diri saat presentasi; perlu latihan rutin soal perbandingan Matematika.',
  },
  {
    id: 'stu-04',
    nisn: '0145821904',
    name: 'Ahmad Fauzan Akbar',
    generalFormativeNote: 'Membutuhkan pendampingan langkah demi langkah saat memahami soal cerita dan konsep pecahan.',
  },
  {
    id: 'stu-05',
    nisn: '0145821905',
    name: 'Cut Nyak Melati',
    generalFormativeNote: 'Konsisten menyelesaikan tugas tepat waktu dan unggul dalam mengekspresikan ide secara tertulis maupun visual.',
  },
  {
    id: 'stu-06',
    nisn: '0145821906',
    name: 'Bagas Dwi Santoso',
    generalFormativeNote: 'Sangat kooperatif dalam kerja kelompok; perlu penguatan kosakata baku dan latihan fokus saat evaluasi mandiri.',
  },
  {
    id: 'stu-07',
    nisn: '0145821907',
    name: 'Nabila Zahra Khairunnisa',
    generalFormativeNote: 'Menunjukkan ketekunan belajar yang baik dan mulai berani mengajukan pertanyaan di kelas.',
  },
  {
    id: 'stu-08',
    nisn: '0145821908',
    name: 'Dimas Prayoga',
    generalFormativeNote: 'Cepat tanggap pada materi visual dan proyek kriya; perlu bimbingan khusus membaca pemahaman teks panjang.',
  },
  {
    id: 'stu-09',
    nisn: '0145821909',
    name: 'Rara Sekar Kinanti',
    generalFormativeNote: 'Capaian merata di seluruh muatan pelajaran dan mampu merefleksikan kesalahan latihan dengan mandiri.',
  },
  {
    id: 'stu-10',
    nisn: '0145821910',
    name: 'Hafiz Maulana',
    generalFormativeNote: 'Menunjukkan semangat hadir dan berusaha; memerlukan bimbingan intensif membaca soal cerita serta dasar berhitung.',
  },
];

const ROSTER_BY_GRADE: Record<Exclude<GradeLevelKey, 'kelas_6'>, Array<{ name: string; nisn: string; note: string }>> = {
  kelas_1: [
    { name: 'Alif Pratama Putra', nisn: '0195100101', note: 'Sudah mengenal huruf vokal dan konsonan dengan baik.' },
    { name: 'Bilqis Humaira', nisn: '0195100102', note: 'Antusias saat membaca cerita bergambar bersama kelas.' },
    { name: 'Daffa Ramadhan', nisn: '0195100103', note: 'Perlu pendampingan menulis rapi dan berhitung s.d. 20.' },
    { name: 'Fathiya Azzahra', nisn: '0195100104', note: 'Cepat tanggap dalam penjumlahan benda konkret.' },
    { name: 'Gilang Saputra', nisn: '0195100105', note: 'Perlu bimbingan khusus mengeja suku kata dan fokus saat SAS.' },
    { name: 'Kayla Anindya', nisn: '0195100106', note: 'Aktif bertanya dan suka kegiatan kolase seni rupa.' },
  ],
  kelas_2: [
    { name: 'Adelia Rahmawati', nisn: '0185200201', note: 'Mampu membaca lancar dengan intonasi yang tepat.' },
    { name: 'Bima Sakti Nugroho', nisn: '0185200202', note: 'Perlu latihan tambahan menentukan nilai tempat puluhan.' },
    { name: 'Cinta Lestari', nisn: '0185200203', note: 'Tertib mengikuti aturan kelas dan ramah terhadap teman.' },
    { name: 'Evan Maulana', nisn: '0185200204', note: 'Memerlukan bimbingan bertahap untuk soal perkalian awal.' },
    { name: 'Farah Salsabila', nisn: '0185200205', note: 'Kreatif saat mencampur warna sekunder pada tugas seni.' },
    { name: 'Zidan Alfarizi', nisn: '0185200206', note: 'Aktif dalam permainan tradisional kelompok PJOK.' },
  ],
  kelas_3: [
    { name: 'Amira Syafira', nisn: '0175300301', note: 'Mampu menemukan ide pokok paragraf pendek dengan tepat.' },
    { name: 'Bayu Kusuma', nisn: '0175300302', note: 'Perlu penguatan pada pembagian dan pengenalan pecahan.' },
    { name: 'Citra Dewi Kartika', nisn: '0175300303', note: 'Teliti mengamati siklus hidup tumbuhan pada proyek IPAS.' },
    { name: 'Fajar Hidayat', nisn: '0175300304', note: 'Capaian harian cukup baik namun perlu pendampingan saat SAS.' },
    { name: 'Intan Permata Sari', nisn: '0175300305', note: 'Menghargai budaya teman dan aktif dalam diskusi kelas.' },
    { name: 'Rafi Akbar Wijaya', nisn: '0175300306', note: 'Cukup terampil membuat anyaman kertas sederhana.' },
  ],
  kelas_4: [
    { name: 'Akmal Firdaus', nisn: '0165400401', note: 'Menulis laporan percobaan fotosintesis dengan kalimat baku.' },
    { name: 'Bella Puspita', nisn: '0165400402', note: 'Perlu latihan rutin menyederhanakan pecahan senilai.' },
    { name: 'Danish Kurniawan', nisn: '0165400403', note: 'Cepat memahami konsep gaya dan perubahan wujud benda.' },
    { name: 'Elsa Novita Sari', nisn: '0165400404', note: 'Perlu bimbingan intensif soal luas bangun datar dan SAS.' },
    { name: 'Hendra Gunawan', nisn: '0165400405', note: 'Menjadi teladan dalam musyawarah kelompok.' },
    { name: 'Salsa Maharani', nisn: '0165400406', note: 'Tekun menyusun konstruksi 3D dari bahan daur ulang.' },
  ],
  kelas_5: [
    { name: 'Arjun Mahendra', nisn: '0155500501', note: 'Mampu menganalisis unsur intrinsik teks fiksi dengan baik.' },
    { name: 'Dina Ayu Lestari', nisn: '0155500502', note: 'Masih perlu penguatan operasi hitung pecahan berbeda penyebut.' },
    { name: 'Farel Pratama', nisn: '0155500503', note: 'Memahami proses pernapasan dan pencernaan manusia dengan baik.' },
    { name: 'Keisha Azzahra', nisn: '0155500504', note: 'Memerlukan pendampingan terarah untuk KPK/FPB dan evaluasi akhir.' },
    { name: 'Naufal Hakim', nisn: '0155500505', note: 'Disiplin menaati tata tertib dan aturan sekolah.' },
    { name: 'Tiara Puspitasari', nisn: '0155500506', note: 'Hasil karya makrame sangat rapi dan penuh ketekunan.' },
  ],
};

// Preset score matrix for Kelas 6 sample students
const PRESET_SCORES: Record<
  string,
  Record<string, { tps: number[]; sas: number; flags?: boolean[]; note?: string }>
> = {
  'stu-01': {
    'subj-bindo': { tps: [90, 88, 92], sas: 89, note: 'Mampu meringkas bacaan dengan kalimat efektif.' },
    'subj-mtk': { tps: [84, 78, 82], sas: 80, note: 'Langkah penyelesaian soal cerita runtut dan rapi.' },
    'subj-ipas': { tps: [88, 86, 90], sas: 87, note: 'Aktif menjelaskan model sistem gerak saat presentasi.' },
    'subj-pancasila': { tps: [92, 90, 91], sas: 88, note: 'Memberi teladan sikap musyawarah di kelas.' },
    'subj-seni': { tps: [89, 93], sas: 90, note: 'Karya kriya berbahan daun kering sangat rapi dan harmonis.' },
  },
  'stu-02': {
    'subj-bindo': { tps: [76, 68, 79], sas: 72, flags: [false, true, false], note: 'Lancar bercerita lisan; perlu ketelitian ejaan baku.' },
    'subj-mtk': { tps: [62, 54, 58], sas: 56, flags: [true, true, true], note: 'Sering keliru menyamakan penyebut pecahan dan membaca rasio.' },
    'subj-ipas': { tps: [78, 74, 80], sas: 75, note: 'Menunjukkan rasa ingin tahu tinggi saat percobaan.' },
    'subj-pancasila': { tps: [79, 76, 82], sas: 77, note: 'Paham hak dan kewajiban siswa di sekolah.' },
    'subj-seni': { tps: [84, 86], sas: 82, note: 'Kreatif memadukan komposisi warna kontras.' },
  },
  'stu-03': {
    'subj-bindo': { tps: [82, 84, 80], sas: 81, note: 'Tulisan laporan hasil pengamatan terstruktur dengan baik.' },
    'subj-mtk': { tps: [71, 64, 70], sas: 65, flags: [false, true, false], note: 'Perlu latihan tambahan pada soal rasio senilai.' },
    'subj-ipas': { tps: [75, 72, 78], sas: 74, note: 'Mampu menyebutkan hubungan rantai makanan dengan tepat.' },
    'subj-pancasila': { tps: [84, 82, 85], sas: 83, note: 'Santun dalam menyampaikan pendapat saat diskusi.' },
    'subj-seni': { tps: [80, 82], sas: 79, note: 'Detail motif dekoratif sangat teliti.' },
  },
  'stu-04': {
    'subj-bindo': { tps: [66, 61, 70], sas: 63, flags: [true, true, false], note: 'Memahami inti bacaan jika dibimbing dengan pertanyaan pemantik.' },
    'subj-mtk': { tps: [52, 48, 55], sas: 35, flags: [true, true, true], note: 'Kesulitan mengaitkan soal cerita ke operasi hitung; skor SAS sangat rendah (35) sehingga perlu remedial terarah.' },
    'subj-ipas': { tps: [64, 59, 68], sas: 60, flags: [true, true, false], note: 'Perlu contoh visual konkret pada materi tata surya.' },
    'subj-pancasila': { tps: [73, 71, 75], sas: 70, note: 'Mampu memberi contoh sikap tolong-menolong di rumah.' },
    'subj-seni': { tps: [76, 78], sas: 74, note: 'Lebih percaya diri saat mengerjakan proyek keterampilan tangan.' },
  },
  'stu-05': {
    'subj-bindo': { tps: [92, 91, 94], sas: 92, note: 'Sangat terampil menulis teks eksplanasi dengan kosakata kaya.' },
    'subj-mtk': { tps: [82, 80, 85], sas: 79, note: 'Konsisten memeriksa ulang hasil perhitungan sebelum dikumpulkan.' },
    'subj-ipas': { tps: [89, 85, 91], sas: 88, note: 'Laporan pengamatan ekosistem sangat lengkap.' },
    'subj-pancasila': { tps: [90, 89, 92], sas: 90, note: 'Menunjukkan kepedulian tinggi terhadap teman.' },
    'subj-seni': { tps: [94, 95], sas: 93, note: 'Karya dekoratif dan kriya menjadi rujukan pameran kelas.' },
  },
  'stu-06': {
    'subj-bindo': { tps: [72, 65, 74], sas: 69, flags: [false, true, false], note: 'Ide cerita bagus, tetapi penggunaan tanda baca masih perlu diingatkan.' },
    'subj-mtk': { tps: [60, 56, 63], sas: 58, flags: [true, true, true], note: 'Perlu pendampingan pada konversi pecahan ke persen dan volume balok.' },
    'subj-ipas': { tps: [74, 73, 75], sas: 34, flags: [false, false, false], note: 'Capaian harian cukup baik, namun saat SAS (34) kurang fokus membaca soal pilihan ganda.' },
    'subj-pancasila': { tps: [77, 74, 79], sas: 75, note: 'Mau mendengarkan pendapat teman saat musyawarah kelompok.' },
    'subj-seni': { tps: [79, 81], sas: 78, note: 'Tekun menyelesaikan anyaman bahan daur ulang.' },
  },
  'stu-07': {
    'subj-bindo': { tps: [79, 75, 77], sas: 76, note: 'Pemahaman isi bacaan sudah baik dan konsisten.' },
    'subj-mtk': { tps: [68, 65, 72], sas: 66, flags: [true, true, false], note: 'Sudah mulai memahami bangun ruang, perlu penguatan pecahan.' },
    'subj-ipas': { tps: [76, 73, 79], sas: 75, note: 'Catatan rangkuman IPA tersusun rapi.' },
    'subj-pancasila': { tps: [81, 80, 83], sas: 79, note: 'Menjalankan piket dan aturan kelas dengan disiplin.' },
    'subj-seni': { tps: [83, 80], sas: 81, note: 'Mampu mengatur ritme warna dengan baik.' },
  },
  'stu-08': {
    'subj-bindo': { tps: [63, 58, 69], sas: 61, flags: [true, true, false], note: 'Lebih mudah memahami teks pendek disertai gambar ilustrasi.' },
    'subj-mtk': { tps: [58, 52, 66], sas: 55, flags: [true, true, false], note: 'Cukup terbantu saat memakai alat peraga kubus satuan.' },
    'subj-ipas': { tps: [68, 62, 72], sas: 64, flags: [false, true, false], note: 'Mengenal bagian rangka tubuh, perlu pendampingan konsep revolusi bumi.' },
    'subj-pancasila': { tps: [74, 72, 76], sas: 72, note: 'Menghormati perbedaan suku dan budaya teman sekelas.' },
    'subj-seni': { tps: [88, 90], sas: 86, note: 'Bakat menonjol dalam menggambar perspektif dan kerajinan tangan.' },
  },
  'stu-09': {
    'subj-bindo': { tps: [86, 85, 89], sas: 87, note: 'Mampu menyimpulkan bacaan dengan cepat dan tepat.' },
    'subj-mtk': { tps: [76, 74, 79], sas: 75, note: 'Teliti mengerjakan latihan bertahap.' },
    'subj-ipas': { tps: [84, 81, 86], sas: 83, note: 'Berhasil mengaitkan isu sampah dengan kelestarian ekosistem.' },
    'subj-pancasila': { tps: [87, 86, 88], sas: 86, note: 'Aktif mengajak teman menjaga kebersihan lingkungan kelas.' },
    'subj-seni': { tps: [85, 87], sas: 84, note: 'Memadukan tekstur bahan alam secara kreatif.' },
  },
  'stu-10': {
    'subj-bindo': { tps: [56, 51, 60], sas: 54, flags: [true, true, true], note: 'Perlu bimbingan membaca intensif dan pengayaan kosakata sehari-hari.' },
    'subj-mtk': { tps: [46, 42, 49], sas: 20, flags: [true, true, true], note: 'Memerlukan pendampingan khusus perkalian dasar, pecahan sederhana, dan remedial SAS (20).' },
    'subj-ipas': { tps: [55, 50, 58], sas: 52, flags: [true, true, true], note: 'Perlu pendampingan tanya-jawab lisan menggunakan gambar peraga.' },
    'subj-pancasila': { tps: [66, 64, 68], sas: 65, flags: [true, true, false], note: 'Menunjukkan sikap sopan, masih perlu diingatkan tentang tanggung jawab tugas.' },
    'subj-seni': { tps: [72, 74], sas: 71, note: 'Menikmati kegiatan mewarnai dan merangkai karya sederhana.' },
  },
};

export function createEmptyRecord(
  studentId: string,
  subject: Subject
): StudentSubjectRecord {
  const topicScores: StudentSubjectRecord['topicScores'] = {};
  for (const tg of subject.topicGroups) {
    topicScores[tg.id] = { score: null, needsReinforcement: false };
  }
  return {
    studentId,
    subjectId: subject.id,
    topicScores,
    sasScore: null,
    formativeNote: '',
    reportDescription: '',
    isCustomDescription: false,
  };
}

function hydrateDescriptions(
  students: Student[],
  subjects: Subject[],
  records: Record<string, StudentSubjectRecord>,
  adjustments: Record<string, SubjectAdjustmentConfig>,
  settings: SchoolSettings
) {
  for (const subject of subjects) {
    const { min: observedMinRaw } = computeObservedMinMaxRaw(
      students,
      subject,
      records,
      settings
    );
    const adj = adjustments[subject.id] ?? createDefaultAdjustmentConfig();
    for (const student of students) {
      const key = makeRecordKey(student.id, subject.id);
      const rec = records[key];
      if (!rec) continue;
      const metrics = computeStudentSubjectMetrics(
        student.id,
        subject,
        rec,
        adj,
        settings,
        observedMinRaw
      );
      rec.reportDescription = generatePpa2025Description(
        student.name,
        subject,
        rec,
        settings,
        metrics.finalScore
      );
    }
  }
}

export function createDefaultClassWorkspace(
  gradeLevel: GradeLevelKey,
  settings: SchoolSettings = DEFAULT_SETTINGS
): ClassWorkspaceData {
  const preset = GRADE_LEVEL_PRESETS[gradeLevel];
  const subjects: Subject[] = preset.subjects.map((s) => ({
    ...s,
    topicGroups: s.topicGroups.map((tg) => ({ ...tg })),
  }));

  const adjustments: Record<string, SubjectAdjustmentConfig> = {};
  for (const subj of subjects) {
    adjustments[subj.id] =
      subj.id === 'subj-mtk'
        ? {
            enabled: true,
            appliedToFinal: false,
            mode: 'scale_floor',
            scaleFactor: 1.15,
            minFloor: 65,
            maxCap: 100,
            sasFloorEnabled: false,
            sasMinFloor: 68,
            sasKatrolMode: 'off',
            sasTargetMax: 96,
            sasScaleFactor: 1.5,
            sasTpBlendWeight: 65,
          }
        : createDefaultAdjustmentConfig();
  }

  let students: Student[];
  const records: Record<string, StudentSubjectRecord> = {};

  if (gradeLevel === 'kelas_6') {
    students = DEFAULT_STUDENTS.map((st) => ({ ...st }));
    for (const student of students) {
      for (const subject of subjects) {
        const presetScore = PRESET_SCORES[student.id]?.[subject.id];
        const rec = createEmptyRecord(student.id, subject);
        if (presetScore) {
          subject.topicGroups.forEach((tg, index) => {
            rec.topicScores[tg.id] = {
              score: presetScore.tps[index] ?? null,
              needsReinforcement: presetScore.flags?.[index] ?? false,
            };
          });
          rec.sasScore = presetScore.sas;
          rec.formativeNote = presetScore.note ?? '';
        }
        records[makeRecordKey(student.id, subject.id)] = rec;
      }
    }
  } else {
    const roster = ROSTER_BY_GRADE[gradeLevel];
    students = roster.map((r, idx) => ({
      id: `stu-${gradeLevel}-${idx + 1}`,
      name: r.name,
      nisn: r.nisn,
      generalFormativeNote: r.note,
    }));

    const patterns = [
      { base: 86, sas: 88, flag: false },
      { base: 72, sas: 68, flag: false },
      { base: 81, sas: 80, flag: false },
      { base: 74, sas: 35, flag: false },
      { base: 61, sas: 28, flag: true },
      { base: 79, sas: 77, flag: false },
    ];

    students.forEach((student, sIdx) => {
      const pat = patterns[sIdx % patterns.length];
      subjects.forEach((subj, subjIdx) => {
        const rec = createEmptyRecord(student.id, subj);
        const offset = ((subjIdx * 3 + sIdx * 2) % 7) - 3;
        subj.topicGroups.forEach((tg, tgIdx) => {
          const score = Math.max(
            42,
            Math.min(96, pat.base + offset + (tgIdx === 1 ? -4 : 2))
          );
          rec.topicScores[tg.id] = {
            score,
            needsReinforcement: pat.flag || score < settings.globalKktp,
          };
        });
        rec.sasScore = Math.max(20, Math.min(96, pat.sas + (subjIdx === 1 ? -3 : 2)));
        if (rec.sasScore < 50) {
          rec.formativeNote = `Skor SAS (${rec.sasScore}) memerlukan remedial dan bimbingan bertahap.`;
        }
        records[makeRecordKey(student.id, subj.id)] = rec;
      });
    });
  }

  hydrateDescriptions(students, subjects, records, adjustments, {
    ...settings,
    gradeLevel,
    classPhase: preset.classPhase,
  });

  return {
    gradeLevel,
    classPhase: preset.classPhase,
    subjects,
    students,
    records,
    adjustments,
    markdownNotes: [
      `### Agenda Pendampingan ${preset.label}`,
      `- Fokus evaluasi TP/LM: ${preset.summary}`,
      '- Jadwalkan klinik belajar singkat untuk siswa dengan skor SAS < 50 atau TP di bawah KKTP.',
    ].join('\n'),
  };
}

export function createDefaultAppState(): AppState {
  const settings = { ...DEFAULT_SETTINGS };
  const allKeys: GradeLevelKey[] = [
    'kelas_1',
    'kelas_2',
    'kelas_3',
    'kelas_4',
    'kelas_5',
    'kelas_6',
  ];

  const classes = {} as Record<GradeLevelKey, ClassWorkspaceData>;
  for (const key of allKeys) {
    classes[key] = createDefaultClassWorkspace(key, settings);
  }

  const active = classes[settings.gradeLevel];
  return {
    version: 2,
    settings,
    subjects: active.subjects,
    students: active.students,
    records: active.records,
    adjustments: active.adjustments,
    classes,
    updatedAt: new Date().toISOString(),
  };
}

export function buildStateForGradePreset(
  prevState: AppState,
  gradeLevel: GradeLevelKey,
  withSampleScores: boolean
): AppState {
  const preset = GRADE_LEVEL_PRESETS[gradeLevel];
  const nextSettings: SchoolSettings = {
    ...prevState.settings,
    gradeLevel,
    classPhase: preset.classPhase,
  };

  const nextSubjects: Subject[] = preset.subjects.map((s) => ({
    ...s,
    topicGroups: s.topicGroups.map((tg) => ({ ...tg })),
  }));

  const nextAdjustments: Record<string, SubjectAdjustmentConfig> = {};
  for (const subj of nextSubjects) {
    nextAdjustments[subj.id] =
      prevState.adjustments[subj.id] ?? createDefaultAdjustmentConfig();
  }

  const nextRecords: Record<string, StudentSubjectRecord> = {};
  const samplePattern = [
    { base: 88, sas: 89, flagLow: false },
    { base: 74, sas: 71, flagLow: false },
    { base: 79, sas: 78, flagLow: false },
    { base: 56, sas: 35, flagLow: true },
    { base: 91, sas: 92, flagLow: false },
    { base: 73, sas: 34, flagLow: false },
    { base: 75, sas: 74, flagLow: false },
    { base: 64, sas: 61, flagLow: true },
    { base: 84, sas: 85, flagLow: false },
    { base: 48, sas: 20, flagLow: true },
  ];

  prevState.students.forEach((student, sIdx) => {
    nextSubjects.forEach((subj, subjIdx) => {
      const rec = createEmptyRecord(student.id, subj);
      if (withSampleScores) {
        const pat = samplePattern[sIdx % samplePattern.length];
        const subjOffset = ((subjIdx * 5 + sIdx * 2) % 9) - 3;
        subj.topicGroups.forEach((tg, tgIdx) => {
          const score = Math.max(
            38,
            Math.min(98, pat.base + subjOffset + (tgIdx === 1 ? -4 : tgIdx === 2 ? 2 : 0))
          );
          rec.topicScores[tg.id] = {
            score,
            needsReinforcement: pat.flagLow || score < nextSettings.globalKktp,
          };
        });
        rec.sasScore = Math.max(20, Math.min(98, pat.sas + (subjIdx === 1 ? -2 : 1)));
        if (rec.sasScore < 50) {
          rec.formativeNote = `Perlu pendampingan bertahap dan remedial SAS (${rec.sasScore}).`;
        }
      }
      nextRecords[makeRecordKey(student.id, subj.id)] = rec;
    });
  });

  hydrateDescriptions(
    prevState.students,
    nextSubjects,
    nextRecords,
    nextAdjustments,
    nextSettings
  );

  const existingClass = prevState.classes?.[gradeLevel];
  const updatedClass: ClassWorkspaceData = {
    gradeLevel,
    classPhase: preset.classPhase,
    subjects: nextSubjects,
    students: prevState.students,
    records: nextRecords,
    adjustments: nextAdjustments,
    markdownNotes: existingClass?.markdownNotes ?? '',
  };

  return {
    ...prevState,
    settings: nextSettings,
    subjects: nextSubjects,
    records: nextRecords,
    adjustments: nextAdjustments,
    classes: {
      ...prevState.classes,
      [gradeLevel]: updatedClass,
    },
    updatedAt: new Date().toISOString(),
  };
}
