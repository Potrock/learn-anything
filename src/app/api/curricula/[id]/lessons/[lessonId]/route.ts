import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db, curricula } from "@/db";
import { eq } from "drizzle-orm";
import type { Module } from "@/db/schema";
import { updateLessonRequestSchema } from "@/lib/ai/schemas";
import { invalidateCurriculum } from "@/lib/cache";

interface RouteParams {
  params: Promise<{ id: string; lessonId: string }>;
}

export async function PATCH(req: Request, { params }: RouteParams) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, lessonId } = await params;
  const body = await req.json();
  const parsed = updateLessonRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { content, quiz } = parsed.data;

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

  const modules = curriculum.modules as Module[];

  // Find and update the lesson
  let found = false;
  for (const mod of modules) {
    for (const lesson of mod.lessons) {
      if (lesson.id === lessonId) {
        if (content !== undefined) lesson.content = content;
        if (quiz !== undefined) lesson.quiz = quiz;
        found = true;
        break;
      }
    }
    if (found) break;
  }

  if (!found) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  // Update the curriculum with the modified modules
  await db
    .update(curricula)
    .set({ modules })
    .where(eq(curricula.id, id));

  // Invalidate cache
  invalidateCurriculum(id);

  return NextResponse.json({ success: true });
}
