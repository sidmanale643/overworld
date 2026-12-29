import { History } from '../history/History';
import { Nav } from '../nav/Nav';
import { MEALS } from './data';
import { FoodDay } from './FoodDay';
import { loadFoods } from './loadFoods';
import { currentLanguage, titled } from '../words/server';
import { MoreNames } from '../words/Words';

export const generateMetadata = titled('food.title');

/** `/food?meal=dinner` opens that meal. */
export default async function FoodPage({ searchParams }: { searchParams: Promise<{ meal?: string | string[] }> }) {
  const [{ foods }, { meal }, lang] = await Promise.all([loadFoods(), searchParams, currentLanguage()]);
  return (
    <MoreNames names={lang === 'en' ? {} : Object.fromEntries(foods.map((f) => [f.name, f.names[lang][0]]))}>
      <Nav active="food" />
      <FoodDay foods={foods} asked={MEALS.find((m) => m.id === meal)?.id} />
      <History kind="food" />
    </MoreNames>
  );
}
