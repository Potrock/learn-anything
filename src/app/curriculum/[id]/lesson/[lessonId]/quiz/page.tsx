import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { db, curricula } from "@/db";
import { eq } from "drizzle-orm";
import { QuizView } from "@/components/QuizView";
import { ArrowLeft } from "lucide-react";
import type { Module, Lesson } from "@/db/schema";

interface PageProps {
  params: Promise<{ id: string; lessonId: string }>;
}

export default async function QuizPage({ params }: PageProps) {
  const { id, lessonId } = await params;

  const [curriculum] = await db
    .select()
    .from(curricula)
    .where(eq(curricula.id, id))
    .limit(1);

  if (!curriculum) {
    notFound();
  }

  const modules = curriculum.modules as Module[];

  // Find the lesson
  let currentLesson: Lesson | null = null;

  for (const mod of modules) {
    for (const lesson of mod.lessons) {
      if (lesson.id === lessonId) {
        currentLesson = lesson;
        break;
      }
    }
    if (currentLesson) break;
  }

  if (!currentLesson) {
    notFound();
  }

  // If no content or quiz yet, redirect to lesson page first
  if (!currentLesson.content || !currentLesson.quiz) {
    redirect(`/curriculum/${id}/lesson/${lessonId}`);
  }

  return (
    <main className="min-h-screen px-6 py-12 md:px-16">
      <div className="max-w-[680px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link
            href={`/curriculum/${id}/lesson/${lessonId}`}
            className="inline-flex items-center gap-2 text-text-secondary hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Back to lesson</span>
          </Link>
        </div>

        {/* Quiz Header */}
        <div className="mb-8">
          <p className="text-sm text-text-tertiary mb-2">Quiz</p>
          <h1 className="text-2xl font-serif text-text-primary">
            {currentLesson.title}
          </h1>
        </div>

        {/* Divider */}
        <hr className="border-border mb-8" />

        {/* Quiz View */}
        <QuizView
          curriculumId={id}
          lessonId={lessonId}
          quiz={currentLesson.quiz}
        />
      </div>
    </main>
  );
}
