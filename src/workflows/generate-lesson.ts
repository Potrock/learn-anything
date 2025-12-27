import { streamText, Output, gateway } from "ai";
import { getWritable } from "workflow";
import { db, curricula } from "@/db";
import { eq } from "drizzle-orm";
import { lessonContentSchema, type LessonContent, type PreviousLessonContext } from "@/lib/ai/schemas";
import { LESSON_SYSTEM_PROMPT, LESSON_USER_PROMPT } from "@/lib/ai/prompts";
import type { Module } from "@/db/schema";

// Event types streamed to client
export type LessonEvent =
  | { type: "partial"; content: Partial<LessonContent> }
  | { type: "complete" };

// Result type for the workflow
export interface LessonWorkflowResult {
  content: LessonContent;
}

// Input for the workflow
export interface LessonWorkflowInput {
  curriculumId: string;
  lessonId: string;
  curriculumTitle: string;
  moduleTitle: string;
  lessonTitle: string;
  previousLessons: PreviousLessonContext[];
}

// Step that generates lesson content with streaming
async function generateAndStreamLessonStep(input: LessonWorkflowInput) {
  "use step";

  const writable = getWritable<LessonEvent>();
  const writer = writable.getWriter();

  const result = streamText({
    model: gateway("anthropic/claude-sonnet-4.5"),
    output: Output.object({ schema: lessonContentSchema }),
    system: LESSON_SYSTEM_PROMPT,
    prompt: LESSON_USER_PROMPT(
      input.curriculumTitle,
      [input.moduleTitle],
      input.lessonTitle,
      input.previousLessons
    ),
  });

  // Stream partial objects to client
  for await (const partial of result.partialOutputStream) {
    await writer.write({ type: "partial", content: partial as Partial<LessonContent> });
  }

  writer.releaseLock();

  // Get final object and validate
  const output = await result.output;
  const parsed = lessonContentSchema.safeParse(output);
  if (!parsed.success) {
    throw new Error(`Invalid lesson content: ${parsed.error.message}`);
  }
  return parsed.data;
}

// Step that updates the lesson with generated content and quiz
async function updateLessonStep(
  curriculumId: string,
  lessonId: string,
  content: LessonContent
) {
  "use step";

  const [curriculum] = await db
    .select({ modules: curricula.modules })
    .from(curricula)
    .where(eq(curricula.id, curriculumId))
    .limit(1);

  if (!curriculum) {
    throw new Error("Curriculum not found");
  }

  const modules = curriculum.modules as Module[];
  const updatedModules = modules.map((mod) => ({
    ...mod,
    lessons: mod.lessons.map((lesson) => {
      if (lesson.id === lessonId) {
        return {
          ...lesson,
          content: JSON.stringify({ blocks: content.blocks }),
          quiz: content.quiz,
          status: "complete" as const,
          runId: null,
        };
      }
      return lesson;
    }),
  }));

  await db
    .update(curricula)
    .set({ modules: updatedModules })
    .where(eq(curricula.id, curriculumId));
}

// Step that emits completion and closes stream
async function emitCompleteStep() {
  "use step";

  const writable = getWritable<LessonEvent>();
  const writer = writable.getWriter();
  await writer.write({ type: "complete" });
  writer.releaseLock();
  await writable.close();
}

// Main workflow - receives all necessary input
// Note: runId is set by the API route before starting, so we don't need to mark as generating here
export async function generateLessonWorkflow(
  input: LessonWorkflowInput
): Promise<LessonWorkflowResult> {
  "use workflow";

  // Generate lesson content with streaming
  const content = await generateAndStreamLessonStep(input);

  // Update lesson with final content
  await updateLessonStep(input.curriculumId, input.lessonId, content);

  // Send completion event and close stream
  await emitCompleteStep();

  return { content };
}
