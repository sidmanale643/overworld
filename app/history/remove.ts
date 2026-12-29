import { foodLogs, type FoodLog } from './store';

/** Takes one food out of a log, and the whole log if nothing is left in it. Returns how to put it back. */
export function removeFood(log: FoodLog, item: number) {
  const items = log.items.filter((_, i) => i !== item);
  if (items.length) foodLogs.save({ ...log, items });
  else foodLogs.remove(log.id);
  return () => foodLogs.save(log);
}
