import { ArrowLeft } from "lucide-react";

function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-border/50 rounded ${className}`}
    />
  );
}

export default function CurriculumLoading() {
  return (
    <main className="min-h-screen px-6 py-12 md:px-16">
      <div className="max-w-2xl mx-auto">
        {/* Back link */}
        <div className="inline-flex items-center gap-2 text-text-tertiary mb-8">
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back</span>
        </div>

        {/* Title skeleton */}
        <Skeleton className="h-9 w-3/4 mb-3" />

        {/* Description skeleton */}
        <Skeleton className="h-5 w-full mb-2" />
        <Skeleton className="h-5 w-2/3 mb-6" />

        {/* Meta skeleton */}
        <div className="flex items-center gap-3 mb-8">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-24" />
        </div>

        {/* Button skeleton */}
        <Skeleton className="h-11 w-40 mb-12" />

        {/* Divider */}
        <hr className="border-border mb-8" />

        {/* Module skeletons */}
        <div className="space-y-8">
          {[1, 2, 3].map((modIndex) => (
            <div key={modIndex}>
              {/* Module title */}
              <Skeleton className="h-6 w-1/2 mb-2" />
              <Skeleton className="h-4 w-3/4 mb-4" />

              {/* Lesson skeletons */}
              <div className="space-y-2">
                {[1, 2, 3].map((lessonIndex) => (
                  <div
                    key={lessonIndex}
                    className="flex items-center justify-between p-4 bg-surface border border-border rounded"
                  >
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-4 h-4 rounded-full" />
                      <Skeleton className="h-4 w-48" />
                    </div>
                    <Skeleton className="h-3 w-12" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
