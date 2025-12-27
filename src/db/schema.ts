import {
  pgTable,
  text,
  timestamp,
  integer,
  jsonb,
  index,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Enums
export const difficultyEnum = pgEnum("difficulty", [
  "beginner",
  "intermediate",
  "advanced",
]);

export const curriculumStatusEnum = pgEnum("curriculum_status", [
  "generating",
  "complete",
  "failed",
]);

export const lessonStatusEnum = pgEnum("lesson_status", [
  "pending",
  "generating",
  "complete",
  "failed",
]);

// Types for JSONB fields
export type Quiz = {
  questions: {
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
  }[];
};

export type Lesson = {
  id: string;
  title: string;
  order: number;
  estimatedMinutes: number;
  content: string | null;
  quiz: Quiz | null;
  status: "pending" | "generating" | "complete" | "failed";
  runId: string | null;
};

export type Module = {
  id: string;
  title: string;
  description: string;
  order: number;
  lessons: Lesson[];
};

export type QuizScore = {
  score: number;
  completedAt: string;
};

// Tables
export const users = pgTable("users", {
  id: text("id").primaryKey(), // Clerk user ID
  email: text("email").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const curricula = pgTable(
  "curricula",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    title: text("title").notNull(),
    description: text("description").notNull(),
    difficulty: difficultyEnum("difficulty").notNull(),
    estimatedMinutes: integer("estimated_minutes").notNull(),
    tags: text("tags").array().notNull().default([]),
    createdBy: text("created_by").references(() => users.id),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    enrollmentCount: integer("enrollment_count").notNull().default(0),
    modules: jsonb("modules").$type<Module[]>().notNull().default([]),
    status: curriculumStatusEnum("status").notNull().default("generating"),
    runId: text("run_id"),
  },
  (table) => [
    index("curricula_title_idx").on(table.title),
    index("curricula_created_by_idx").on(table.createdBy),
  ]
);

export const userProgress = pgTable(
  "user_progress",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .references(() => users.id)
      .notNull(),
    curriculumId: text("curriculum_id")
      .references(() => curricula.id, { onDelete: "cascade" })
      .notNull(),
    enrolledAt: timestamp("enrolled_at").defaultNow().notNull(),
    lastAccessedAt: timestamp("last_accessed_at").defaultNow().notNull(),
    completedLessons: text("completed_lessons").array().notNull().default([]),
    quizScores: jsonb("quiz_scores")
      .$type<Record<string, QuizScore>>()
      .notNull()
      .default({}),
  },
  (table) => [
    index("user_progress_user_idx").on(table.userId),
    index("user_progress_curriculum_idx").on(table.curriculumId),
  ]
);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  curricula: many(curricula),
  progress: many(userProgress),
}));

export const curriculaRelations = relations(curricula, ({ one, many }) => ({
  creator: one(users, {
    fields: [curricula.createdBy],
    references: [users.id],
  }),
  enrollments: many(userProgress),
}));

export const userProgressRelations = relations(userProgress, ({ one }) => ({
  user: one(users, {
    fields: [userProgress.userId],
    references: [users.id],
  }),
  curriculum: one(curricula, {
    fields: [userProgress.curriculumId],
    references: [curricula.id],
  }),
}));
