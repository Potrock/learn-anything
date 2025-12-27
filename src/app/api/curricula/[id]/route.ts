import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db, curricula } from "@/db";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { invalidateCurriculum } from "@/lib/cache";
import type { Module } from "@/db/schema";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// Schema for curriculum updates
const updateCurriculumSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  tags: z.array(z.string()).optional(),
  modules: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        description: z.string(),
        order: z.number(),
        lessons: z.array(
          z.object({
            id: z.string(),
            title: z.string(),
            order: z.number(),
            estimatedMinutes: z.number(),
            content: z.string().nullable(),
            quiz: z
              .object({
                questions: z.array(
                  z.object({
                    id: z.string(),
                    question: z.string(),
                    options: z.array(z.string()),
                    correctIndex: z.number(),
                  })
                ),
              })
              .nullable(),
            status: z.enum(["pending", "generating", "complete", "failed"]),
            runId: z.string().nullable(),
          })
        ),
      })
    )
    .optional(),
});

export async function PATCH(req: Request, { params }: RouteParams) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = updateCurriculumSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [curriculum] = await db
    .select()
    .from(curricula)
    .where(eq(curricula.id, id))
    .limit(1);

  if (!curriculum) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Verify ownership
  if (curriculum.createdBy !== userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { title, description, difficulty, tags, modules } = parsed.data;

  // Build update object with only provided fields
  const updates: Partial<typeof curricula.$inferInsert> = {};
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (difficulty !== undefined) updates.difficulty = difficulty;
  if (tags !== undefined) updates.tags = tags;
  if (modules !== undefined) {
    updates.modules = modules as Module[];
    // Recalculate estimated time based on lessons
    updates.estimatedMinutes = modules.reduce(
      (total, mod) =>
        total + mod.lessons.reduce((sum, lesson) => sum + lesson.estimatedMinutes, 0),
      0
    );
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No updates provided" }, { status: 400 });
  }

  await db.update(curricula).set(updates).where(eq(curricula.id, id));

  // Invalidate cache
  invalidateCurriculum(id);

  return NextResponse.json({ success: true });
}

export async function GET(req: Request, { params }: RouteParams) {
  const { id } = await params;

  const [curriculum] = await db
    .select()
    .from(curricula)
    .where(eq(curricula.id, id))
    .limit(1);

  if (!curriculum) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(curriculum);
}
