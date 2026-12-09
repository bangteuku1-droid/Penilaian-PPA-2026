import { asc, eq } from 'drizzle-orm';
import type {
  AppState,
  ClassWorkspaceData,
  GradeLevelKey,
  SchoolSettings,
  Student,
  StudentSubjectRecord,
  Subject,
  SubjectAdjustmentConfig,
} from '../types/assessment.ts';
import { db } from './index.ts';
import {
  classWorkspaces,
  schoolProfiles,
  studentRecords,
  students,
  subjectAdjustments,
  subjects,
  users,
} from './schema.ts';

const ALL_GRADES: GradeLevelKey[] = [
  'kelas_1',
  'kelas_2',
  'kelas_3',
  'kelas_4',
  'kelas_5',
  'kelas_6',
];

function isValidGradeLevel(val: string): val is GradeLevelKey {
  return ALL_GRADES.includes(val as GradeLevelKey);
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string
) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email: email || 'guru@sekolah.sch.id',
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || 'guru@sekolah.sch.id',
          displayName: displayName ?? null,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Gagal memverifikasi akun guru di database.', {
      cause: error,
    });
  }
}

export async function loadWorkspaceForUser(
  uid: string,
  email: string,
  displayName?: string
): Promise<{ exists: boolean; state: Partial<AppState> | null }> {
  try {
    const user = await getOrCreateUser(uid, email, displayName);

    const [profileRow] = await db
      .select()
      .from(schoolProfiles)
      .where(eq(schoolProfiles.userId, user.id));

    if (!profileRow) {
      return { exists: false, state: null };
    }

    const [classRows, studentRows, subjectRows, recordRows, adjRows] =
      await Promise.all([
        db
          .select()
          .from(classWorkspaces)
          .where(eq(classWorkspaces.userId, user.id)),
        db
          .select()
          .from(students)
          .where(eq(students.userId, user.id))
          .orderBy(asc(students.sortOrder), asc(students.id)),
        db
          .select()
          .from(subjects)
          .where(eq(subjects.userId, user.id))
          .orderBy(asc(subjects.sortOrder), asc(subjects.id)),
        db
          .select()
          .from(studentRecords)
          .where(eq(studentRecords.userId, user.id)),
        db
          .select()
          .from(subjectAdjustments)
          .where(eq(subjectAdjustments.userId, user.id)),
      ]);

    const activeGrade: GradeLevelKey = isValidGradeLevel(profileRow.gradeLevel)
      ? profileRow.gradeLevel
      : 'kelas_6';

    const settings: SchoolSettings = {
      schoolName: profileRow.schoolName,
      npsn: profileRow.npsn,
      gradeLevel: activeGrade,
      classPhase: profileRow.classPhase,
      academicYearSemester: profileRow.academicYearSemester,
      teacherName: profileRow.teacherName,
      teacherNip: profileRow.teacherNip,
      principalName: profileRow.principalName,
      principalNip: profileRow.principalNip,
      globalKktp: profileRow.globalKktp,
      weightLingkupMateri: profileRow.weightLingkupMateri,
      weightSas: profileRow.weightSas,
    };

    const classesMap = {} as Partial<Record<GradeLevelKey, ClassWorkspaceData>>;

    for (const cw of classRows) {
      if (!isValidGradeLevel(cw.gradeLevel)) continue;
      classesMap[cw.gradeLevel] = {
        gradeLevel: cw.gradeLevel,
        classPhase: cw.classPhase,
        subjects: [],
        students: [],
        records: {},
        adjustments: {},
        markdownNotes: cw.markdownNotes ?? '',
      };
    }

    for (const s of subjectRows) {
      if (!isValidGradeLevel(s.gradeLevel)) continue;
      const cw = classesMap[s.gradeLevel];
      if (!cw) continue;
      const subj: Subject = {
        id: s.clientId,
        name: s.name,
        shortName: s.shortName,
        customKktp: s.customKktp,
        topicGroups: Array.isArray(s.topicGroups) ? s.topicGroups : [],
      };
      cw.subjects.push(subj);
    }

    for (const st of studentRows) {
      if (!isValidGradeLevel(st.gradeLevel)) continue;
      const cw = classesMap[st.gradeLevel];
      if (!cw) continue;
      const student: Student = {
        id: st.clientId,
        nisn: st.nisn,
        name: st.name,
        generalFormativeNote: st.generalFormativeNote ?? '',
      };
      cw.students.push(student);
    }

    for (const rec of recordRows) {
      if (!isValidGradeLevel(rec.gradeLevel)) continue;
      const cw = classesMap[rec.gradeLevel];
      if (!cw) continue;
      const key = `${rec.studentClientId}::${rec.subjectClientId}`;
      const record: StudentSubjectRecord = {
        studentId: rec.studentClientId,
        subjectId: rec.subjectClientId,
        topicScores: rec.topicScores ?? {},
        sasScore: rec.sasScore,
        formativeNote: rec.formativeNote ?? '',
        reportDescription: rec.reportDescription ?? '',
        isCustomDescription: Boolean(rec.isCustomDescription),
      };
      cw.records[key] = record;
    }

    for (const adj of adjRows) {
      if (!isValidGradeLevel(adj.gradeLevel)) continue;
      const cw = classesMap[adj.gradeLevel];
      if (!cw) continue;
      cw.adjustments[adj.subjectClientId] = adj.config;
    }

    const activeSlice = classesMap[activeGrade];

    return {
      exists: true,
      state: {
        version: 2,
        settings,
        subjects: activeSlice?.subjects ?? [],
        students: activeSlice?.students ?? [],
        records: activeSlice?.records ?? {},
        adjustments: activeSlice?.adjustments ?? {},
        classes: classesMap as Record<GradeLevelKey, ClassWorkspaceData>,
        updatedAt: (profileRow.updatedAt ?? new Date()).toISOString(),
      },
    };
  } catch (error) {
    console.error('Failed to load workspace from PostgreSQL:', error);
    throw new Error('Gagal memuat data rapor dari database.', { cause: error });
  }
}

