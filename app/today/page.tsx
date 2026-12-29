import { History } from '../history/History';
import { Nav } from '../nav/Nav';
import { Today } from './Today';
import { titled } from '../words/server';
import s from './Today.module.css';

export const generateMetadata = titled('nav.today');

export default function TodayPage() {
  return (
    <>
      <div className={s.screen}>
        <Nav active="today" />
        <Today />
      </div>
      <History kind="quests" />
    </>
  );
}
