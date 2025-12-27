import { z } from "zod";

// ============================================
// Request body schemas for API routes
// ============================================

export const previousLessonContextSchema = z.object({
  title: z.string(),
  summaryPoints: z.array(z.string()).optional(),
});

export const generateLessonRequestSchema = z.object({
  curriculumTitle: z.string(),
  moduleTitles: z.array(z.string()),
  lessonTitle: z.string(),
  previousLessons: z.array(previousLessonContextSchema),
});

export const generateCurriculumRequestSchema = z.object({
  topic: z.string().min(1),
});

export const generateQuizRequestSchema = z.object({
  lessonTitle: z.string(),
  lessonContent: z.string(),
});

export const updateLessonRequestSchema = z.object({
  content: z.string().optional(),
  quiz: z.object({
    questions: z.array(z.object({
      id: z.string(),
      question: z.string(),
      options: z.array(z.string()),
      correctIndex: z.number(),
    })),
  }).optional(),
});

export const saveProgressRequestSchema = z.object({
  curriculumId: z.string(),
  lessonId: z.string(),
  score: z.number().optional(),
});

export type PreviousLessonContext = z.infer<typeof previousLessonContextSchema>;
export type GenerateLessonRequest = z.infer<typeof generateLessonRequestSchema>;
export type GenerateCurriculumRequest = z.infer<typeof generateCurriculumRequestSchema>;
export type GenerateQuizRequest = z.infer<typeof generateQuizRequestSchema>;
export type UpdateLessonRequest = z.infer<typeof updateLessonRequestSchema>;
export type SaveProgressRequest = z.infer<typeof saveProgressRequestSchema>;

// ============================================
// Lesson content block types
export const textBlockSchema = z.object({
  type: z.literal("text"),
  content: z.string().describe("Markdown text content, keep concise (2-3 paragraphs max)"),
});

export const conceptBlockSchema = z.object({
  type: z.literal("concept"),
  title: z.string().describe("Short title for the concept"),
  content: z.string().describe("Clear explanation of the key concept"),
});

export const exampleBlockSchema = z.object({
  type: z.literal("example"),
  title: z.string().describe("What this example demonstrates"),
  content: z.string().describe("The example with code or scenario in markdown"),
});

export const diagramBlockSchema = z.object({
  type: z.literal("diagram"),
  title: z.string().describe("What the diagram shows"),
  mermaid: z.string().describe("Valid Mermaid.js diagram code (flowchart, sequence, etc)"),
});

export const tableBlockSchema = z.object({
  type: z.literal("table"),
  title: z.string().describe("What is being compared"),
  headers: z.array(z.string()),
  rows: z.array(z.array(z.string())),
});

export const flashcardBlockSchema = z.object({
  type: z.literal("flashcard"),
  front: z.string().describe("Question or term"),
  back: z.string().describe("Answer or definition"),
});

export const summaryBlockSchema = z.object({
  type: z.literal("summary"),
  points: z.array(z.string()).describe("3-5 key takeaways from the lesson"),
});

export const lessonBlockSchema = z.discriminatedUnion("type", [
  textBlockSchema,
  conceptBlockSchema,
  exampleBlockSchema,
  diagramBlockSchema,
  tableBlockSchema,
  flashcardBlockSchema,
  summaryBlockSchema,
]);

export const quizQuestionSchema = z.object({
  id: z.string().describe("Unique question ID (q1, q2, etc.)"),
  question: z.string().describe("The question text"),
  options: z.array(z.string()).length(4).describe("Exactly 4 answer options"),
  correctIndex: z.number().min(0).max(3).describe("Index of the correct answer (0-3)"),
});

export const lessonContentSchema = z.object({
  blocks: z.array(lessonBlockSchema).describe("Array of content blocks that make up the lesson"),
  quiz: z.object({
    questions: z.array(quizQuestionSchema).min(3).max(5).describe("3-5 quiz questions testing lesson comprehension"),
  }).describe("Quiz questions for this lesson"),
});

export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type LessonBlock = z.infer<typeof lessonBlockSchema>;
export type LessonContent = z.infer<typeof lessonContentSchema>;

// Utility to convert blocks to plain text for quiz generation
export function blocksToText(content: LessonContent): string {
  return content.blocks.map(block => {
    switch (block.type) {
      case "text":
        return block.content;
      case "concept":
        return `**${block.title}**: ${block.content}`;
      case "example":
        return `Example - ${block.title}:\n${block.content}`;
      case "diagram":
        return `[Diagram: ${block.title}]`;
      case "table":
        return `Table: ${block.title}\n${block.headers.join(" | ")}\n${block.rows.map(r => r.join(" | ")).join("\n")}`;
      case "flashcard":
        return `Q: ${block.front}\nA: ${block.back}`;
      case "summary":
        return `Key Takeaways:\n${block.points.map(p => `- ${p}`).join("\n")}`;
      default:
        return "";
    }
  }).join("\n\n");
}

export const lessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  order: z.number(),
  estimatedMinutes: z.number(),
  content: z.string().nullable(),
  quiz: z.object({
    questions: z.array(z.object({
      id: z.string(),
      question: z.string(),
      options: z.array(z.string()),
      correctIndex: z.number(),
    })),
  }).nullable(),
  status: z.enum(["pending", "generating", "complete", "failed"]).default("pending"),
  runId: z.string().nullable().default(null),
});

export const moduleSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  order: z.number(),
  lessons: z.array(lessonSchema),
});

export const curriculumSchema = z.object({
  title: z.string(),
  description: z.string(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  estimatedMinutes: z.number(),
  tags: z.array(z.string()),
  modules: z.array(moduleSchema),
});

export const quizSchema = z.object({
  questions: z.array(z.object({
    id: z.string(),
    question: z.string(),
    options: z.array(z.string()),
    correctIndex: z.number(),
  })),
});

export type CurriculumOutput = z.infer<typeof curriculumSchema>;
export type ModuleOutput = z.infer<typeof moduleSchema>;
export type LessonOutput = z.infer<typeof lessonSchema>;
export type QuizOutput = z.infer<typeof quizSchema>;
