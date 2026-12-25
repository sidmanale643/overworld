import type { Metadata } from 'next';
import { History } from '../history/History';
import { FoodDay } from './FoodDay';
import { Nav } from './Nav';

export const metadata: Metadata = { title: 'Food and water' };

export default function FoodPage() {
  return (
    <>
      <Nav active="food" />
      <FoodDay />
      <History kind="food" />
    </>
  );
}
