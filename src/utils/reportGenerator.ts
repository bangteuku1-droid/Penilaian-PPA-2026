import type {
  SchoolSettings,
  StudentSubjectRecord,
  Subject,
  TopicGroup,
} from '../types/assessment';
import { getEffectiveKktp, getSasSeverity } from './calculations';

interface ScoredTopic {
  topic: TopicGroup;
  score: number;
  needsReinforcement: boolean;
}

function formatCompetencyPhrase(topic: TopicGroup): string {
  const base = (topic.summary || topic.title).trim();
  if (!base) return 'materi pembelajaran';
  const preserveUpper = /^(Pancasila|NKRI|UUD|Bhinneka|IPAS|IPA|IPS|Indonesia)/i.test(base);
  const cleaned = base.replace(/\.$/, '');
  if (preserveUpper) return cleaned;
  return cleaned.charAt(0).toLowerCase() + cleaned.slice(1);
}

/**
 * Menghasilkan deskripsi capaian rapor sesuai prinsip PPA 2025 Kemendikdasmen:
 * - Berbasis ketercapaian Tujuan Pembelajaran / Lingkup Materi & evaluasi SAS
 * - Mendeteksi secara spesifik apabila nilai harian/TP sudah baik tetapi SAS sangat rendah (misal 20–35)
 * - Menyoroti capaian tertinggi dan area yang masih perlu bimbingan/penguatan
 * - Bahasa santun, objektif, membangun, serta tetap memotivasi bila seluruh nilai rendah
 */
