import type { Metadata } from 'next';
import { WORKOUTS, titleOf } from '../workout/data';
import { serverWords } from '../words/server';
import { LiveWorkout } from './LiveWorkout';

type Props = { searchParams: Promise<{ day?: string | string[] }> };

const pick = async ({ searchParams }: Props) => {
  const { day } = await searchParams;
  return WORKOUTS.find((w) => w.id === day);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const [workout, { t, name }] = await Promise.all([pick(props), serverWords()]);
  return { title: workout ? name(titleOf(workout)) : t('nav.workout') };
}

/** `/live-workout?day=push`, `pull` or `leg` starts that workout. Without a day it goes on with the open one, or starts the next. */
export default async function LiveWorkoutPage(props: Props) {
  const day = (await pick(props))?.id;
  return <LiveWorkout key={day} day={day} />;
}
