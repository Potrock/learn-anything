function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-border/50 rounded ${className}`}
    />
  );
}

export default function DashboardLoading() {
  return (
    <main className="min-h-screen px-6 py-12 md:px-16">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-10 w-28" />
        </div>

        {/* Enrollment card skeletons */}
        <div className="space-y-4">
          {[1, 2, 3].map((index) => (
            <div
              key={index}
              className="bg-surface border border-border rounded p-6"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <Skeleton className="h-6 w-2/3 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>

              {/* Progress bar skeleton */}
              <Skeleton className="h-2 w-full mb-3" />

              {/* Meta skeleton */}
              <div className="flex items-center justify-between">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-12" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
