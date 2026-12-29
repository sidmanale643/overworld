/** Profile activity values describe the preferred number of days per week. */
export function activityDays(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).slice(0, 60)
    .filter(([key, days]) => key.length <= 100 && (typeof days === 'string' || typeof days === 'number'))
    .map(([key, days]) => [key, String(days).slice(0, 100)]));
}
