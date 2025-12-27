import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ProgressBar } from "@/components/ProgressBar";
import { Button } from "@/components/Button";
import { Plus } from "lucide-react";
import { formatTime } from "@/lib/utils";
import { getUserEnrollments } from "@/lib/cache";
import type { Module } from "@/db/schema";

export default async function DashboardPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/");
  }

  const enrollments = await getUserEnrollments(userId);

  return (
    <main className="min-h-screen px-6 py-12 md:px-16">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-serif text-text-primary">Your Learning</h1>
          <Link href="/">
            <Button variant="secondary">
              <Plus className="w-4 h-4 mr-2" />
              New Topic
            </Button>
          </Link>
        </div>

        {/* Enrollments */}
        {enrollments.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-text-secondary mb-6">
              You haven't started learning anything yet.
            </p>
            <Link href="/">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Start Learning
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {enrollments.map(({ progress, curriculum }) => {
              const modules = curriculum.modules as Module[];
              const totalLessons = modules.reduce(
                (acc, mod) => acc + mod.lessons.length,
                0
              );
              const completedLessons = progress.completedLessons?.length || 0;
              const progressPercent =
                totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;

              // Find next lesson
              let nextLessonId: string | null = null;
              for (const mod of modules) {
                for (const lesson of mod.lessons) {
                  if (!progress.completedLessons?.includes(lesson.id)) {
                    nextLessonId = lesson.id;
                    break;
                  }
                }
                if (nextLessonId) break;
              }

              const isComplete = progressPercent === 100;

              return (
                <Link
                  key={curriculum.id}
                  href={
                    nextLessonId
                      ? `/curriculum/${curriculum.id}/lesson/${nextLessonId}`
                      : `/curriculum/${curriculum.id}`
                  }
                >
                  <div className="bg-surface border border-border rounded p-6 hover:border-border-hover transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h2 className="text-lg font-medium text-text-primary mb-1">
                          {curriculum.title}
                        </h2>
                        <p className="text-sm text-text-secondary line-clamp-1">
                          {curriculum.description}
                        </p>
                      </div>
                      {isComplete && (
                        <span className="text-xs text-success font-medium bg-success/10 px-2 py-1 rounded">
                          Complete
                        </span>
                      )}
                    </div>

                    <ProgressBar value={progressPercent} className="mb-3" />

                    <div className="flex items-center justify-between text-xs text-text-tertiary">
                      <span>
                        {completedLessons} of {totalLessons} lessons
                      </span>
                      <span>{formatTime(curriculum.estimatedMinutes)}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
