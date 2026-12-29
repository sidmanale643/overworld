'use client';

import { useEffect, useRef } from 'react';
import { foodLogs, questLogId, questLogs, waterLogs, workoutLogs, type QuestId } from '../history/store';
import { finished } from './rules';
import { useDay } from './useDay';
import { useDailyQuests } from './useDailyQuests';

/** Puts a quest in the history as soon as the logs finish it, on any page. It shows nothing. */
export function KeepQuests() {
  const food = foodLogs.use();
  const water = waterLogs.use();
  const workouts = workoutLogs.use();
  const today = useDay()?.today;
  const plan = useDailyQuests(today);
  const before = useRef<{ day: number; quests: QuestId[] } | null>(null);

  useEffect(() => {
    if (!food || !water || !workouts || today === undefined || !plan) return;
    const done = finished({ food, water, workouts }, today, plan);
    const kept = new Set(questLogs.load().map((q) => q.id));
    for (const quest of done) if (!kept.has(quest.id)) questLogs.save(quest);
    // Taking back what finished a quest takes the quest back too. One that was never seen done here is left alone: its
    // logs may still be on their way from the account.
    for (const quest of before.current?.day === today ? before.current.quests : []) {
      const id = questLogId(today, quest);
      if (kept.has(id) && !done.some((q) => q.id === id)) questLogs.remove(id);
    }
    before.current = { day: today, quests: done.map((q) => q.quest) };
  }, [food, water, workouts, today, plan]);

  return null;
}
