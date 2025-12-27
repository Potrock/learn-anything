import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db, curricula } from "@/db";
import { eq } from "drizzle-orm";
import { curriculumSchema } from "@/lib/ai/schemas";
import { invalidateCurriculaCache } from "@/lib/cache";

export async function POST(req: Request) {
  const { userId } = await auth();
  const body = await req.json();
  const parsed = curriculumSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  const [curriculum] = await db
    .insert(curricula)
    .values({
      title: data.title,
      description: data.description,
      difficulty: data.difficulty,
      estimatedMinutes: data.estimatedMinutes,
      tags: data.tags,
      createdBy: userId,
      modules: data.modules,
      enrollmentCount: 0,
    })
    .returning({ id: curricula.id });

  // Invalidate curricula list cache
  invalidateCurriculaCache();

  return NextResponse.json({ id: curriculum.id });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");

  if (!id) {
    // Return recent curricula
    const results = await db
      .select({
        id: curricula.id,
        title: curricula.title,
        description: curricula.description,
        difficulty: curricula.difficulty,
        estimatedMinutes: curricula.estimatedMinutes,
        enrollmentCount: curricula.enrollmentCount,
      })
      .from(curricula)
      .limit(10);

    return NextResponse.json(results);
  }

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
