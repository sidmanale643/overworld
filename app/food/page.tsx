import type { Metadata } from 'next';
import { FoodDay } from './FoodDay';
import { Nav } from './Nav';

export const metadata: Metadata = { title: 'Food and water' };

export default function FoodPage() {
  return (
    <>
      <Nav active="food" />
      <FoodDay />
    </>
  );
}
