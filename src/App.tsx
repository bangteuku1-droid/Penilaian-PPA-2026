import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ExternalLink, FileText, Scale, UserPlus, X } from 'lucide-react';
import { ClassSwitcherDropdown } from './components/ClassSwitcherDropdown';
import { ConfirmModal } from './components/ConfirmModal';
import { CrossSubjectRecapView } from './components/CrossSubjectRecapView';
import { GradeInputWorkspace } from './components/GradeInputWorkspace';
import { KatrolNilaiModal } from './components/KatrolNilaiModal';
import { MarkdownClassModal } from './components/MarkdownClassModal';
import { MasterDataView } from './components/MasterDataView';
import { PrintDocumentView } from './components/PrintDocumentView';
import { PrintExportModal } from './components/PrintExportModal';
import { QuickAddStudentModal } from './components/QuickAddStudentModal';
import { ReportDescriptionView } from './components/ReportDescriptionView';
import { SaveMenuButton } from './components/SaveMenuButton';
import { SettingsView } from './components/SettingsView';
import { TopBar } from './components/TopBar';
import {
  buildStateForGradePreset,
  createDefaultClassWorkspace,
  createEmptyRecord,
} from './data/defaultData';
import {
  GRADE_LEVEL_PRESETS,
  type ExtraSubjectTemplate,
} from './data/gradePresets';
import {
  auth,
  describeFirebaseAuthError,
  isEmbeddedInIframe,
  logOut,
  resolveGoogleRedirectResult,
  signInWithGoogle,
  signInWithGoogleRedirect,
} from './lib/firebase';
import {
  assessmentRepository,
  downloadJsonBackup,
  loadWorkspaceFromCloud,
  parseJsonBackup,
  saveWorkspaceToCloud,
} from './services/storage';
import type {
  AppState,
  ClassWorkspaceData,
  GradeLevelKey,
  MainTab,
  PrintDocumentType,
  SchoolSettings,
  Student,
  Subject,
  SubjectAdjustmentConfig,
} from './types/assessment';
import {
  computeObservedMinMaxRaw,
  computeObservedMinMaxSas,
  computeStudentSubjectMetrics,
  createDefaultAdjustmentConfig,
  isAdjustmentActive,
  makeRecordKey,
} from './utils/calculations';
import { exportCrossSubjectCsv, exportSubjectDetailCsv } from './utils/csvExport';
import { generatePpa2025Description } from './utils/reportGenerator';

function createUniqueId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function syncActiveClassSlice(
  state: AppState,
  markdownNotesOverride?: string
): AppState {
  const grade = state.settings.gradeLevel;
  const existing = state.classes[grade];
  const updatedClass: ClassWorkspaceData = {
    gradeLevel: grade,
    classPhase: state.settings.classPhase,
    subjects: state.subjects,
    students: state.students,
    records: state.records,
    adjustments: state.adjustments,
    markdownNotes:
      markdownNotesOverride !== undefined
        ? markdownNotesOverride
        : existing?.markdownNotes ?? '',
  };

  return {
    ...state,
    classes: {
      ...state.classes,
      [grade]: updatedClass,
    },
  };
}

function syncNonCustomDescriptionsForSubject(
  state: AppState,
  subjectId: string,
  forceOverwriteCustom = false
): AppState {
  const subject = state.subjects.find((s) => s.id === subjectId);
  if (!subject) return syncActiveClassSlice(state);

  const adj = state.adjustments[subjectId] ?? createDefaultAdjustmentConfig();
  const { min: observedMinRaw } = computeObservedMinMaxRaw(
    state.students,
    subject,
    state.records,
    state.settings
  );
  const { min: observedMinSas, max: observedMaxSas } = computeObservedMinMaxSas(
    state.students,
    subject,
    state.records
  );

  const nextRecords = { ...state.records };
  for (const student of state.students) {
    const key = makeRecordKey(student.id, subjectId);
    const existing = nextRecords[key] ?? createEmptyRecord(student.id, subject);
    if (existing.isCustomDescription && !forceOverwriteCustom) continue;

    const metrics = computeStudentSubjectMetrics(
      student.id,
      subject,
      existing,
      adj,
      state.settings,
      observedMinRaw,
      observedMinSas,
      observedMaxSas
    );

    nextRecords[key] = {
      ...existing,
      reportDescription: generatePpa2025Description(
        student.name,
        subject,
        existing,
        state.settings,
        metrics.finalScore
      ),
      isCustomDescription: false,
    };
  }

  return syncActiveClassSlice({
    ...state,
    records: nextRecords,
  });
}

