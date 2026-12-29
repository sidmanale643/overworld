import { Coach } from './Coach';
import { Nav } from '../nav/Nav';
import { titled } from '../words/server';

export const generateMetadata = titled('nav.coach');

export default function CoachPage() {
  return (
    <>
      <Nav active="coach" />
      <Coach />
    </>
  );
}
