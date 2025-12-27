import Link from "next/link";

interface CurriculumCardProps {
  id: string;
  title: string;
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number;
  enrollmentCount: number;
}

export function CurriculumCard({
  id,
  title,
  description,
  difficulty,
  estimatedMinutes,
  enrollmentCount,
}: CurriculumCardProps) {
  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const remainingMins = minutes % 60;
    return remainingMins > 0 ? `${hours}h ${remainingMins}m` : `${hours}h`;
  };

  const difficultyLabels = {
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
  };

  return (
    <Link href={`/curriculum/${id}`}>
      <div className="bg-surface border border-border rounded p-6 hover:border-border-hover transition-colors cursor-pointer">
        <h3 className="text-lg font-medium text-text-primary mb-2">{title}</h3>
        <p className="text-text-secondary text-sm mb-4 line-clamp-2">
          {description}
        </p>
        <div className="flex items-center gap-3 text-xs text-text-tertiary">
          <span>{difficultyLabels[difficulty]}</span>
          <span>·</span>
          <span>{formatTime(estimatedMinutes)}</span>
          <span>·</span>
          <span>{enrollmentCount.toLocaleString()} enrolled</span>
        </div>
      </div>
    </Link>
  );
}