export default function App() {
  const [state, setState] = useState<AppState>(() => assessmentRepository.load());
  const [activeTab, setActiveTab] = useState<MainTab>('input');
  const [activeSubjectId, setActiveSubjectId] = useState<string>(
    () => state.subjects[0]?.id ?? 'subj-bindo'
  );
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [quickAddStudentOpen, setQuickAddStudentOpen] = useState(false);
  const [markdownModalOpen, setMarkdownModalOpen] = useState(false);
  const [katrolModalOpen, setKatrolModalOpen] = useState(false);
  const [printDocType, setPrintDocType] = useState<PrintDocumentType>('rekap_5_mapel');
  const [printSubjectId, setPrintSubjectId] = useState<string>(
    () => state.subjects[0]?.id ?? 'subj-bindo'
  );
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [subjectToDelete, setSubjectToDelete] = useState<Subject | null>(null);
  const [pendingGradePreset, setPendingGradePreset] = useState<{
    gradeLevel: GradeLevelKey;
    withSampleScores: boolean;
  } | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<{
    text: string;
    canOfferNewTab?: boolean;
    canOfferRedirect?: boolean;
  } | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const cloudHydratedUidRef = useRef<string | null>(null);
  const skipNextCloudSaveRef = useRef(false);

  // Auto-save to localStorage whenever state updates
  useEffect(() => {
    assessmentRepository.save(state);
  }, [state]);

  // Resolve redirect sign-in result if returning from redirect flow, and listen for auth changes
  useEffect(() => {
    void resolveGoogleRedirectResult().catch((err: unknown) => {
      const details = describeFirebaseAuthError(err);
      setCloudNotice({
        text: details.message,
        canOfferNewTab: details.canOfferNewTab,
        canOfferRedirect: details.canOfferRedirect,
      });
    });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        cloudHydratedUidRef.current = null;
        return;
      }
      if (cloudHydratedUidRef.current === user.uid) {
        return;
      }

      setAuthBusy(true);
      setCloudNotice(null);
      try {
        const res = await loadWorkspaceFromCloud();
        if (res.exists && res.state) {
          skipNextCloudSaveRef.current = true;
          cloudHydratedUidRef.current = user.uid;
          setState(res.state);
        } else {
          await saveWorkspaceToCloud(stateRef.current);
          cloudHydratedUidRef.current = user.uid;
        }
      } catch {
        setCloudNotice({
          text: 'Tidak dapat memuat data akun saat ini. Data tetap tersimpan sementara di peramban.',
        });
      } finally {
        setAuthBusy(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Debounced auto-sync to PostgreSQL when signed in
  useEffect(() => {
    if (!authUser || cloudHydratedUidRef.current !== authUser.uid) {
      return;
    }
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void saveWorkspaceToCloud(state).catch(() => {
        setCloudNotice({
          text: 'Gagal menyinkronkan perubahan terbaru. Klik tombol Simpan untuk mencoba ulang.',
        });
      });
    }, 900);

    return () => window.clearTimeout(timer);
  }, [state, authUser]);

  // Keep activeSubjectId valid if subjects change
  useEffect(() => {
    if (
      state.subjects.length > 0 &&
      !state.subjects.some((s) => s.id === activeSubjectId)
    ) {
      setActiveSubjectId(state.subjects[0].id);
    }
  }, [state.subjects, activeSubjectId]);

  const activeClassMarkdownNotes =
    state.classes[state.settings.gradeLevel]?.markdownNotes ?? '';

  const handleSignInRedirect = async () => {
    setAuthBusy(true);
    setCloudNotice(null);
    try {
      await signInWithGoogleRedirect();
    } catch (err: unknown) {
      console.error('Google redirect sign-in error:', err);
      const details = describeFirebaseAuthError(err);
      setCloudNotice({
        text: details.message,
        canOfferNewTab: details.canOfferNewTab,
        canOfferRedirect: false,
      });
      setAuthBusy(false);
    }
  };

  const handleSignIn = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setCloudNotice(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      console.error('Google sign-in error:', err);
      const details = describeFirebaseAuthError(err);
      if (details.code === 'auth/popup-blocked' && !isEmbeddedInIframe()) {
        try {
          await signInWithGoogleRedirect();
          return;
        } catch (redirectErr: unknown) {
          const redirectDetails = describeFirebaseAuthError(redirectErr);
          setCloudNotice({
            text: redirectDetails.message,
            canOfferNewTab: redirectDetails.canOfferNewTab,
            canOfferRedirect: false,
          });
          return;
        }
      }
      setCloudNotice({
        text: details.message,
        canOfferNewTab: details.canOfferNewTab,
        canOfferRedirect: details.canOfferRedirect,
      });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setCloudNotice(null);
    cloudHydratedUidRef.current = null;
    await logOut();
  };

  const handleManualSave = () => {
    const savedAt = new Date().toISOString();
    const next = syncActiveClassSlice({ ...stateRef.current, updatedAt: savedAt });
    setState(next);
    assessmentRepository.save(next);
    if (authUser) {
      setCloudNotice(null);
      void saveWorkspaceToCloud(next)
        .then(() => {
          cloudHydratedUidRef.current = authUser.uid;
        })
        .catch(() => {
          setCloudNotice({
            text: 'Gagal menyimpan ke akun guru. Data tetap tersimpan di peramban.',
          });
        });
    }
  };

  const handleSelectClass = (gradeLevel: GradeLevelKey) => {
    setState((prev) => {
      const synced = syncActiveClassSlice(prev);
      const targetClass =
        synced.classes[gradeLevel] ??
        createDefaultClassWorkspace(gradeLevel, synced.settings);

      return {
        ...synced,
        settings: {
          ...synced.settings,
          gradeLevel,
          classPhase: targetClass.classPhase,
        },
        subjects: targetClass.subjects,
        students: targetClass.students,
        records: targetClass.records,
        adjustments: targetClass.adjustments,
        classes: {
          ...synced.classes,
          [gradeLevel]: targetClass,
        },
      };
    });
  };

  const handleOpenAddStudentForClass = (gradeLevel: GradeLevelKey) => {
    if (gradeLevel !== state.settings.gradeLevel) {
      handleSelectClass(gradeLevel);
    }
    setQuickAddStudentOpen(true);
  };

  const handleUpdateMarkdownNotes = (notes: string) => {
    setState((prev) => syncActiveClassSlice(prev, notes));
  };

  const handleUpdateTopicScore = (
    studentId: string,
    subjectId: string,
    topicId: string,
    score: number | null
  ) => {
    setState((prev) => {
      const subject = prev.subjects.find((s) => s.id === subjectId);
      if (!subject) return prev;
      const key = makeRecordKey(studentId, subjectId);
      const current = prev.records[key] ?? createEmptyRecord(studentId, subject);
      const existingEntry = current.topicScores[topicId] ?? {
        score: null,
        needsReinforcement: false,
      };
      const updatedRecord = {
        ...current,
        topicScores: {
          ...current.topicScores,
          [topicId]: {
            ...existingEntry,
            score,
          },
        },
      };
      const nextState: AppState = {
        ...prev,
        records: {
          ...prev.records,
          [key]: updatedRecord,
        },
      };
      return syncNonCustomDescriptionsForSubject(nextState, subjectId, false);
    });
  };

  const handleToggleTopicReinforcement = (
    studentId: string,
    subjectId: string,
    topicId: string
  ) => {
    setState((prev) => {
      const subject = prev.subjects.find((s) => s.id === subjectId);
      if (!subject) return prev;
      const key = makeRecordKey(studentId, subjectId);
      const current = prev.records[key] ?? createEmptyRecord(studentId, subject);
      const existingEntry = current.topicScores[topicId] ?? {
        score: null,
        needsReinforcement: false,
      };
      const nextState: AppState = {
        ...prev,
        records: {
          ...prev.records,
          [key]: {
            ...current,
            topicScores: {
              ...current.topicScores,
              [topicId]: {
                ...existingEntry,
                needsReinforcement: !existingEntry.needsReinforcement,
              },
            },
          },
        },
      };
      return syncNonCustomDescriptionsForSubject(nextState, subjectId, false);
    });
  };

  const handleUpdateSasScore = (
    studentId: string,
    subjectId: string,
    score: number | null
  ) => {
    setState((prev) => {
      const subject = prev.subjects.find((s) => s.id === subjectId);
      if (!subject) return prev;
      const key = makeRecordKey(studentId, subjectId);
      const current = prev.records[key] ?? createEmptyRecord(studentId, subject);
      const nextState: AppState = {
        ...prev,
        records: {
          ...prev.records,
          [key]: {
            ...current,
            sasScore: score,
          },
        },
      };
      return syncNonCustomDescriptionsForSubject(nextState, subjectId, false);
    });
  };

  const handleUpdateFormativeNote = (
    studentId: string,
    subjectId: string,
    note: string
  ) => {
    setState((prev) => {
      const subject = prev.subjects.find((s) => s.id === subjectId);
      if (!subject) return prev;
      const key = makeRecordKey(studentId, subjectId);
      const current = prev.records[key] ?? createEmptyRecord(studentId, subject);
      return syncActiveClassSlice({
        ...prev,
        records: {
          ...prev.records,
          [key]: {
            ...current,
            formativeNote: note,
          },
        },
      });
    });
  };

  const handleUpdateGeneralNote = (studentId: string, note: string) => {
    setState((prev) =>
      syncActiveClassSlice({
        ...prev,
        students: prev.students.map((st) =>
          st.id === studentId ? { ...st, generalFormativeNote: note } : st
        ),
      })
    );
  };

  const handleUpdateAdjustment = (
    subjectId: string,
    patch: Partial<SubjectAdjustmentConfig>
  ) => {
    setState((prev) => {
      const current = prev.adjustments[subjectId] ?? createDefaultAdjustmentConfig();
      const nextState: AppState = {
        ...prev,
        adjustments: {
          ...prev.adjustments,
          [subjectId]: {
            ...current,
            ...patch,
          },
        },
      };
      return syncNonCustomDescriptionsForSubject(nextState, subjectId, false);
    });
  };

  const handleUpdateDescription = (
    studentId: string,
    subjectId: string,
    text: string
  ) => {
    setState((prev) => {
      const subject = prev.subjects.find((s) => s.id === subjectId);
      if (!subject) return prev;
      const key = makeRecordKey(studentId, subjectId);
      const current = prev.records[key] ?? createEmptyRecord(studentId, subject);
      return syncActiveClassSlice({
        ...prev,
        records: {
          ...prev.records,
          [key]: {
            ...current,
            reportDescription: text,
            isCustomDescription: true,
          },
        },
      });
    });
  };

  const handleRegenerateSingle = (studentId: string, subjectId: string) => {
    setState((prev) => {
      const subject = prev.subjects.find((s) => s.id === subjectId);
      const student = prev.students.find((s) => s.id === studentId);
      if (!subject || !student) return prev;

      const key = makeRecordKey(studentId, subjectId);
      const current = prev.records[key] ?? createEmptyRecord(studentId, subject);
      const adj = prev.adjustments[subjectId] ?? createDefaultAdjustmentConfig();
      const { min: observedMinRaw } = computeObservedMinMaxRaw(
        prev.students,
        subject,
        prev.records,
        prev.settings
      );
      const { min: observedMinSas, max: observedMaxSas } = computeObservedMinMaxSas(
        prev.students,
        subject,
        prev.records
      );
      const metrics = computeStudentSubjectMetrics(
        studentId,
        subject,
        current,
        adj,
        prev.settings,
        observedMinRaw,
        observedMinSas,
        observedMaxSas
      );

      return syncActiveClassSlice({
        ...prev,
        records: {
          ...prev.records,
          [key]: {
            ...current,
            reportDescription: generatePpa2025Description(
              student.name,
              subject,
              current,
              prev.settings,
              metrics.finalScore
            ),
            isCustomDescription: false,
          },
        },
      });
    });
  };

  const handleRegenerateSubjectAll = (
    subjectId: string,
    forceOverwriteCustom: boolean
  ) => {
    setState((prev) =>
      syncNonCustomDescriptionsForSubject(prev, subjectId, forceOverwriteCustom)
    );
  };

  const handleAddStudent = (studentData: Omit<Student, 'id'>) => {
    setState((prev) => {
      const newStudent: Student = {
        id: createUniqueId('stu'),
        ...studentData,
      };
      const nextRecords = { ...prev.records };
      for (const subj of prev.subjects) {
        nextRecords[makeRecordKey(newStudent.id, subj.id)] = createEmptyRecord(
          newStudent.id,
          subj
        );
      }
      return syncActiveClassSlice({
        ...prev,
        students: [...prev.students, newStudent],
        records: nextRecords,
      });
    });
  };

  const handleImportStudents = (items: Array<Omit<Student, 'id'>>) => {
    setState((prev) => {
      const addedStudents: Student[] = items.map((item) => ({
        id: createUniqueId('stu'),
        ...item,
      }));
      const nextRecords = { ...prev.records };
      for (const student of addedStudents) {
        for (const subj of prev.subjects) {
          nextRecords[makeRecordKey(student.id, subj.id)] = createEmptyRecord(
            student.id,
            subj
          );
        }
      }
      return syncActiveClassSlice({
        ...prev,
        students: [...prev.students, ...addedStudents],
        records: nextRecords,
      });
    });
  };

  const handleUpdateStudent = (
    studentId: string,
    patch: Partial<Omit<Student, 'id'>>
  ) => {
    setState((prev) =>
      syncActiveClassSlice({
        ...prev,
        students: prev.students.map((st) =>
          st.id === studentId ? { ...st, ...patch } : st
        ),
      })
    );
  };

  const handleConfirmDeleteStudent = () => {
    if (!studentToDelete) return;
    const targetId = studentToDelete.id;
    setState((prev) => {
      const nextRecords = { ...prev.records };
      for (const key of Object.keys(nextRecords)) {
        if (key.startsWith(`${targetId}::`)) {
          delete nextRecords[key];
        }
      }
      return syncActiveClassSlice({
        ...prev,
        students: prev.students.filter((st) => st.id !== targetId),
        records: nextRecords,
      });
    });
    setStudentToDelete(null);
  };

  const addSubjectWithTopics = (
    name: string,
    shortName: string,
    topics: Array<{ code: string; title: string; summary: string }>
  ) => {
    const newSubjectId = createUniqueId('subj');
    const newSubject: Subject = {
      id: newSubjectId,
      name,
      shortName,
      customKktp: null,
      topicGroups: topics.map((t) => ({
        id: createUniqueId('tp'),
        code: t.code,
        title: t.title,
        summary: t.summary,
      })),
    };

    setState((prev) => {
      const nextRecords = { ...prev.records };
      for (const st of prev.students) {
        nextRecords[makeRecordKey(st.id, newSubjectId)] = createEmptyRecord(
          st.id,
          newSubject
        );
      }
      return syncActiveClassSlice({
        ...prev,
        subjects: [...prev.subjects, newSubject],
        records: nextRecords,
        adjustments: {
          ...prev.adjustments,
          [newSubjectId]: createDefaultAdjustmentConfig(),
        },
      });
    });
    setActiveSubjectId(newSubjectId);
  };

  const handleAddSubjectCustom = (name: string, shortName: string) => {
    addSubjectWithTopics(name, shortName, [
      {
        code: 'LM 1',
        title: 'Lingkup Materi 1',
        summary: `menguasai kompetensi inti materi pertama pada pelajaran ${name}`,
      },
      {
        code: 'LM 2',
        title: 'Lingkup Materi 2',
        summary: `menerapkan pemahaman konsep lanjutan pada pelajaran ${name}`,
      },
    ]);
  };

  const handleAddSubjectFromTemplate = (template: ExtraSubjectTemplate) => {
    const currentFase =
      GRADE_LEVEL_PRESETS[state.settings.gradeLevel]?.fase ?? 'Fase C';
    const topics = template.topicsByFase[currentFase];
    addSubjectWithTopics(template.name, template.shortName, topics);
  };

  const handleConfirmDeleteSubject = () => {
    if (!subjectToDelete || state.subjects.length <= 1) {
      setSubjectToDelete(null);
      return;
    }
    const targetId = subjectToDelete.id;
    setState((prev) => {
      const nextRecords = { ...prev.records };
      for (const key of Object.keys(nextRecords)) {
        if (key.endsWith(`::${targetId}`)) {
          delete nextRecords[key];
        }
      }
      const nextAdjustments = { ...prev.adjustments };
      delete nextAdjustments[targetId];
      return syncActiveClassSlice({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== targetId),
        records: nextRecords,
        adjustments: nextAdjustments,
      });
    });
    setSubjectToDelete(null);
  };

  const handleConfirmApplyGradePreset = () => {
    if (!pendingGradePreset) return;
    setState((prev) =>
      buildStateForGradePreset(
        prev,
        pendingGradePreset.gradeLevel,
        pendingGradePreset.withSampleScores
      )
    );
    setPendingGradePreset(null);
  };

  const handleUpdateSubject = (
    subjectId: string,
    patch: Partial<Omit<Subject, 'id' | 'topicGroups'>>
  ) => {
    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === subjectId ? { ...s, ...patch } : s
        ),
      };
      return syncNonCustomDescriptionsForSubject(nextState, subjectId, false);
    });
  };

  const handleAddTopicGroup = (subjectId: string) => {
    setState((prev) => {
      const targetSubject = prev.subjects.find((s) => s.id === subjectId);
      if (!targetSubject) return prev;
      const nextIndex = targetSubject.topicGroups.length + 1;
      const newTopicId = createUniqueId('tp');
      const newTopic = {
        id: newTopicId,
        code: `LM ${nextIndex}`,
        title: `Lingkup Materi ${nextIndex}`,
        summary: `menguasai kompetensi inti pada lingkup materi ${nextIndex}`,
      };

      const nextRecords = { ...prev.records };
      for (const st of prev.students) {
        const key = makeRecordKey(st.id, subjectId);
        const rec = nextRecords[key] ?? createEmptyRecord(st.id, targetSubject);
        nextRecords[key] = {
          ...rec,
          topicScores: {
            ...rec.topicScores,
            [newTopicId]: { score: null, needsReinforcement: false },
          },
        };
      }

      return syncActiveClassSlice({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === subjectId
            ? { ...s, topicGroups: [...s.topicGroups, newTopic] }
            : s
        ),
        records: nextRecords,
      });
    });
  };

  const handleUpdateTopicGroup = (
    subjectId: string,
    topicId: string,
    patch: { code?: string; title?: string; summary?: string }
  ) => {
    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === subjectId
            ? {
                ...s,
                topicGroups: s.topicGroups.map((tg) =>
                  tg.id === topicId ? { ...tg, ...patch } : tg
                ),
              }
            : s
        ),
      };
      return syncNonCustomDescriptionsForSubject(nextState, subjectId, false);
    });
  };

  const handleDeleteTopicGroup = (subjectId: string, topicId: string) => {
    setState((prev) => {
      const nextRecords = { ...prev.records };
      for (const st of prev.students) {
        const key = makeRecordKey(st.id, subjectId);
        const rec = nextRecords[key];
        if (!rec) continue;
        const nextTopicScores = { ...rec.topicScores };
        delete nextTopicScores[topicId];
        nextRecords[key] = { ...rec, topicScores: nextTopicScores };
      }

      const nextState: AppState = {
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === subjectId
            ? {
                ...s,
                topicGroups: s.topicGroups.filter((tg) => tg.id !== topicId),
              }
            : s
        ),
        records: nextRecords,
      };
      return syncNonCustomDescriptionsForSubject(nextState, subjectId, false);
    });
  };

  const handleUpdateSettings = (patch: Partial<SchoolSettings>) => {
    setState((prev) => {
      let nextState: AppState = {
        ...prev,
        settings: {
          ...prev.settings,
          ...patch,
        },
      };
      for (const subj of nextState.subjects) {
        nextState = syncNonCustomDescriptionsForSubject(nextState, subj.id, false);
      }
      return syncActiveClassSlice(nextState);
    });
  };

  const handleRestoreBackup = (rawText: string): boolean => {
    const parsed = parseJsonBackup(rawText);
    if (!parsed) return false;
    setState(parsed);
    return true;
  };

  const handleConfirmResetDefault = () => {
    const fresh = assessmentRepository.reset();
    setState(fresh);
    setActiveSubjectId(fresh.subjects[0]?.id ?? 'subj-bindo');
    setResetConfirmOpen(false);
  };

  const handlePrint = (docType: PrintDocumentType, subjectId: string) => {
    setPrintDocType(docType);
    setPrintSubjectId(subjectId || activeSubjectId);
    setPrintModalOpen(false);
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleExportCrossCsv = () => {
    exportCrossSubjectCsv(
      state.settings,
      state.subjects,
      state.students,
      state.records,
      state.adjustments
    );
  };

  const handleExportSubjectCsv = (subjectId: string) => {
    const subj = state.subjects.find((s) => s.id === subjectId) ?? state.subjects[0];
    if (!subj) return;
    exportSubjectDetailCsv(
      state.settings,
      subj,
      state.students,
      state.records,
      state.adjustments[subj.id] ?? createDefaultAdjustmentConfig()
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenPrintExport={() => setPrintModalOpen(true)}
        userEmail={authUser?.email ?? null}
        authBusy={authBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {cloudNotice && (
        <div className="no-print border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center">
            <span>{cloudNotice.text}</span>
            {cloudNotice.canOfferNewTab && typeof window !== 'undefined' && (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
              >
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                <span>Buka di Tab Baru</span>
              </a>
            )}
            {cloudNotice.canOfferRedirect && (
              <button
                type="button"
                onClick={handleSignInRedirect}
                disabled={authBusy}
                className="cursor-pointer inline-flex items-center rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 transition-colors"
              >
                Coba Login Pengalihan
              </button>
            )}
            <button
              type="button"
              onClick={() => setCloudNotice(null)}
              aria-label="Tutup pemberitahuan"
              className="cursor-pointer inline-flex items-center rounded p-1 text-amber-700 hover:bg-amber-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Senior Editorial Workspace Context & Action Bar */}
      <div className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-6 gap-y-2.5 px-4 py-3 sm:px-6">
          {/* Left: Class Switcher Dropdown + Clean Unboxed Identity Metadata */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <ClassSwitcherDropdown
              activeGrade={state.settings.gradeLevel}
              classes={state.classes}
              onSelectClass={handleSelectClass}
              onOpenAddStudentForClass={handleOpenAddStudentForClass}
            />

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">
                {state.settings.schoolName}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono-tabular">NPSN {state.settings.npsn}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>{state.settings.academicYearSemester}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono-tabular">
                KKTP {state.settings.globalKktp} ({state.settings.weightLingkupMateri}% LM / {state.settings.weightSas}% SAS)
              </span>
            </div>
          </div>

          {/* Right: Per-Class Actions (Katrol Nilai, Tambah Siswa, Markdown Kelas, Simpan) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setKatrolModalOpen(true)}
              className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isAdjustmentActive(
                  state.adjustments[activeSubjectId] ?? createDefaultAdjustmentConfig()
                )
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Scale className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
              <span>Katrol Nilai</span>
            </button>

            <button
              type="button"
              onClick={() => setQuickAddStudentOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 transition-colors"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah Data Siswa</span>
            </button>

            <button
              type="button"
              onClick={() => setMarkdownModalOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <FileText className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
              <span>Markdown Kelas</span>
            </button>

            <SaveMenuButton
              updatedAt={state.updatedAt}
              onManualSave={handleManualSave}
              onDownloadJson={() => downloadJsonBackup(state)}
              onRestoreJson={handleRestoreBackup}
              onExportCrossCsv={handleExportCrossCsv}
            />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="no-print mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        {activeTab === 'input' && (
          <GradeInputWorkspace
            settings={state.settings}
            subjects={state.subjects}
            activeSubjectId={activeSubjectId}
            onSelectSubject={setActiveSubjectId}
            students={state.students}
            records={state.records}
            adjustments={state.adjustments}
            onUpdateTopicScore={handleUpdateTopicScore}
            onToggleTopicReinforcement={handleToggleTopicReinforcement}
            onUpdateSasScore={handleUpdateSasScore}
            onUpdateFormativeNote={handleUpdateFormativeNote}
            onUpdateGeneralNote={handleUpdateGeneralNote}
            onUpdateAdjustment={handleUpdateAdjustment}
            onRegenerateSubjectDescriptions={(subjId) =>
              handleRegenerateSubjectAll(subjId, false)
            }
            onNavigateTab={setActiveTab}
            onOpenQuickAddStudent={() => setQuickAddStudentOpen(true)}
            onOpenKatrolModal={() => setKatrolModalOpen(true)}
          />
        )}

        {activeTab === 'deskripsi' && (
          <ReportDescriptionView
            settings={state.settings}
            subjects={state.subjects}
            activeSubjectId={activeSubjectId}
            onSelectSubject={setActiveSubjectId}
            students={state.students}
            records={state.records}
            adjustments={state.adjustments}
            onUpdateDescription={handleUpdateDescription}
            onRegenerateSingle={handleRegenerateSingle}
            onRegenerateSubjectAll={handleRegenerateSubjectAll}
            onExportSubjectCsv={handleExportSubjectCsv}
            onPrint={handlePrint}
          />
        )}

        {activeTab === 'rekap' && (
          <CrossSubjectRecapView
            settings={state.settings}
            subjects={state.subjects}
            students={state.students}
            records={state.records}
            adjustments={state.adjustments}
            onExportCrossCsv={handleExportCrossCsv}
            onPrint={handlePrint}
          />
        )}

        {activeTab === 'master' && (
          <MasterDataView
            settings={state.settings}
            subjects={state.subjects}
            students={state.students}
            onAddStudent={handleAddStudent}
            onImportStudents={handleImportStudents}
            onUpdateStudent={handleUpdateStudent}
            onRequestDeleteStudent={setStudentToDelete}
            onAddSubjectCustom={handleAddSubjectCustom}
            onAddSubjectFromTemplate={handleAddSubjectFromTemplate}
            onRequestDeleteSubject={setSubjectToDelete}
            onRequestApplyGradePreset={(gradeLevel, withSampleScores) =>
              setPendingGradePreset({ gradeLevel, withSampleScores })
            }
            onUpdateSubject={handleUpdateSubject}
            onAddTopicGroup={handleAddTopicGroup}
            onUpdateTopicGroup={handleUpdateTopicGroup}
            onDeleteTopicGroup={handleDeleteTopicGroup}
          />
        )}

        {activeTab === 'pengaturan' && (
          <SettingsView
            settings={state.settings}
            state={state}
            userEmail={authUser?.email ?? null}
            authBusy={authBusy}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onUpdateSettings={handleUpdateSettings}
            onSelectClass={handleSelectClass}
            onRequestApplyGradePreset={(gradeLevel, withSampleScores) =>
              setPendingGradePreset({ gradeLevel, withSampleScores })
            }
            onManualSave={handleManualSave}
            onDownloadBackup={() => downloadJsonBackup(state)}
            onRestoreBackup={handleRestoreBackup}
            onRequestResetDefault={() => setResetConfirmOpen(true)}
          />
        )}
      </main>

      {/* Print-Only Formal School Administration Document */}
      <PrintDocumentView
        docType={printDocType}
        settings={state.settings}
        subjects={state.subjects}
        activeSubjectId={printSubjectId}
        students={state.students}
        records={state.records}
        adjustments={state.adjustments}
      />

      {/* Quick Add / Import Student Modal for Active Class */}
      <QuickAddStudentModal
        open={quickAddStudentOpen}
        classPhase={state.settings.classPhase}
        students={state.students}
        onClose={() => setQuickAddStudentOpen(false)}
        onAddStudent={handleAddStudent}
        onImportStudents={handleImportStudents}
      />

      {/* Markdown Kelas Modal (Report .md + Journal Editor) */}
      <MarkdownClassModal
        open={markdownModalOpen}
        settings={state.settings}
        subjects={state.subjects}
        students={state.students}
        records={state.records}
        adjustments={state.adjustments}
        markdownNotes={activeClassMarkdownNotes}
        onUpdateMarkdownNotes={handleUpdateMarkdownNotes}
        onClose={() => setMarkdownModalOpen(false)}
      />

      {/* Katrol & Konversi Nilai SAS Modal (PPA 2025) */}
      <KatrolNilaiModal
        open={katrolModalOpen}
        settings={state.settings}
        subjects={state.subjects}
        activeSubjectId={activeSubjectId}
        onSelectSubject={setActiveSubjectId}
        students={state.students}
        records={state.records}
        adjustments={state.adjustments}
        onUpdateAdjustment={handleUpdateAdjustment}
        onClose={() => setKatrolModalOpen(false)}
      />

      {/* Print & Export Modal */}
      <PrintExportModal
        open={printModalOpen}
        subjects={state.subjects}
        activeSubjectId={activeSubjectId}
        onClose={() => setPrintModalOpen(false)}
        onPrint={handlePrint}
        onExportCrossCsv={handleExportCrossCsv}
        onExportSubjectCsv={handleExportSubjectCsv}
      />

      {/* Confirm Delete Student Modal */}
      <ConfirmModal
        open={Boolean(studentToDelete)}
        title="Hapus Data Siswa"
        message={`Apakah Anda yakin ingin menghapus "${studentToDelete?.name ?? ''}" beserta seluruh nilai dan deskripsinya di ${state.subjects.length} mata pelajaran pada ${state.settings.classPhase}?`}
        confirmLabel="Hapus Siswa"
        cancelLabel="Batal"
        danger
        onConfirm={handleConfirmDeleteStudent}
        onCancel={() => setStudentToDelete(null)}
      />

      {/* Confirm Delete Subject Modal */}
      <ConfirmModal
        open={Boolean(subjectToDelete)}
        title="Hapus Mata Pelajaran"
        message={`Apakah Anda yakin ingin menghapus mata pelajaran "${subjectToDelete?.name ?? ''}" beserta seluruh skor dan deskripsinya? Daftar siswa tetap dipertahankan.`}
        confirmLabel="Hapus Mapel"
        cancelLabel="Batal"
        danger
        onConfirm={handleConfirmDeleteSubject}
        onCancel={() => setSubjectToDelete(null)}
      />

      {/* Confirm Apply Grade Level Preset Modal */}
      <ConfirmModal
        open={Boolean(pendingGradePreset)}
        title={`Terapkan Struktur ${pendingGradePreset ? GRADE_LEVEL_PRESETS[pendingGradePreset.gradeLevel].classPhase : ''}`}
        message={
          pendingGradePreset?.withSampleScores
            ? `Susunan mata pelajaran dan Kelompok TP akan diperbarui sesuai ${GRADE_LEVEL_PRESETS[pendingGradePreset.gradeLevel].classPhase} beserta contoh nilai simulasi. Daftar siswa tetap dipertahankan.`
            : `Susunan mata pelajaran dan Kelompok TP akan diperbarui sesuai ${pendingGradePreset ? GRADE_LEVEL_PRESETS[pendingGradePreset.gradeLevel].classPhase : ''}. Daftar siswa tetap dipertahankan dan kolom nilai baru siap diisi.`
        }
        confirmLabel="Terapkan Jenjang"
        cancelLabel="Batal"
        onConfirm={handleConfirmApplyGradePreset}
        onCancel={() => setPendingGradePreset(null)}
      />

      {/* Confirm Reset Sample Data Modal */}
      <ConfirmModal
        open={resetConfirmOpen}
        title="Reset ke Data Contoh Bawaan"
        message="Seluruh perubahan nilai, daftar siswa, dan pengaturan di semua kelas (Kelas 1–6) akan dikembalikan ke data contoh awal SD Negeri Pinto Rimba."
        confirmLabel="Ya, Reset Data"
        cancelLabel="Batal"
        danger
        onConfirm={handleConfirmResetDefault}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
