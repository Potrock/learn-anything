import { getRun } from "workflow/api";
import { eq } from "drizzle-orm";
import { db, curricula } from "@/db";
import type { LessonWorkflowResult, LessonEvent } from "@/workflows/generate-lesson";
import type { Module } from "@/db/schema";

interface RouteParams {
  params: Promise<{ curriculumId: string; lessonId: string }>;
}

export async function GET(req: Request, { params }: RouteParams) {
  const { curriculumId, lessonId } = await params;
  const url = new URL(req.url);
  const startIndex = parseInt(url.searchParams.get("startIndex") || "0", 10);

  try {
    // Look up the curriculum to find the lesson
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

    if (lesson.status === "complete") {
      return Response.json({ error: "Lesson already complete" }, { status: 400 });
    }

    if (!lesson.runId) {
      return Response.json({ error: "No active workflow" }, { status: 400 });
    }

    const run = getRun<LessonWorkflowResult>(lesson.runId);
    const readable = run.getReadable({ startIndex });

    // Transform the object stream to newline-delimited JSON
    const encoder = new TextEncoder();
    const jsonStream = new ReadableStream({
      async start(controller) {
        const reader = readable.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const jsonLine = `${JSON.stringify(value)}\n`;
            controller.enqueue(encoder.encode(jsonLine));
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        } finally {
          reader.releaseLock();
        }
      },
    });

    return new Response(jsonStream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Lesson stream error:", error);
    return Response.json(
      { error: "Failed to connect to workflow" },
      { status: 500 }
    );
  }
}
