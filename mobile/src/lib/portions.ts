// Household measures for Indian meals: katori, roti, karchi (ladle), glass, spoon.
// Snap & Count starts each dish at a standard serving; these let you match what is really on the plate.

export type Measure = { id: string; name: string; grams: number; size: string; note: string };

/** The guide, smallest to largest. Grams are for cooked food of average density. */
export const MEASURES: Measure[] = [
  { id: 'tsp', name: 'Teaspoon', grams: 5, size: '5 ml', note: 'Sugar 4 g = 16 kcal · ghee 4.5 g = 40 kcal' },
  { id: 'tbsp', name: 'Tablespoon', grams: 15, size: '15 ml', note: 'Ghee or oil 13 g = 117 kcal' },
  { id: 'roti', name: 'Roti', grams: 40, size: '15 cm (6 in) across', note: 'A thin phulka is 30 g; a thick one 50 g' },
  { id: 'ladle', name: 'Karchi (ladle)', grams: 60, size: '60 ml', note: 'How dal and curry are often served' },
  { id: 'palm', name: 'Your palm', grams: 90, size: 'Size and thickness of your palm', note: 'Paneer, chicken or fish' },
  { id: 'katori', name: 'Katori', grams: 150, size: '150 ml · 9 cm across', note: 'Dal, sabzi, curd, kheer' },
  { id: 'rice', name: 'Katori of rice', grams: 120, size: '150 ml, loosely filled', note: 'Cooked rice is lighter than dal' },
  { id: 'glass', name: 'Glass', grams: 250, size: '250 ml', note: 'Lassi, chaas, juice, milk' },
];

const DRINK = /\b(lassi|chaas|buttermilk|juice|milk|shake|smoothie|cola|soda|coconut water|nimbu|lemonade|sharbat)\b/i;
const TEA = /\b(chai|tea|coffee)\b/i;
const DRY = /\b(rice|biryani|pulao|pulav|khichdi|poha|upma|lemon rice|curd rice|jeera rice|noodles|chowmein|pasta|salad|sprouts|bhel|chivda|namkeen)\b/i;
const WET = /\b(dal|daal|curry|sabzi|sambar|rasam|kadhi|rajma|chole|chana|raita|curd|dahi|kheer|halwa|paneer|kofta|korma|masala|makhani|bharta|keema|soup|payasam|aloo|gobi|matar|bhindi|palak|baingan)\b/i;

export type PortionChoice = { label: string; grams: number };

/** Quick portion buttons for a dish, or none when it is counted in pieces. */
export function portionChoices(name: string): PortionChoice[] {
  if (TEA.test(name)) return [{ label: '1 cup', grams: 150 }, { label: '2 cups', grams: 300 }];
  if (DRINK.test(name)) return [{ label: '½ glass', grams: 125 }, { label: '1 glass', grams: 250 }, { label: '2 glasses', grams: 500 }];
  const k = DRY.test(name) ? 120 : WET.test(name) ? 150 : 0;
  if (!k) return [];
  return [0.5, 1, 1.5, 2].map((n) => ({ label: `${n === 0.5 ? '½' : n === 1.5 ? '1½' : n} katori`, grams: Math.round(n * k) }));
}
