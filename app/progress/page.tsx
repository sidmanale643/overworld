import { Nav } from '../nav/Nav';
import { Progress } from './Progress';
import { titled } from '../words/server';

export const generateMetadata = titled('nav.progress');

export default function ProgressPage() {
  return (
    <>
      <Nav active="progress" />
      <main><Progress /></main>
    </>
  );
}
