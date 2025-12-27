"use client";

interface SummaryBlockProps {
  points?: string[];
}

export function SummaryBlock({ points }: SummaryBlockProps) {
  if (!points?.length) {
    return null;
  }

  return (
    <div className="border-t border-border pt-6 mt-8">
      <h3 className="font-semibold text-text-primary mb-4">Key Takeaways</h3>
      <ul className="space-y-3">
        {points.map((point, i) => (
          <li key={i} className="flex items-start gap-3 text-text-secondary font-serif">
            <span className="text-text-tertiary mt-1">•</span>
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
