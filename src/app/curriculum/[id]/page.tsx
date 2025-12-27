import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { ProgressBar } from "@/components/ProgressBar";
import { Button } from "@/components/Button";
import { CurriculumGenerating } from "@/components/CurriculumGenerating";
import { ArrowLeft, Check, Circle, Pencil } from "lucide-react";
import { formatTime } from "@/lib/utils";
import { getCurriculumById, getUserProgress } from "@/lib/cache";
import type { Module } from "@/db/schema";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CurriculumPage({ params }: PageProps) {
  const { id } = await params;
  const { userId } = await auth();

  const curriculum = await getCurriculumById(id);

  if (!curriculum) {
    notFound();
  }

  // If still generating, show the generating UI
  if (curriculum.status === "generating") {
    return (
      <main className="min-h-screen px-6 py-12 md:px-16">
        <div className="max-w-2xl mx-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-text-secondary hover:text-text-primary transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Back</span>
          </Link>

          <CurriculumGenerating
            curriculumId={id}
            initialTopic={curriculum.title}
          />
        </div>
      </main>
    );
  }

  // Get user progress if logged in (cached)
  const progress = userId ? await getUserProgress(userId, id) : null;

  const modules = curriculum.modules as Module[];
  const totalLessons = modules.reduce((acc, mod) => acc + mod.lessons.length, 0);
  const completedLessons = progress?.completedLessons?.length || 0;
  const progressPercent = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;

  // Find the next lesson to continue
  let nextLesson: { moduleId: string; lessonId: string } | null = null;
  for (const mod of modules) {
    for (const lesson of mod.lessons) {
      if (!progress?.completedLessons?.includes(lesson.id)) {
        nextLesson = { moduleId: mod.id, lessonId: lesson.id };
        break;
      }
    }
    if (nextLesson) break;
  }

  const difficultyLabels = {
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
  };

  const isCreator = userId === curriculum.createdBy;

  return (
    <main className="min-h-screen px-6 py-12 md:px-16">
      <div className="max-w-2xl mx-auto">
        {/* Back link */}
        <div className="flex items-center justify-between mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-text-secondary hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Back</span>
          </Link>

          {isCreator && (
            <Link
              href={`/curriculum/${id}/edit`}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-sm text-text-secondary hover:text-text-primary border border-border rounded hover:border-border-hover transition-colors"
            >
              <Pencil className="w-4 h-4" />
              <span>Edit</span>
            </Link>
          )}
        </div>

        {/* Header */}
        <h1 className="text-3xl font-serif text-text-primary mb-3">
          {curriculum.title}
        </h1>
        <p className="text-text-secondary mb-6">{curriculum.description}</p>

        {/* Meta */}
        <div className="flex items-center gap-3 text-sm text-text-tertiary mb-8">
          <span>{difficultyLabels[curriculum.difficulty]}</span>
          <span>·</span>
          <span>{formatTime(curriculum.estimatedMinutes)}</span>
          <span>·</span>
          <span>{totalLessons} lessons</span>
        </div>

        {/* Progress bar (if enrolled) */}
        {progress && (
          <div className="mb-8">
            <ProgressBar value={progressPercent} showLabel />
          </div>
        )}

        {/* CTA Button */}
        <div className="mb-12">
          {nextLesson ? (
            <Link href={`/curriculum/${id}/lesson/${nextLesson.lessonId}`}>
              <Button className="w-full md:w-auto">
                {progress ? "Continue Learning" : "Start Learning"}
              </Button>
            </Link>
          ) : (
            <Button disabled className="w-full md:w-auto">
              Completed!
            </Button>
          )}
        </div>

        {/* Divider */}
        <hr className="border-border mb-8" />

        {/* Modules and Lessons */}
        <div className="space-y-8">
          {modules.map((mod, modIndex) => (
            <div key={mod.id}>
              <h2 className="text-lg font-medium text-text-primary mb-1">
                Module {modIndex + 1}: {mod.title}
              </h2>
              <p className="text-sm text-text-secondary mb-4">
                {mod.description}
              </p>

              <div className="space-y-2">
                {mod.lessons.map((lesson) => {
                  const isCompleted = progress?.completedLessons?.includes(lesson.id);

                  return (
                    <Link
                      key={lesson.id}
                      href={`/curriculum/${id}/lesson/${lesson.id}`}
                      className="flex items-center justify-between p-4 bg-surface border border-border rounded hover:border-border-hover transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        {isCompleted ? (
                          <Check className="w-4 h-4 text-success" />
                        ) : (
                          <Circle className="w-4 h-4 text-text-tertiary" />
                        )}
                        <span className={`text-sm ${isCompleted ? 'text-text-secondary' : 'text-text-primary'}`}>
                          {lesson.title}
                        </span>
                      </div>
                      <span className="text-xs text-text-tertiary">
                        {lesson.estimatedMinutes} min
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
