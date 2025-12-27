interface ProgressBarProps {
  value: number; // 0-100
  className?: string;
  showLabel?: boolean;
}

export function ProgressBar({ value, className = "", showLabel = false }: ProgressBarProps) {
  const clampedValue = Math.min(100, Math.max(0, value));

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="flex-1 h-1 bg-progress-track rounded-full overflow-hidden">
        <div
          className="h-full bg-progress rounded-full transition-all duration-300"
          style={{ width: `${clampedValue}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs text-text-tertiary font-medium min-w-[3ch]">
          {Math.round(clampedValue)}%
        </span>
      )}
    </div>
  );
}
