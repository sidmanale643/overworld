import type { Metadata } from 'next';
import { History } from '../history/History';
import { FoodDay } from './FoodDay';
import { loadFoods } from './loadFoods';
import { Nav } from './Nav';

export const metadata: Metadata = { title: 'Food and water' };

/** In seconds: how often the page looks for changes to the foods in the database. */
export const revalidate = 300;

export default async function FoodPage() {
  const { foods } = await loadFoods();
  return (
    <>
      <Nav active="food" />
      <FoodDay foods={foods} />
      <History kind="food" />
    </>
  );
}
