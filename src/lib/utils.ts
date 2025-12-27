/**
 * Format minutes into a human-readable time string
 * @param minutes - Total minutes
 * @returns Formatted string like "45 min", "2h", or "2h 30m"
 */
export function formatTime(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;
  return remainingMins > 0 ? `${hours}h ${remainingMins}m` : `${hours}h`;
}
