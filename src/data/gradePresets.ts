import type { GradeLevelKey, Subject } from '../types/assessment';

export interface GradeLevelPreset {
  key: GradeLevelKey;
  label: string;
  classPhase: string;
  fase: 'Fase A' | 'Fase B' | 'Fase C';
  summary: string;
  subjects: Subject[];
}

export interface ExtraSubjectTemplate {
  key: string;
  name: string;
  shortName: string;
  topicsByFase: Record<'Fase A' | 'Fase B' | 'Fase C', Array<{ code: string; title: string; summary: string }>>;
}

export const GRADE_LEVEL_PRESETS: Record<GradeLevelKey, GradeLevelPreset> = {
  kelas_1: {
    key: 'kelas_1',
    label: 'Kelas 1',
    classPhase: 'Kelas 1 / Fase A',
    fase: 'Fase A',
    summary: 'Fokus literasi awal, numerasi bilangan s.d. 20, nilai Pancasila dasar, seni dasar, dan gerak dasar.',
    subjects: [
      {
        id: 'subj-bindo',
        name: 'Bahasa Indonesia',
        shortName: 'B. Indo',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k1-bi-1',
            code: 'LM 1',
            title: 'Bunyi Huruf & Suku Kata',
            summary: 'mengenali huruf vokal, konsonan, serta merangkai suku kata menjadi kata bermakna',
          },
          {
            id: 'tp-k1-bi-2',
            code: 'LM 2',
            title: 'Membaca & Menulis Kata Sederhana',
            summary: 'membaca kata sederhana serta menulis nama diri dan benda di sekitar dengan rapi',
          },
          {
            id: 'tp-k1-bi-3',
            code: 'LM 3',
            title: 'Menyimak Cerita & Bercerita',
            summary: 'menyimak cerita bergambar dan menceritakan kembali isi cerita secara lisan dengan percaya diri',
          },
        ],
      },
      {
        id: 'subj-mtk',
        name: 'Matematika',
        shortName: 'MTK',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k1-mtk-1',
            code: 'LM 1',
            title: 'Bilangan Cacah s.d. 20',
            summary: 'membilang, membaca, menulis, dan membandingkan banyak benda sampai dengan 20',
          },
          {
            id: 'tp-k1-mtk-2',
            code: 'LM 2',
            title: 'Penjumlahan & Pengurangan',
            summary: 'melakukan operasi penjumlahan dan pengurangan bilangan cacah s.d. 20 dalam situasi sehari-hari',
          },
          {
            id: 'tp-k1-mtk-3',
            code: 'LM 3',
            title: 'Bangun Datar & Ukuran Panjang',
            summary: 'mengenali bentuk bangun datar sederhana serta membandingkan panjang benda secara langsung',
          },
        ],
      },
      {
        id: 'subj-pancasila',
        name: 'Pendidikan Pancasila',
        shortName: 'Pancasila',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k1-pp-1',
            code: 'LM 1',
            title: 'Simbol & Bunyi Pancasila',
            summary: 'mengenali simbol-simbol pada Garuda Pancasila dan melafalkan bunyi sila-sila Pancasila',
          },
          {
            id: 'tp-k1-pp-2',
            code: 'LM 2',
            title: 'Aturan di Rumah & Sekolah',
            summary: 'mengidentifikasi dan mematuhi aturan sederhana di lingkungan keluarga serta sekolah',
          },
          {
            id: 'tp-k1-pp-3',
            code: 'LM 3',
            title: 'Mengenal Diri & Teman',
            summary: 'mengenali identitas diri serta menunjukkan sikap rukun dan menghargai teman di kelas',
          },
        ],
      },
      {
        id: 'subj-seni',
        name: 'Seni Rupa',
        shortName: 'Seni Rupa',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k1-sr-1',
            code: 'LM 1',
            title: 'Garis, Bentuk & Warna Dasar',
            summary: 'mengeksplorasi berbagai jenis garis, bentuk geometris, dan warna dasar dalam gambar bebas',
          },
          {
            id: 'tp-k1-sr-2',
            code: 'LM 2',
            title: 'Kolase & Menggunting Rapi',
            summary: 'membuat karya tempel dan kolase sederhana dari kertas warna atau bahan sekitar',
          },
        ],
      },
      {
        id: 'subj-pjok',
        name: 'PJOK',
        shortName: 'PJOK',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k1-pj-1',
            code: 'LM 1',
            title: 'Gerak Dasar Lokomotor',
            summary: 'mempraktikkan gerak berjalan, berlari, dan melompat sederhana dengan koordinasi yang baik',
          },
          {
            id: 'tp-k1-pj-2',
            code: 'LM 2',
            title: 'Keseimbangan & Kebersihan Diri',
            summary: 'menjaga keseimbangan tubuh serta membiasakan perilaku hidup bersih dan sehat sehari-hari',
          },
        ],
      },
    ],
  },

  kelas_2: {
    key: 'kelas_2',
    label: 'Kelas 2',
    classPhase: 'Kelas 2 / Fase A',
    fase: 'Fase A',
    summary: 'Penguatan kalimat sederhana & tanda baca, bilangan s.d. 100 serta perkalian awal, dan perilaku hidup rukun.',
    subjects: [
      {
        id: 'subj-bindo',
        name: 'Bahasa Indonesia',
        shortName: 'B. Indo',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k2-bi-1',
            code: 'LM 1',
            title: 'Membaca Pemahaman Cerita Pendek',
            summary: 'memahami informasi tokoh, latar, dan pesan dari bacaan cerita anak bergambar',
          },
          {
            id: 'tp-k2-bi-2',
            code: 'LM 2',
            title: 'Kalimat Sederhana & Huruf Kapital',
            summary: 'menulis kalimat sederhana menggunakan huruf kapital dan tanda titik secara tepat',
          },
          {
            id: 'tp-k2-bi-3',
            code: 'LM 3',
            title: 'Kalimat Tanya & Pengalaman Pribadi',
            summary: 'menyampaikan pengalaman dan mengajukan pertanyaan sederhana secara lisan dengan santun',
          },
        ],
      },
      {
        id: 'subj-mtk',
        name: 'Matematika',
        shortName: 'MTK',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k2-mtk-1',
            code: 'LM 1',
            title: 'Bilangan s.d. 100 & Nilai Tempat',
            summary: 'menentukan nilai tempat puluhan dan satuan serta mengurutkan bilangan cacah sampai 100',
          },
          {
            id: 'tp-k2-mtk-2',
            code: 'LM 2',
            title: 'Penjumlahan, Pengurangan & Perkalian Awal',
            summary: 'menyelesaikan operasi hitung penjumlahan bersusun dan konsep perkalian sebagai penjumlahan berulang',
          },
          {
            id: 'tp-k2-mtk-3',
            code: 'LM 3',
            title: 'Waktu, Berat & Bangun Ruang Dasar',
            summary: 'membaca tanda waktu pada jam, mengukur berat benda, dan mengenali ciri bangun ruang sederhana',
          },
        ],
      },
      {
        id: 'subj-pancasila',
        name: 'Pendidikan Pancasila',
        shortName: 'Pancasila',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k2-pp-1',
            code: 'LM 1',
            title: 'Penerapan Nilai Pancasila',
            summary: 'memberikan contoh perilaku yang sesuai dengan sila-sila Pancasila di rumah dan sekolah',
          },
          {
            id: 'tp-k2-pp-2',
            code: 'LM 2',
            title: 'Aturan & Tanggung Jawab Bersama',
            summary: 'menaati tata tertib kelas serta menunjukkan sikap tanggung jawab saat belajar bersama',
          },
          {
            id: 'tp-k2-pp-3',
            code: 'LM 3',
            title: 'Kerja Sama dalam Keberagaman',
            summary: 'menunjukkan sikap kerja sama, toleransi, dan saling menolong antarteman',
          },
        ],
      },
      {
        id: 'subj-seni',
        name: 'Seni Rupa',
        shortName: 'Seni Rupa',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k2-sr-1',
            code: 'LM 1',
            title: 'Pola Ritme & Warna Sekunder',
            summary: 'mencampur warna primer menjadi warna sekunder dan menyusun pola ritme sederhana',
          },
          {
            id: 'tp-k2-sr-2',
            code: 'LM 2',
            title: 'Karya Lipat & Cetak Stempel',
            summary: 'membuat karya seni rupa dua dimensi dengan teknik melipat dan mencetak bahan alam',
          },
        ],
      },
      {
        id: 'subj-pjok',
        name: 'PJOK',
        shortName: 'PJOK',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k2-pj-1',
            code: 'LM 1',
            title: 'Variasi Gerak Nonlokomotor & Manipulatif',
            summary: 'mempraktikkan variasi gerak menekuk, mengayun, melempar, dan menangkap bola secara terkontrol',
          },
          {
            id: 'tp-k2-pj-2',
            code: 'LM 2',
            title: 'Permainan Tradisional & Kebugaran',
            summary: 'mengikuti permainan tradisional kelompok dengan sportif serta menjaga kebugaran jasmani',
          },
        ],
      },
    ],
  },

  kelas_3: {
    key: 'kelas_3',
    label: 'Kelas 3',
    classPhase: 'Kelas 3 / Fase B',
    fase: 'Fase B',
    summary: 'Pengenalan IPAS awal, ide pokok paragraf, bilangan s.d. 1.000 & pecahan dasar, serta hak dan kewajiban.',
    subjects: [
      {
        id: 'subj-bindo',
        name: 'Bahasa Indonesia',
        shortName: 'B. Indo',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k3-bi-1',
            code: 'LM 1',
            title: 'Ide Pokok & Makna Kosakata',
            summary: 'menemukan gagasan pokok pada paragraf pendek dan memahami arti kosakata baru',
          },
          {
            id: 'tp-k3-bi-2',
            code: 'LM 2',
            title: 'Menulis Kalimat Efektif & Ejaan',
            summary: 'menyusun paragraf deskripsi sederhana dengan penggunaan huruf kapital dan tanda baca yang benar',
          },
          {
            id: 'tp-k3-bi-3',
            code: 'LM 3',
            title: 'Wawancara & Diskusi Sederhana',
            summary: 'melakukan tanya jawab sederhana dan menyampaikan hasil pengamatan secara runtut',
          },
        ],
      },
      {
        id: 'subj-mtk',
        name: 'Matematika',
        shortName: 'MTK',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k3-mtk-1',
            code: 'LM 1',
            title: 'Bilangan Cacah s.d. 1.000',
            summary: 'membaca, menulis, dan menyelesaikan operasi hitung penjumlahan serta pengurangan s.d. 1.000',
          },
          {
            id: 'tp-k3-mtk-2',
            code: 'LM 2',
            title: 'Perkalian, Pembagian & Pecahan Dasar',
            summary: 'menyelesaikan perkalian dan pembagian bilangan cacah serta mengenali pecahan sederhana',
          },
          {
            id: 'tp-k3-mtk-3',
            code: 'LM 3',
            title: 'Pengukuran Panjang, Keliling & Sudut',
            summary: 'mengukur panjang benda dengan satuan baku dan menghitung keliling bangun datar sederhana',
          },
        ],
      },
      {
        id: 'subj-ipas',
        name: 'IPAS',
        shortName: 'IPAS',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k3-ip-1',
            code: 'LM 1',
            title: 'Makhluk Hidup & Siklus Hidup',
            summary: 'mengidentifikasi ciri makhluk hidup, pancaindra, serta tahapan siklus hidup hewan dan tumbuhan',
          },
          {
            id: 'tp-k3-ip-2',
            code: 'LM 2',
            title: 'Wujud Zat & Energi di Sekitar',
            summary: 'membedakan sifat benda padat, cair, dan gas serta mengenali sumber energi di lingkungan sekitar',
          },
          {
            id: 'tp-k3-ip-3',
            code: 'LM 3',
            title: 'Denah, Kenampakan Alam & Tradisi',
            summary: 'membaca denah lingkungan sekitar dan mengenali kenampakan alam serta tradisi daerah setempat',
          },
        ],
      },
      {
        id: 'subj-pancasila',
        name: 'Pendidikan Pancasila',
        shortName: 'Pancasila',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k3-pp-1',
            code: 'LM 1',
            title: 'Makna Sila & Gotong Royong',
            summary: 'menjelaskan makna sila-sila Pancasila serta mempraktikkan semangat gotong royong',
          },
          {
            id: 'tp-k3-pp-2',
            code: 'LM 2',
            title: 'Hak & Kewajiban di Rumah/Sekolah',
            summary: 'membedakan dan melaksanakan hak serta kewajiban secara seimbang di rumah dan sekolah',
          },
          {
            id: 'tp-k3-pp-3',
            code: 'LM 3',
            title: 'Identitas Budaya & Persatuan',
            summary: 'mengenal ragam suku, pakaian adat, dan bahasa daerah sebagai kekayaan bangsa Indonesia',
          },
        ],
      },
      {
        id: 'subj-seni',
        name: 'Seni Rupa',
        shortName: 'Seni Rupa',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k3-sr-1',
            code: 'LM 1',
            title: 'Tekstur, Garis & Gambar Imajinatif',
            summary: 'menciptakan gambar imajinatif dengan memadukan tekstur, garis, dan komposisi warna',
          },
          {
            id: 'tp-k3-sr-2',
            code: 'LM 2',
            title: 'Kriya Anyaman & Bahan Sekitar',
            summary: 'membuat karya kriya anyaman sederhana menggunakan kertas atau bahan alam sekitar',
          },
        ],
      },
    ],
  },

  kelas_4: {
    key: 'kelas_4',
    label: 'Kelas 4',
    classPhase: 'Kelas 4 / Fase B',
    fase: 'Fase B',
    summary: 'Teks informatif & prosedur, bilangan s.d. 10.000 & pecahan senilai, fotosintesis/gaya IPAS, serta norma.',
    subjects: [
      {
        id: 'subj-bindo',
        name: 'Bahasa Indonesia',
        shortName: 'B. Indo',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k4-bi-1',
            code: 'LM 1',
            title: 'Teks Informatif & Kalimat Transitif',
            summary: 'mengidentifikasi ide pokok teks informatif dan membedakan kalimat transitif serta intransitif',
          },
          {
            id: 'tp-k4-bi-2',
            code: 'LM 2',
            title: 'Menulis Laporan & Teks Prosedur',
            summary: 'menulis teks prosedur dan laporan perjalanan dengan pilihan kata yang runtut dan baku',
          },
          {
            id: 'tp-k4-bi-3',
            code: 'LM 3',
            title: 'Diskusi & Presentasi Pendapat',
            summary: 'menyampaikan pendapat disertai alasan logis dalam diskusi kelompok secara santun',
          },
        ],
      },
      {
        id: 'subj-mtk',
        name: 'Matematika',
        shortName: 'MTK',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k4-mtk-1',
            code: 'LM 1',
            title: 'Bilangan s.d. 10.000 & Faktor',
            summary: 'mengoperasikan bilangan cacah sampai 10.000 serta menentukan faktor dan kelipatan bilangan',
          },
          {
            id: 'tp-k4-mtk-2',
            code: 'LM 2',
            title: 'Pecahan Senilai, Desimal & Persen',
            summary: 'menentukan pecahan senilai dan mengubah pecahan biasa ke bentuk desimal maupun persen',
          },
          {
            id: 'tp-k4-mtk-3',
            code: 'LM 3',
            title: 'Luas Bangun Datar & Piktogram',
            summary: 'menghitung luas persegi dan persegi panjang serta menyajikan data dalam piktogram dan diagram batang',
          },
        ],
      },
      {
        id: 'subj-ipas',
        name: 'IPAS',
        shortName: 'IPAS',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k4-ip-1',
            code: 'LM 1',
            title: 'Tumbuhan & Fotosintesis',
            summary: 'menjelaskan fungsi bagian tubuh tumbuhan serta proses fotosintesis bagi kelangsungan hidup',
          },
          {
            id: 'tp-k4-ip-2',
            code: 'LM 2',
            title: 'Gaya, Energi & Perubahan Wujud',
            summary: 'menganalisis pengaruh gaya terhadap gerak benda, perubahan wujud zat, dan transformasi energi',
          },
          {
            id: 'tp-k4-ip-3',
            code: 'LM 3',
            title: 'Bentang Alam & Kearifan Lokal',
            summary: 'mendeskripsikan ragam bentang alam provinsi serta pelestarian kearifan lokal masyarakat',
          },
        ],
      },
      {
        id: 'subj-pancasila',
        name: 'Pendidikan Pancasila',
        shortName: 'Pancasila',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k4-pp-1',
            code: 'LM 1',
            title: 'Sejarah & Nilai Pancasila',
            summary: 'menceritakan proses perumusan Pancasila dan menerapkan keteladanan para tokoh perumus',
          },
          {
            id: 'tp-k4-pp-2',
            code: 'LM 2',
            title: 'Norma, Aturan & Musyawarah',
            summary: 'mengklasifikasikan norma yang berlaku di masyarakat serta membiasakan musyawarah mufakat',
          },
          {
            id: 'tp-k4-pp-3',
            code: 'LM 3',
            title: 'Bhinneka Tunggal Ika',
            summary: 'menunjukkan sikap menghargai keragaman budaya dan menjaga keutuhan NKRI di lingkungan sekitar',
          },
        ],
      },
      {
        id: 'subj-seni',
        name: 'Seni Rupa',
        shortName: 'Seni Rupa',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k4-sr-1',
            code: 'LM 1',
            title: 'Perspektif & Ragam Hias Nusantara',
            summary: 'menggambar sketsa ruang dengan perspektif dasar dan ragam hias khas Nusantara',
          },
          {
            id: 'tp-k4-sr-2',
            code: 'LM 2',
            title: 'Karya Tiga Dimensi Daur Ulang',
            summary: 'merancang karya konstruksi tiga dimensi memanfaatkan kemasan plastik atau bahan bekas',
          },
        ],
      },
    ],
  },

  kelas_5: {
    key: 'kelas_5',
    label: 'Kelas 5',
    classPhase: 'Kelas 5 / Fase C',
    fase: 'Fase C',
    summary: 'Unsur intrinsik cerita & teks eksposisi, KPK/FPB & operasi pecahan, organ tubuh & ekosistem, serta norma hukum.',
    subjects: [
      {
        id: 'subj-bindo',
        name: 'Bahasa Indonesia',
        shortName: 'B. Indo',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k5-bi-1',
            code: 'LM 1',
            title: 'Unsur Intrinsik Cerita & Majas',
            summary: 'menganalisis unsur intrinsik teks fiksi serta membedakan makna majas dalam bacaan',
          },
          {
            id: 'tp-k5-bi-2',
            code: 'LM 2',
            title: 'Menulis Teks Eksposisi & Surat',
            summary: 'menyusun teks eksposisi sederhana serta menulis surat resmi atau pribadi sesuai kaidah',
          },
          {
            id: 'tp-k5-bi-3',
            code: 'LM 3',
            title: 'Menyimak Kritis & Presentasi',
            summary: 'menyimpulkan isi informasi lisan dan mempresentasikan laporan dengan bahasa efektif',
          },
        ],
      },
      {
        id: 'subj-mtk',
        name: 'Matematika',
        shortName: 'MTK',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k5-mtk-1',
            code: 'LM 1',
            title: 'Bilangan s.d. 1.000.000 & KPK/FPB',
            summary: 'melakukan operasi hitung bilangan cacah besar serta menentukan KPK dan FPB dalam soal cerita',
          },
          {
            id: 'tp-k5-mtk-2',
            code: 'LM 2',
            title: 'Operasi Pecahan & Desimal',
            summary: 'melakukan penjumlahan, pengurangan, perkalian, dan pembagian pecahan berpenyebut berbeda',
          },
          {
            id: 'tp-k5-mtk-3',
            code: 'LM 3',
            title: 'Keliling, Luas Gabungan & Sudut',
            summary: 'menghitung luas gabungan bangun datar serta mengukur besar sudut menggunakan busur derajat',
          },
        ],
      },
      {
        id: 'subj-ipas',
        name: 'IPAS',
        shortName: 'IPAS',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k5-ip-1',
            code: 'LM 1',
            title: 'Cahaya, Bunyi & Ekosistem',
            summary: 'menjelaskan sifat cahaya dan bunyi serta menganalisis jaring-jaring makanan dalam ekosistem',
          },
          {
            id: 'tp-k5-ip-2',
            code: 'LM 2',
            title: 'Sistem Pernapasan & Pencernaan',
            summary: 'mendeskripsikan organ pernapasan dan pencernaan manusia beserta cara memelihara kesehatannya',
          },
          {
            id: 'tp-k5-ip-3',
            code: 'LM 3',
            title: 'Kondisi Geografis & Ekonomi',
            summary: 'menganalisis letak geografis Indonesia sebagai negara maritim/agraris dan kegiatan ekonomi masyarakat',
          },
        ],
      },
      {
        id: 'subj-pancasila',
        name: 'Pendidikan Pancasila',
        shortName: 'Pancasila',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k5-pp-1',
            code: 'LM 1',
            title: 'Pancasila dalam Kebiasaan Hidup',
            summary: 'membiasakan perilaku jujur, disiplin, dan gotong royong sesuai nilai-nilai Pancasila',
          },
          {
            id: 'tp-k5-pp-2',
            code: 'LM 2',
            title: 'Norma Hukum & Hak Anak',
            summary: 'mematuhi norma hukum sederhana serta memahami hak dan kewajiban anak dalam masyarakat',
          },
          {
            id: 'tp-k5-pp-3',
            code: 'LM 3',
            title: 'Keragaman & Semangat Kebangsaan',
            summary: 'menghargai keragaman sosial budaya daerah dan meneladani semangat persatuan bangsa',
          },
        ],
      },
      {
        id: 'subj-seni',
        name: 'Seni Rupa',
        shortName: 'Seni Rupa',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-k5-sr-1',
            code: 'LM 1',
            title: 'Prinsip Keseimbangan & Irama',
            summary: 'menerapkan prinsip keseimbangan simetris/asimetris dan irama dalam gambar dekoratif',
          },
          {
            id: 'tp-k5-sr-2',
            code: 'LM 2',
            title: 'Teknik Makrame & Anyaman Kreatif',
            summary: 'menghasilkan karya kriya makrame atau anyaman bermotif dengan simpul yang rapi',
          },
        ],
      },
    ],
  },

  kelas_6: {
    key: 'kelas_6',
    label: 'Kelas 6',
    classPhase: 'Kelas 6 / Fase C',
    fase: 'Fase C',
    summary: 'Teks narasi/eksplanasi, pecahan/rasio/bangun ruang, sistem gerak/tata surya IPAS, Pancasila, dan kriya bahan alam.',
    subjects: [
      {
        id: 'subj-bindo',
        name: 'Bahasa Indonesia',
        shortName: 'B. Indo',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-bindo-1',
            code: 'LM 1',
            title: 'Teks Narasi & Ide Pokok',
            summary: 'mengidentifikasi ide pokok, informasi tersurat, dan pesan dari teks narasi serta fiksi',
          },
          {
            id: 'tp-bindo-2',
            code: 'LM 2',
            title: 'Menulis Teks Eksplanasi',
            summary: 'menyusun teks eksplanasi dan laporan pengamatan menggunakan kosakata baku dan kalimat efektif',
          },
          {
            id: 'tp-bindo-3',
            code: 'LM 3',
            title: 'Menyimak & Presentasi Lisan',
            summary: 'menyampaikan gagasan serta tanggapan lisan secara santun dan runtut di depan kelas',
          },
        ],
      },
      {
        id: 'subj-mtk',
        name: 'Matematika',
        shortName: 'MTK',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-mtk-1',
            code: 'LM 1',
            title: 'Pecahan, Desimal & Persen',
            summary: 'mengoperasikan hitung pecahan, desimal, dan persen dalam soal cerita kontekstual',
          },
          {
            id: 'tp-mtk-2',
            code: 'LM 2',
            title: 'Rasio & Perbandingan',
            summary: 'menyelesaikan masalah perbandingan dan rasio senilai dalam kehidupan sehari-hari',
          },
          {
            id: 'tp-mtk-3',
            code: 'LM 3',
            title: 'Bangun Ruang & Volume',
            summary: 'mengidentifikasi jaring-jaring serta menghitung luas permukaan dan volume kubus maupun balok',
          },
        ],
      },
      {
        id: 'subj-ipas',
        name: 'IPAS',
        shortName: 'IPAS',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-ipas-1',
            code: 'LM 1',
            title: 'Sistem Gerak & Saraf Manusia',
            summary: 'menjelaskan fungsi rangka, otot, dan sistem saraf serta cara menjaga kesehatan organ tubuh',
          },
          {
            id: 'tp-ipas-2',
            code: 'LM 2',
            title: 'Energi & Tata Surya',
            summary: 'menganalisis pemanfaatan energi terbarukan serta peristiwa rotasi dan revolusi bumi',
          },
          {
            id: 'tp-ipas-3',
            code: 'LM 3',
            title: 'Ekosistem & Pelestarian Alam',
            summary: 'menjelaskan interaksi komponen ekosistem dan upaya pelestarian lingkungan sekitar',
          },
        ],
      },
      {
        id: 'subj-pancasila',
        name: 'Pendidikan Pancasila',
        shortName: 'Pancasila',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-pp-1',
            code: 'LM 1',
            title: 'Pengamalan Nilai Pancasila',
            summary: 'menerapkan nilai-nilai Pancasila sebagai satu kesatuan dalam kehidupan di sekolah dan masyarakat',
          },
          {
            id: 'tp-pp-2',
            code: 'LM 2',
            title: 'Norma, Hak & Kewajiban',
            summary: 'melaksanakan norma, hak, dan kewajiban sebagai anak serta warga masyarakat dengan penuh tanggung jawab',
          },
          {
            id: 'tp-pp-3',
            code: 'LM 3',
            title: 'Keberagaman & Musyawarah',
            summary: 'menghargai keberagaman budaya Nusantara serta mempraktikkan musyawarah untuk mufakat',
          },
        ],
      },
      {
        id: 'subj-seni',
        name: 'Seni Rupa',
        shortName: 'Seni Rupa',
        customKktp: null,
        topicGroups: [
          {
            id: 'tp-seni-1',
            code: 'LM 1',
            title: 'Unsur & Ritme Warna',
            summary: 'mengenali unsur rupa, ritme, dan pola simetris dalam karya gambar dekoratif',
          },
          {
            id: 'tp-seni-2',
            code: 'LM 2',
            title: 'Karya Kriya Bahan Alam',
            summary: 'merancang dan membuat karya kriya kreatif memanfaatkan bahan alam serta bahan daur ulang sekitar',
          },
        ],
      },
    ],
  },
};

