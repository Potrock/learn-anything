import { start } from "workflow/api";
import { eq } from "drizzle-orm";
import { db, curricula } from "@/db";
import { generateLessonWorkflow, type LessonWorkflowInput } from "@/workflows/generate-lesson";
import type { Module } from "@/db/schema";

export async function POST(req: Request) {
  const body = await req.json();
  const { curriculumId, lessonId, curriculumTitle, moduleTitle, lessonTitle, previousLessons } = body;

  // Verify the lesson exists and is pending
  const [curriculum] = await db
    .select({ modules: curricula.modules })
    .from(curricula)
    .where(eq(curricula.id, curriculumId))
    .limit(1);

  if (!curriculum) {
    return Response.json({ error: "Curriculum not found" }, { status: 404 });
  }

  const modules = curriculum.modules as Module[];
  let lesson = null;
  for (const mod of modules) {
    for (const les of mod.lessons) {
      if (les.id === lessonId) {
        lesson = les;
        break;
      }
    }
    if (lesson) break;
  }

  if (!lesson) {
    return Response.json({ error: "Lesson not found" }, { status: 404 });
  }

  // If already generating, return the existing runId
  if (lesson.status === "generating" && lesson.runId) {
    return Response.json({ runId: lesson.runId, status: "generating" });
  }

  // If already complete, no need to generate
  if (lesson.status === "complete") {
    return Response.json({ status: "complete" });
  }

  // Start the workflow
  const input: LessonWorkflowInput = {
    curriculumId,
    lessonId,
    curriculumTitle,
    moduleTitle,
    lessonTitle,
    previousLessons: previousLessons || [],
  };

  const run = await start(generateLessonWorkflow, [input]);

  // Update lesson with runId (the workflow will also do this, but we do it here for immediate access)
  const updatedModules = modules.map((mod) => ({
    ...mod,
    lessons: mod.lessons.map((les) => {
      if (les.id === lessonId) {
        return { ...les, status: "generating" as const, runId: run.runId };
      }
      return les;
    }),
  }));

  await db
    .update(curricula)
    .set({ modules: updatedModules })
    .where(eq(curricula.id, curriculumId));

  return Response.json({ runId: run.runId, status: "generating" });
}
