import type { Metadata } from 'next';
import { Coach } from './Coach';
import { Nav } from './Nav';

export const metadata: Metadata = { title: 'Coach' };

export default function CoachPage() {
  return (
    <>
      <Nav active="coach" />
      <Coach />
    </>
  );
}