export function generatePpa2025Description(
  studentName: string,
  subject: Subject,
  record: StudentSubjectRecord | undefined,
  settings: SchoolSettings,
  finalScore: number | null
): string {
  const kktp = getEffectiveKktp(subject, settings);

  if (!record || subject.topicGroups.length === 0) {
    return `${studentName} mengikuti pembelajaran ${subject.name} dengan baik dan terus didorong untuk aktif berlatih pada setiap tujuan pembelajaran.`;
  }

  const scoredTopics: ScoredTopic[] = [];
  for (const tg of subject.topicGroups) {
    const entry = record.topicScores[tg.id];
    if (entry && entry.score !== null && Number.isFinite(entry.score)) {
      scoredTopics.push({
        topic: tg,
        score: entry.score,
        needsReinforcement: entry.needsReinforcement,
      });
    }
  }

  const sasScore = record.sasScore;
  const sasSeverity = getSasSeverity(sasScore, kktp);

  if (scoredTopics.length === 0) {
    if (sasScore !== null) {
      if (sasScore >= kktp) {
        return `Menunjukkan pemahaman baik dalam evaluasi akhir semester ${subject.name}; tetap pertahankan ketekunan belajar dan penguatan konsep secara berkelanjutan.`;
      }
      if (sasSeverity === 'critical_low') {
        return `Menunjukkan usaha dalam mengikuti pembelajaran ${subject.name}; masih memerlukan pendampingan intensif, remedial bertahap, serta latihan terbimbing untuk menguatkan pemahaman materi inti.`;
      }
      return `Menunjukkan usaha dalam mengikuti pembelajaran ${subject.name}; masih memerlukan pendampingan bertahap dan latihan terarah untuk menguatkan pemahaman materi inti.`;
    }
    return `Data asesmen ${subject.name} belum lengkap; siswa diharapkan terus mengikuti pembelajaran dan bimbingan secara bertahap.`;
  }

  const sortedDesc = [...scoredTopics].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return Number(a.needsReinforcement) - Number(b.needsReinforcement);
  });

  const strongest = sortedDesc[0];

  const sortedWeak = [...scoredTopics].sort((a, b) => {
    const aWeakPriority = a.needsReinforcement || a.score < kktp ? 0 : 1;
    const bWeakPriority = b.needsReinforcement || b.score < kktp ? 0 : 1;
    if (aWeakPriority !== bWeakPriority) return aWeakPriority - bWeakPriority;
    return a.score - b.score;
  });
  const weakest = sortedWeak[0];

  const strongPhrase = formatCompetencyPhrase(strongest.topic);
  const weakPhrase = formatCompetencyPhrase(weakest.topic);

  const allTopicsTuntas = scoredTopics.every(
    (t) => t.score >= kktp && !t.needsReinforcement
  );
  const allBelowKktp = scoredTopics.every((t) => t.score < kktp);
  const allVeryLow =
    scoredTopics.every((t) => t.score < Math.max(50, kktp - 12)) &&
    (finalScore === null || finalScore < kktp - 10);

  // Case 1: Seluruh nilai TP dan SAS sangat rendah -> kalimat mendorong & langkah pendampingan konkret
  if (allVeryLow) {
    const sasClause =
      sasSeverity === 'critical_low'
        ? ' serta latihan evaluasi bertahap dengan pendampingan guru'
        : '';
    if (strongest.topic.id !== weakest.topic.id) {
      return `Menunjukkan usaha awal yang positif saat mempelajari ${strongPhrase}; masih memerlukan pendampingan intensif, contoh konkret, serta penguatan terbimbing terutama pada ${weakPhrase}${sasClause} agar pemahaman semakin berkembang.`;
    }
    return `Menunjukkan kesungguhan mengikuti kegiatan belajar ${subject.name} pada materi ${strongPhrase}; masih memerlukan pendampingan bertahap dan latihan terarah${sasClause} agar semakin percaya diri menguasai konsep dasar.`;
  }

  // Case 2: Semua TP harian tuntas (>= KKTP), namun nilai SAS sangat rendah / di bawah KKTP (misal 20 atau 35)
  if (allTopicsTuntas && sasScore !== null && sasScore < kktp) {
    const strengthLevel = strongest.score >= 86 ? 'sangat baik' : 'baik';
    if (sasSeverity === 'critical_low') {
      return `Menunjukkan pemahaman ${strengthLevel} pada pembelajaran harian ${strongPhrase}; namun masih memerlukan pendampingan, pengulangan materi secara menyeluruh, serta bimbingan kesiapan asesmen akhir semester agar capaian evaluasi sumatif lebih optimal.`;
    }
    return `Menunjukkan pemahaman ${strengthLevel} pada ${strongPhrase}; perlu penguatan latihan soal terpadu dan ketelitian untuk memantapkan hasil pada evaluasi akhir semester.`;
  }

  // Case 3: Semua TP di bawah KKTP, tetapi ada perkembangan yang mendekati batas ketuntasan
  if (allBelowKktp) {
    const sasGuidance =
      sasSeverity === 'critical_low'
        ? ' dan kesiapan mengerjakan asesmen akhir'
        : '';
    if (strongest.topic.id !== weakest.topic.id) {
      return `Menunjukkan perkembangan pemahaman pada ${strongPhrase}; masih perlu bimbingan dan latihan penguatan secara berkala dalam ${weakPhrase}${sasGuidance} untuk mencapai ketuntasan optimal.`;
    }
    return `Menunjukkan kemajuan bertahap dalam mempelajari ${strongPhrase}; masih perlu bimbingan lebih lanjut dan penguatan latihan agar pemahaman semakin mantap.`;
  }

  // Case 4: Campuran — ada TP yang tuntas dan ada TP yang lemah / ditandai remidial
  const hasWeakTopic = weakest.score < kktp || weakest.needsReinforcement;
  if (hasWeakTopic) {
    const strengthLevel = strongest.score >= 86 ? 'sangat baik' : 'baik';
    if (strongest.topic.id !== weakest.topic.id) {
      if (sasSeverity === 'critical_low') {
        return `Menunjukkan pemahaman ${strengthLevel} pada ${strongPhrase}; masih perlu bimbingan intensif dalam ${weakPhrase} serta penguatan latihan evaluasi akhir secara bertahap.`;
      }
      return `Menunjukkan pemahaman ${strengthLevel} pada ${strongPhrase}; masih perlu bimbingan dan penguatan dalam ${weakPhrase}.`;
    }
    return `Menunjukkan pemahaman ${strengthLevel} pada ${strongPhrase}; perlu penguatan berkelanjutan pada penerapan konsep dalam soal latihan.`;
  }

  // Case 5: Seluruh TP dan SAS tuntas
  const strengthLevel = strongest.score >= 86 ? 'sangat baik' : 'baik';
  if (scoredTopics.length > 1 && strongest.topic.id !== weakest.topic.id) {
    if (strongest.score - weakest.score >= 10) {
      return `Menunjukkan penguasaan ${strengthLevel} pada ${strongPhrase}; perlu terus mengasah ketelitian dan pengayaan dalam ${weakPhrase}.`;
    }
    return `Menunjukkan penguasaan ${strengthLevel} pada ${strongPhrase}, serta capaian yang konsisten pada ${weakPhrase}.`;
  }

  return `Menunjukkan penguasaan ${strengthLevel} dan konsisten dalam ${strongPhrase}.`;
}
