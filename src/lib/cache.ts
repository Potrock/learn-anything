import { unstable_cache } from "next/cache";
import { revalidatePath } from "next/cache";
import { db, curricula, userProgress } from "@/db";
import { eq, and, sql } from "drizzle-orm";

/**
 * Get a curriculum by ID with caching
 * Cached for 1 hour, revalidated on-demand
 */
export const getCurriculumById = unstable_cache(
  async (id: string) => {
    const [curriculum] = await db
      .select()
      .from(curricula)
      .where(eq(curricula.id, id))
      .limit(1);

    return curriculum || null;
  },
  ["curriculum-by-id"],
  {
    revalidate: 3600, // 1 hour
  }
);

/**
 * Get recent/popular curricula for homepage
 * Cached for 5 minutes
 */
export const getPopularCurricula = unstable_cache(
  async (limit = 10) => {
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
      .where(eq(curricula.status, "complete"))
      .orderBy(sql`${curricula.enrollmentCount} DESC`)
      .limit(limit);

    return results;
  },
  ["popular-curricula"],
  {
    revalidate: 300, // 5 minutes
  }
);

/**
 * Get user progress for a specific curriculum
 * Cached for 1 minute
 */
export const getUserProgress = unstable_cache(
  async (userId: string, curriculumId: string) => {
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

    return progress || null;
  },
  ["user-progress"],
  {
    revalidate: 60, // 1 minute
  }
);

/**
 * Get all enrollments for a user (dashboard)
 * Cached for 1 minute
 */
export const getUserEnrollments = unstable_cache(
  async (userId: string) => {
    const enrollments = await db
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

    return enrollments;
  },
  ["user-enrollments"],
  {
    revalidate: 60, // 1 minute
  }
);

/**
 * Invalidate curriculum cache when updated
 */
export function invalidateCurriculum(id: string) {
  revalidatePath(`/curriculum/${id}`);
}

/**
 * Invalidate user progress cache
 */
export function invalidateUserProgress(userId: string, curriculumId: string) {
  revalidatePath("/dashboard");
  revalidatePath(`/curriculum/${curriculumId}`);
}

/**
 * Invalidate all curricula cache (for new curriculum creation)
 */
export function invalidateCurriculaCache() {
  revalidatePath("/");
}
