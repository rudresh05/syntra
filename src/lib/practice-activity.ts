import type { Problem } from '@/types/dsa';

export function practiceDay(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

export function practiceActivity(problems: Problem[]) {
  const days: Record<string, number> = {};
  for (const problem of problems) {
    if (!problem.solved || !problem.solvedAt) continue;
    const date = new Date(problem.solvedAt);
    if (!Number.isFinite(date.getTime())) continue;
    const day = practiceDay(date);
    days[day] = (days[day] || 0) + 1;
  }
  return days;
}

export function practiceStreak(days: Record<string, number>, now = new Date()) {
  const date = new Date(now);
  if (!days[practiceDay(date)]) date.setDate(date.getDate() - 1);
  let streak = 0;
  while (days[practiceDay(date)]) {
    streak++;
    date.setDate(date.getDate() - 1);
  }
  return streak;
}