export async function saveWorkspaceForUser(
  uid: string,
  email: string,
  displayName: string | undefined,
  state: AppState
): Promise<{ updatedAt: string }> {
  try {
    const user = await getOrCreateUser(uid, email, displayName);
    const now = new Date();
    const { settings } = state;

    await db.transaction(async (tx) => {
      await tx
        .insert(schoolProfiles)
        .values({
          userId: user.id,
          schoolName: String(settings.schoolName || ''),
          npsn: String(settings.npsn || ''),
          gradeLevel: String(settings.gradeLevel || 'kelas_6'),
          classPhase: String(settings.classPhase || 'Kelas 6 / Fase C'),
          academicYearSemester: String(settings.academicYearSemester || ''),
          teacherName: String(settings.teacherName || ''),
          teacherNip: String(settings.teacherNip || ''),
          principalName: String(settings.principalName || ''),
          principalNip: String(settings.principalNip || ''),
          globalKktp: Number(settings.globalKktp ?? 70),
          weightLingkupMateri: Number(settings.weightLingkupMateri ?? 60),
          weightSas: Number(settings.weightSas ?? 40),
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: schoolProfiles.userId,
          set: {
            schoolName: String(settings.schoolName || ''),
            npsn: String(settings.npsn || ''),
            gradeLevel: String(settings.gradeLevel || 'kelas_6'),
            classPhase: String(settings.classPhase || 'Kelas 6 / Fase C'),
            academicYearSemester: String(settings.academicYearSemester || ''),
            teacherName: String(settings.teacherName || ''),
            teacherNip: String(settings.teacherNip || ''),
            principalName: String(settings.principalName || ''),
            principalNip: String(settings.principalNip || ''),
            globalKktp: Number(settings.globalKktp ?? 70),
            weightLingkupMateri: Number(settings.weightLingkupMateri ?? 60),
            weightSas: Number(settings.weightSas ?? 40),
            updatedAt: now,
          },
        });

      await tx
        .delete(studentRecords)
        .where(eq(studentRecords.userId, user.id));
      await tx
        .delete(subjectAdjustments)
        .where(eq(subjectAdjustments.userId, user.id));
      await tx.delete(students).where(eq(students.userId, user.id));
      await tx.delete(subjects).where(eq(subjects.userId, user.id));
      await tx
        .delete(classWorkspaces)
        .where(eq(classWorkspaces.userId, user.id));

      const classValues: Array<typeof classWorkspaces.$inferInsert> = [];
      const studentValues: Array<typeof students.$inferInsert> = [];
      const subjectValues: Array<typeof subjects.$inferInsert> = [];
      const recordValues: Array<typeof studentRecords.$inferInsert> = [];
      const adjValues: Array<typeof subjectAdjustments.$inferInsert> = [];

      const classesEntries = Object.entries(state.classes ?? {}) as Array<
        [GradeLevelKey, ClassWorkspaceData]
      >;

      for (const [gradeKey, cw] of classesEntries) {
        if (!isValidGradeLevel(gradeKey) || !cw) continue;

        const effectiveSubjects =
          gradeKey === settings.gradeLevel ? state.subjects : cw.subjects;
        const effectiveStudents =
          gradeKey === settings.gradeLevel ? state.students : cw.students;
        const effectiveRecords =
          gradeKey === settings.gradeLevel ? state.records : cw.records;
        const effectiveAdjustments =
          gradeKey === settings.gradeLevel ? state.adjustments : cw.adjustments;

        classValues.push({
          userId: user.id,
          gradeLevel: gradeKey,
          classPhase: String(cw.classPhase || ''),
          markdownNotes: String(cw.markdownNotes ?? ''),
          updatedAt: now,
        });

        effectiveStudents.forEach((st, idx) => {
          studentValues.push({
            userId: user.id,
            clientId: String(st.id),
            gradeLevel: gradeKey,
            nisn: String(st.nisn ?? '-'),
            name: String(st.name ?? ''),
            generalFormativeNote: String(st.generalFormativeNote ?? ''),
            sortOrder: idx,
            updatedAt: now,
          });
        });

        effectiveSubjects.forEach((subj, idx) => {
          subjectValues.push({
            userId: user.id,
            clientId: String(subj.id),
            gradeLevel: gradeKey,
            name: String(subj.name ?? ''),
            shortName: String(subj.shortName ?? ''),
            customKktp:
              subj.customKktp !== null && Number.isFinite(subj.customKktp)
                ? Number(subj.customKktp)
                : null,
            topicGroups: Array.isArray(subj.topicGroups) ? subj.topicGroups : [],
            sortOrder: idx,
          });
        });

        for (const rec of Object.values(effectiveRecords ?? {})) {
          if (!rec || !rec.studentId || !rec.subjectId) continue;
          recordValues.push({
            userId: user.id,
            gradeLevel: gradeKey,
            studentClientId: String(rec.studentId),
            subjectClientId: String(rec.subjectId),
            topicScores: rec.topicScores ?? {},
            sasScore:
              rec.sasScore !== null && Number.isFinite(rec.sasScore)
                ? Number(rec.sasScore)
                : null,
            formativeNote: String(rec.formativeNote ?? ''),
            reportDescription: String(rec.reportDescription ?? ''),
            isCustomDescription: Boolean(rec.isCustomDescription),
            updatedAt: now,
          });
        }

        for (const [subjId, cfg] of Object.entries(effectiveAdjustments ?? {})) {
          if (!cfg) continue;
          adjValues.push({
            userId: user.id,
            gradeLevel: gradeKey,
            subjectClientId: String(subjId),
            config: cfg,
          });
        }
      }

      if (classValues.length > 0) {
        await tx.insert(classWorkspaces).values(classValues);
      }
      if (studentValues.length > 0) {
        await tx.insert(students).values(studentValues);
      }
      if (subjectValues.length > 0) {
        await tx.insert(subjects).values(subjectValues);
      }
      if (recordValues.length > 0) {
        await tx.insert(studentRecords).values(recordValues);
      }
      if (adjValues.length > 0) {
        await tx.insert(subjectAdjustments).values(adjValues);
      }
    });

    return { updatedAt: now.toISOString() };
  } catch (error) {
    console.error('Failed to save workspace to PostgreSQL:', error);
    throw new Error('Gagal menyimpan data rapor ke database.', { cause: error });
  }
}
