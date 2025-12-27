import { streamText, Output, gateway } from "ai";
import { getWritable } from "workflow";
import { db, curricula } from "@/db";
import { eq } from "drizzle-orm";
import { curriculumSchema, type CurriculumOutput } from "@/lib/ai/schemas";
import {
  CURRICULUM_SYSTEM_PROMPT,
  CURRICULUM_USER_PROMPT,
} from "@/lib/ai/prompts";
import type { Module } from "@/db/schema";

// Event types streamed to client
export type CurriculumEvent =
  | { type: "partial"; curriculum: Partial<CurriculumOutput> }
  | { type: "complete" };

// Result type for the workflow
export interface CurriculumWorkflowResult {
  curriculum: CurriculumOutput;
}

// Step that generates curriculum with streaming to client
async function generateAndStreamCurriculumStep(topic: string) {
  "use step";

  const writable = getWritable<CurriculumEvent>();
  const writer = writable.getWriter();

  const result = streamText({
    model: gateway("anthropic/claude-sonnet-4.5"),
    output: Output.object({ schema: curriculumSchema }),
    system: CURRICULUM_SYSTEM_PROMPT,
    prompt: CURRICULUM_USER_PROMPT(topic),
  });

  // Stream partial objects to client
  for await (const partial of result.partialOutputStream) {
    await writer.write({ type: "partial", curriculum: partial as Partial<CurriculumOutput> });
  }

  writer.releaseLock();

  // Get final object and validate
  const output = await result.output;
  const parsed = curriculumSchema.safeParse(output);
  if (!parsed.success) {
    throw new Error(`Invalid curriculum output: ${parsed.error.message}`);
  }
  return parsed.data;
}

// Step that updates the curriculum with generated content
async function updateCurriculumStep(
  curriculumId: string,
  curriculum: CurriculumOutput
) {
  "use step";

  // Add status and runId to each lesson
  const modulesWithStatus: Module[] = curriculum.modules.map((mod, modIndex) => ({
    id: mod.id || crypto.randomUUID(),
    title: mod.title,
    description: mod.description,
    order: modIndex,
    lessons: mod.lessons.map((lesson, lessonIndex) => ({
      id: lesson.id || crypto.randomUUID(),
      title: lesson.title,
      order: lessonIndex,
      estimatedMinutes: lesson.estimatedMinutes,
      content: null,
      quiz: null,
      status: "pending" as const,
      runId: null,
    })),
  }));

  await db
    .update(curricula)
    .set({
      title: curriculum.title,
      description: curriculum.description,
      difficulty: curriculum.difficulty,
      estimatedMinutes: curriculum.estimatedMinutes,
      tags: curriculum.tags,
      modules: modulesWithStatus,
      status: "complete",
      runId: null,
    })
    .where(eq(curricula.id, curriculumId));
}

// Step that emits completion and closes stream
async function emitCompleteStep() {
  "use step";

  const writable = getWritable<CurriculumEvent>();
  const writer = writable.getWriter();
  await writer.write({ type: "complete" });
  writer.releaseLock();
  await writable.close();
}

// Workflow receives curriculumId - the row is created by the API route before starting
export async function generateCurriculumWorkflow(
  curriculumId: string,
  topic: string
): Promise<CurriculumWorkflowResult> {
  "use workflow";

  // Generate curriculum with streaming partial updates
  const curriculum = await generateAndStreamCurriculumStep(topic);

  // Update curriculum with final content
  await updateCurriculumStep(curriculumId, curriculum);

  // Send completion event and close stream
  await emitCompleteStep();

  return {
    curriculum,
  };
}
