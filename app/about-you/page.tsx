import { AboutYou } from './AboutYou';
import { titled } from '../words/server';

export const generateMetadata = titled('about.title');

export default async function AboutYouPage({ searchParams }: { searchParams: Promise<{ from?: string | string[] }> }) {
  const { from } = await searchParams;
  return <AboutYou editing={from === 'profile'} />;
}
