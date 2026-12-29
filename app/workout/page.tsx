import { History } from '../history/History';
import { Nav } from '../nav/Nav';
import { WorkoutPicker } from './WorkoutPicker';
import { titled } from '../words/server';

export const generateMetadata = titled('workout.choose');

export default function WorkoutPage() {
  return (
    <>
      <Nav active="workout" />
      <WorkoutPicker />
      <History kind="workouts" />
    </>
  );
}
