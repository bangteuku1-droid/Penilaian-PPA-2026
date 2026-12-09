import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type {
  SubjectAdjustmentConfig,
  TopicGroup,
  TopicScoreEntry,
} from '../types/assessment.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const schoolProfiles = pgTable('school_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  schoolName: text('school_name').notNull(),
  npsn: text('npsn').notNull(),
  gradeLevel: text('grade_level').notNull(),
  classPhase: text('class_phase').notNull(),
  academicYearSemester: text('academic_year_semester').notNull(),
  teacherName: text('teacher_name').notNull(),
  teacherNip: text('teacher_nip').notNull(),
  principalName: text('principal_name').notNull(),
  principalNip: text('principal_nip').notNull(),
  globalKktp: integer('global_kktp').notNull(),
  weightLingkupMateri: integer('weight_lingkup_materi').notNull(),
  weightSas: integer('weight_sas').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const classWorkspaces = pgTable('class_workspaces', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  gradeLevel: text('grade_level').notNull(),
  classPhase: text('class_phase').notNull(),
  markdownNotes: text('markdown_notes').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const students = pgTable('students', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  clientId: text('client_id').notNull(),
  gradeLevel: text('grade_level').notNull(),
  nisn: text('nisn').notNull(),
  name: text('name').notNull(),
  generalFormativeNote: text('general_formative_note').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const subjects = pgTable('subjects', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  clientId: text('client_id').notNull(),
  gradeLevel: text('grade_level').notNull(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  customKktp: integer('custom_kktp'),
  topicGroups: jsonb('topic_groups').$type<TopicGroup[]>().notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const studentRecords = pgTable('student_records', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  gradeLevel: text('grade_level').notNull(),
  studentClientId: text('student_client_id').notNull(),
  subjectClientId: text('subject_client_id').notNull(),
  topicScores: jsonb('topic_scores')
    .$type<Record<string, TopicScoreEntry>>()
    .notNull(),
  sasScore: integer('sas_score'),
  formativeNote: text('formative_note').notNull().default(''),
  reportDescription: text('report_description').notNull().default(''),
  isCustomDescription: boolean('is_custom_description').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const subjectAdjustments = pgTable('subject_adjustments', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  gradeLevel: text('grade_level').notNull(),
  subjectClientId: text('subject_client_id').notNull(),
  config: jsonb('config').$type<SubjectAdjustmentConfig>().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  schoolProfile: one(schoolProfiles, {
    fields: [users.id],
    references: [schoolProfiles.userId],
  }),
  classWorkspaces: many(classWorkspaces),
  students: many(students),
  subjects: many(subjects),
  studentRecords: many(studentRecords),
  subjectAdjustments: many(subjectAdjustments),
}));
