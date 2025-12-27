import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db, userProgress, curricula, users } from "@/db";
import { eq, and, sql } from "drizzle-orm";
import { saveProgressRequestSchema } from "@/lib/ai/schemas";
import { invalidateUserProgress, invalidateCurriculum } from "@/lib/cache";

export async function POST(req: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = saveProgressRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { curriculumId, lessonId, score } = parsed.data;

  // Ensure user exists in our database
  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!existingUser) {
    // Create user record
    await db.insert(users).values({
      id: userId,
      email: "", // We'll get this from Clerk if needed
    });
  }

  // Check if progress exists
  const [existingProgress] = await db
    .select()
    .from(userProgress)
    .where(
      and(
        eq(userProgress.userId, userId),
        eq(userProgress.curriculumId, curriculumId)
      )
    )
    .limit(1);

  if (existingProgress) {
    // Update existing progress
    const completedLessons = existingProgress.completedLessons || [];
    if (!completedLessons.includes(lessonId)) {
      completedLessons.push(lessonId);
    }

    const quizScores = existingProgress.quizScores || {};
    if (score !== undefined) {
      quizScores[lessonId] = {
        score,
        completedAt: new Date().toISOString(),
      };
    }

    await db
      .update(userProgress)
      .set({
        completedLessons,
        quizScores,
        lastAccessedAt: new Date(),
      })
      .where(eq(userProgress.id, existingProgress.id));
  } else {
    // Create new progress record
    const quizScores: Record<string, { score: number; completedAt: string }> = {};
    if (score !== undefined) {
      quizScores[lessonId] = {
        score,
        completedAt: new Date().toISOString(),
      };
    }

    await db.insert(userProgress).values({
      userId,
      curriculumId,
      completedLessons: [lessonId],
      quizScores,
    });

    // Increment enrollment count
    await db
      .update(curricula)
      .set({
        enrollmentCount: sql`${curricula.enrollmentCount} + 1`,
      })
      .where(eq(curricula.id, curriculumId));

    // Invalidate curriculum cache (enrollment count changed)
    invalidateCurriculum(curriculumId);
  }

  // Invalidate user progress cache
  invalidateUserProgress(userId, curriculumId);

  return NextResponse.json({ success: true });
}

export async function GET(req: Request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const curriculumId = url.searchParams.get("curriculumId");

  if (curriculumId) {
    // Get progress for specific curriculum
    const [progress] = await db
      .select()
      .from(userProgress)
      .where(
        and(
          eq(userProgress.userId, userId),
          eq(userProgress.curriculumId, curriculumId)
        )
      )
      .limit(1);

    return NextResponse.json(progress || null);
  }

  // Get all user progress (for dashboard)
  const progress = await db
    .select({
      progress: userProgress,
      curriculum: {
        id: curricula.id,
        title: curricula.title,
        description: curricula.description,
        difficulty: curricula.difficulty,
        estimatedMinutes: curricula.estimatedMinutes,
        modules: curricula.modules,
      },
    })
    .from(userProgress)
    .innerJoin(curricula, eq(userProgress.curriculumId, curricula.id))
    .where(eq(userProgress.userId, userId))
    .orderBy(sql`${userProgress.lastAccessedAt} DESC`);

  return NextResponse.json(progress);
}
