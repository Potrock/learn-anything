import { getRun } from "workflow/api";
import { eq } from "drizzle-orm";
import { db, curricula } from "@/db";
import type { CurriculumWorkflowResult, CurriculumEvent } from "@/workflows/generate-curriculum";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: Request, { params }: RouteParams) {
  const { id } = await params;
  const url = new URL(req.url);
  const startIndex = parseInt(url.searchParams.get("startIndex") || "0", 10);

  try {
    // Look up the curriculum to get the runId
    const [curriculum] = await db
      .select({ runId: curricula.runId, status: curricula.status })
      .from(curricula)
      .where(eq(curricula.id, id))
      .limit(1);

    if (!curriculum) {
      return Response.json({ error: "Curriculum not found" }, { status: 404 });
    }

    if (curriculum.status === "complete") {
      return Response.json({ error: "Curriculum already complete" }, { status: 400 });
    }

    if (!curriculum.runId) {
      return Response.json({ error: "No active workflow" }, { status: 400 });
    }

    const run = getRun<CurriculumWorkflowResult>(curriculum.runId);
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
    console.error("Workflow stream error:", error);
    return Response.json(
      { error: "Failed to connect to workflow" },
      { status: 500 }
    );
  }
}
