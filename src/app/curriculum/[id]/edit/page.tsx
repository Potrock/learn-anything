import { notFound, redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { db, curricula } from "@/db";
import { eq } from "drizzle-orm";
import { CurriculumEditor } from "@/components/editor/CurriculumEditor";
import type { Module } from "@/db/schema";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCurriculumPage({ params }: PageProps) {
  const { id } = await params;
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  const [curriculum] = await db
    .select()
    .from(curricula)
    .where(eq(curricula.id, id))
    .limit(1);

  if (!curriculum) {
    notFound();
  }

  // Only the creator can edit
  if (curriculum.createdBy !== userId) {
    redirect(`/curriculum/${id}`);
  }

  // Can't edit while generating
  if (curriculum.status === "generating") {
    redirect(`/curriculum/${id}`);
  }

  return (
    <main className="min-h-screen">
      <CurriculumEditor
        curriculum={{
          id: curriculum.id,
          title: curriculum.title,
          description: curriculum.description,
          difficulty: curriculum.difficulty,
          tags: curriculum.tags,
          modules: curriculum.modules as Module[],
        }}
      />
    </main>
  );
}
