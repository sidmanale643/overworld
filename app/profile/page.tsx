import { Nav } from '../nav/Nav';
import { Profile } from './Profile';
import { titled } from '../words/server';

export const generateMetadata = titled('nav.profile');

export default function ProfilePage() {
  return (
    <>
      <Nav profile />
      <Profile />
    </>
  );
}
