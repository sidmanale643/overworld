/** Keep recent exercise details small enough to send with the daily context. */
export function workoutSummary(value: unknown): { name: string; sets: { kg: number; reps: number }[] }[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 10).flatMap((exercise) => {
    if (!exercise || typeof exercise.name !== 'string' || !Array.isArray(exercise.sets)) return [];
    const sets = exercise.sets.slice(0, 8).filter((s: { kg?: unknown; reps?: unknown } | null) =>
      s && typeof s.kg === 'number' && s.kg >= 0 && typeof s.reps === 'number' && s.reps >= 0);
    return [{ name: exercise.name.slice(0, 100), sets }];
  });
}
