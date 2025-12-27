import { start } from "workflow/api";
import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, curricula } from "@/db";
import { generateCurriculumWorkflow } from "@/workflows/generate-curriculum";
import { generateCurriculumRequestSchema } from "@/lib/ai/schemas";

export async function POST(req: Request) {
  const { userId } = await auth();

  const body = await req.json();
  const parsed = generateCurriculumRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { topic } = parsed.data;

  // Create curriculum row first with generating status
  const [created] = await db
    .insert(curricula)
    .values({
      title: topic,
      description: `Generating curriculum for "${topic}"...`,
      difficulty: "beginner",
      estimatedMinutes: 0,
      tags: [],
      createdBy: userId,
      modules: [],
      status: "generating",
      runId: null, // Will be set after starting workflow
      enrollmentCount: 0,
    })
    .returning({ id: curricula.id });

  // Start the workflow with the curriculum ID
  const run = await start(generateCurriculumWorkflow, [created.id, topic]);

  // Update curriculum with the runId
  await db
    .update(curricula)
    .set({ runId: run.runId })
    .where(eq(curricula.id, created.id));

  return Response.json({ id: created.id });
}
