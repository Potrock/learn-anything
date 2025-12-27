import { notFound } from "next/navigation";
import Link from "next/link";
import { db, curricula } from "@/db";
import { eq } from "drizzle-orm";
import { LessonContent } from "@/components/LessonContent";
import { ArrowLeft } from "lucide-react";
import type { Module, Lesson } from "@/db/schema";
import type { LessonContent as LessonContentType, PreviousLessonContext } from "@/lib/ai/schemas";

interface PageProps {
  params: Promise<{ id: string; lessonId: string }>;
}

export default async function LessonPage({ params }: PageProps) {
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

  // Find the lesson and its module
  let currentModule: Module | null = null;
  let currentLesson: Lesson | null = null;
  let lessonIndex = 0;
  let totalLessons = 0;
  const previousLessons: PreviousLessonContext[] = [];

  for (const mod of modules) {
    for (const lesson of mod.lessons) {
      totalLessons++;
      if (lesson.id === lessonId) {
        currentModule = mod;
        currentLesson = lesson;
        lessonIndex = totalLessons;
      } else if (!currentLesson) {
        // Collect previous lesson context including summary points
        const context: PreviousLessonContext = { title: lesson.title };

        // Extract summary points if lesson has content
        if (lesson.content) {
          try {
            const content = JSON.parse(lesson.content) as LessonContentType;
            const summaryBlock = content.blocks?.find(b => b.type === "summary");
            if (summaryBlock && summaryBlock.type === "summary") {
              context.summaryPoints = summaryBlock.points;
            }
          } catch {
            // Content might not be valid JSON, skip
          }
        }

        previousLessons.push(context);
      }
    }
  }

  if (!currentLesson || !currentModule) {
    notFound();
  }

  return (
    <main className="min-h-screen px-6 py-12 md:px-16">
      <div className="max-w-[680px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link
            href={`/curriculum/${id}`}
            className="inline-flex items-center gap-2 text-text-secondary hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Curriculum</span>
          </Link>
          <span className="text-sm text-text-tertiary">
            Lesson {lessonIndex}/{totalLessons}
          </span>
        </div>

        {/* Divider */}
        <hr className="border-border mb-12" />

        {/* Lesson Title */}
        <h1 className="text-3xl font-serif text-text-primary mb-8">
          {currentLesson.title}
        </h1>

        {/* Lesson Content */}
        <LessonContent
          curriculumId={id}
          curriculumTitle={curriculum.title}
          moduleTitle={currentModule.title}
          lessonId={lessonId}
          lessonTitle={currentLesson.title}
          previousLessons={previousLessons.slice(-3)} // Last 3 lessons for context
          initialContent={currentLesson.content}
          lessonStatus={currentLesson.status}
        />
      </div>
    </main>
  );
}
