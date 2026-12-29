import { Location } from './Location';
import { titled } from '../words/server';

export const generateMetadata = titled('location.title');

export default function LocationPage() {
  return <Location />;
}
