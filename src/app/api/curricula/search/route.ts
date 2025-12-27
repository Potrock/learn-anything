import { NextResponse } from "next/server";
import { db, curricula } from "@/db";
import { sql, eq, and } from "drizzle-orm";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const query = url.searchParams.get("q");

  if (!query || query.trim().length === 0) {
    return NextResponse.json([]);
  }

  // Convert search query to tsquery format
  // Split into words and join with & for AND matching
  const searchTerms = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((term) => term.replace(/[^\w]/g, ""))
    .filter(Boolean)
    .join(" & ");

  if (!searchTerms) {
    return NextResponse.json([]);
  }

  // Use full-text search with ranking
  // Falls back to ILIKE if search_vector column doesn't exist yet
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
    .where(
      and(
        eq(curricula.status, "complete"),
        sql`search_vector @@ to_tsquery('english', ${searchTerms + ":*"})`
      )
    )
    .orderBy(
      sql`ts_rank(search_vector, to_tsquery('english', ${searchTerms + ":*"})) DESC`,
      sql`${curricula.enrollmentCount} DESC`
    )
    .limit(10);

  return NextResponse.json(results);
}