export const EXTRA_SUBJECT_TEMPLATES: ExtraSubjectTemplate[] = [
  {
    key: 'pjok',
    name: 'PJOK',
    shortName: 'PJOK',
    topicsByFase: {
      'Fase A': [
        { code: 'LM 1', title: 'Gerak Dasar Lokomotor & Nonlokomotor', summary: 'mempraktikkan gerak berjalan, berlari, melompat, dan keseimbangan dasar dengan aman' },
        { code: 'LM 2', title: 'Permainan Sederhana & Kebersihan Diri', summary: 'mengikuti permainan gerak aktif serta membiasakan kebersihan tubuh dan pakaian' },
      ],
      'Fase B': [
        { code: 'LM 1', title: 'Kombinasi Pola Gerak Dasar', summary: 'mempraktikkan kombinasi gerak lokomotor, nonlokomotor, dan manipulatif dalam permainan bola' },
        { code: 'LM 2', title: 'Kebugaran & Aktivitas Ritmik', summary: 'melakukan latihan kebugaran jasmani ringan dan gerak berirama secara terkoordinasi' },
      ],
      'Fase C': [
        { code: 'LM 1', title: 'Permainan Bola Besar & Kecil', summary: 'mempraktikkan variasi gerak dasar spesifik dalam permainan bola besar dan kecil secara sportif' },
        { code: 'LM 2', title: 'Kebugaran Jasmani & Kesehatan', summary: 'mengukur kebugaran jasmani pribadi serta menerapkan pencegahan cedera dan kebersihan reproduksi' },
      ],
    },
  },
  {
    key: 'bing',
    name: 'Bahasa Inggris',
    shortName: 'B. Inggris',
    topicsByFase: {
      'Fase A': [
        { code: 'LM 1', title: 'Greetings & Classroom Vocabulary', summary: 'mengucapkan salam sapaan dan menyebutkan kosakata benda kelas dalam bahasa Inggris sederhana' },
        { code: 'LM 2', title: 'Numbers, Colors & Family', summary: 'mengenal angka 1–20, warna dasar, dan sebutan anggota keluarga secara lisan' },
      ],
      'Fase B': [
        { code: 'LM 1', title: 'Daily Activities & Time', summary: 'mengungkapkan kegiatan sehari-hari dan menyebutkan waktu dalam kalimat bahasa Inggris sederhana' },
        { code: 'LM 2', title: 'Reading Short Descriptive Texts', summary: 'memahami teks deskriptif pendek tentang hewan, makanan, atau hobi' },
      ],
      'Fase C': [
        { code: 'LM 1', title: 'Past Events & Future Plans', summary: 'menceritakan pengalaman lampau dan rencana kegiatan sederhana menggunakan struktur kalimat tepat' },
        { code: 'LM 2', title: 'Functional Texts & Conversations', summary: 'memahami informasi teks fungsional pendek dan berinteraksi lisan dalam konteks sekolah' },
      ],
    },
  },
  {
    key: 'pai',
    name: 'Pendidikan Agama',
    shortName: 'Agama',
    topicsByFase: {
      'Fase A': [
        { code: 'LM 1', title: 'Pengenalan Kitab Suci & Doa Harian', summary: 'melafalkan doa harian dan mengenal huruf/ayat dasar kitab suci dengan bimbingan' },
        { code: 'LM 2', title: 'Akhlak Mulia & Kasih Sayang', summary: 'menunjukkan sikap jujur, hormat kepada orang tua, dan kasih sayang kepada sesama' },
      ],
      'Fase B': [
        { code: 'LM 1', title: 'Pemahaman Ayat & Ibadah Rutin', summary: 'memahami pesan pokok bacaan kitab suci serta mempraktikkan tata cara ibadah wajib dengan tertib' },
        { code: 'LM 2', title: 'Akhlak Terpuji & Keteladanan', summary: 'menerapkan perilaku amanah, santun, dan toleran dalam pergaulan sehari-hari' },
      ],
      'Fase C': [
        { code: 'LM 1', title: 'Kajian Makna Ayat & Akidah', summary: 'menjelaskan makna kandungan ayat pilihan serta mengaitkannya dengan keimanan sehari-hari' },
        { code: 'LM 2', title: 'Ibadah, Toleransi & Kepedulian Sosial', summary: 'mempraktikkan ibadah secara konsisten serta menunjukkan kepedulian sosial dan toleransi umat beragama' },
      ],
    },
  },
  {
    key: 'mulok',
    name: 'Muatan Lokal / Bahasa Daerah',
    shortName: 'Mulok',
    topicsByFase: {
      'Fase A': [
        { code: 'LM 1', title: 'Kosakata & Ungkapan Sopan Daerah', summary: 'mengenal kosakata dasar dan ungkapan sapaan sopan dalam bahasa daerah setempat' },
        { code: 'LM 2', title: 'Lagu & Permainan Daerah', summary: 'menyanyikan lagu daerah sederhana dan mengenal permainan tradisional setempat' },
      ],
      'Fase B': [
        { code: 'LM 1', title: 'Membaca & Menulis Teks Daerah', summary: 'membaca cerita rakyat daerah dan menulis kalimat sederhana sesuai unggah-ungguh bahasa' },
        { code: 'LM 2', title: 'Adat & Kesenian Daerah', summary: 'mengidentifikasi kesenian, makanan khas, dan adat istiadat masyarakat setempat' },
      ],
      'Fase C': [
        { code: 'LM 1', title: 'Apresiasi Sastra & Bahasa Daerah', summary: 'menulis karangan pendek berbahasa daerah serta memahami nilai moral cerita rakyat lokal' },
        { code: 'LM 2', title: 'Pelestarian Budaya & Karya Lokal', summary: 'mempraktikkan karya budaya atau keterampilan lokal sebagai wujud pelestarian tradisi daerah' },
      ],
    },
  },
  {
    key: 'ipas_extra',
    name: 'IPAS',
    shortName: 'IPAS',
    topicsByFase: {
      'Fase A': [
        { code: 'LM 1', title: 'Mengenal Diri & Lingkungan Sekitar', summary: 'mengamati anggota tubuh, benda sekitar, dan cara merawat lingkungan rumah serta sekolah' },
        { code: 'LM 2', title: 'Cuaca & Tumbuhan di Sekitar', summary: 'mengenal perubahan cuaca sederhana serta kebutuhan dasar tumbuhan dan hewan peliharaan' },
      ],
      'Fase B': [
        { code: 'LM 1', title: 'Makhluk Hidup, Zat & Energi', summary: 'mengidentifikasi bagian makhluk hidup, perubahan wujud zat, serta sumber energi sekitar' },
        { code: 'LM 2', title: 'Bentang Alam & Kearifan Lokal', summary: 'mengenal kondisi alam daerah dan pelestarian tradisi masyarakat setempat' },
      ],
      'Fase C': [
        { code: 'LM 1', title: 'Sistem Tubuh & Ekosistem', summary: 'menjelaskan sistem organ manusia dan keterkaitan komponen dalam pelestarian ekosistem' },
        { code: 'LM 2', title: 'Energi, Tata Surya & Geografi', summary: 'menganalisis pemanfaatan energi, peristiwa tata surya, serta kondisi geografis Indonesia' },
      ],
    },
  },
];

export function inferGradeLevelFromClassPhase(classPhase: string): GradeLevelKey {
  const lower = classPhase.toLowerCase();
  if (lower.includes('1')) return 'kelas_1';
  if (lower.includes('2')) return 'kelas_2';
  if (lower.includes('3')) return 'kelas_3';
  if (lower.includes('4')) return 'kelas_4';
  if (lower.includes('5')) return 'kelas_5';
  return 'kelas_6';
}
