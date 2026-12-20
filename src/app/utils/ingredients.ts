import { Ingredient, Unit } from '../models/recipe.model';

/** Units that mean "no measurable quantity". */
export function isToTaste(unit: Unit | string): boolean {
  return unit === 'to_taste' || unit === 'to taste';
}

const FRACTIONS: [number, string][] = [
  [0.25, '¼'],
  [1 / 3, '⅓'],
  [0.5, '½'],
  [2 / 3, '⅔'],
  [0.75, '¾'],
];

/** 1.5 → "1½", 0.25 → "¼", 120 → "120", 2.4 → "2.4". */
export function formatNumber(value: number): string {
  if (value <= 0) return '0';
  const whole = Math.floor(value + 1e-9);
  const frac = value - whole;
  if (frac < 0.01) return String(whole);
  for (const [f, glyph] of FRACTIONS) {
    if (Math.abs(frac - f) < 0.02) return (whole ? String(whole) : '') + glyph;
  }
  return (Math.round(value * 10) / 10).toString();
}

/** Round a scaled amount to something you could actually measure in a kitchen. */
export function roundForUnit(amount: number, unit: Unit | string): number {
  switch (unit) {
    case 'to_taste':
    case 'to taste':
      return 0;
    case 'slices':
    case 'serving':
      return Math.max(1, Math.ceil(amount - 1e-9));
    case 'whole':
    case 'pinch':
    case 'handful':
    case 'small_bunch':
    case 'bunch':
    case 'stick':
    case 'cup':
      // Half steps: "½ onion", "1½ handfuls"; never less than half of one.
      return Math.max(0.5, Math.ceil(amount * 2 - 1e-9) / 2);
    case 'tsp':
    case 'tbsp':
      return Math.max(0.25, Math.round(amount * 4) / 4);
    case 'g':
    case 'ml':
      if (amount < 10) return Math.max(0.5, Math.round(amount * 2) / 2);
      if (amount < 100) return Math.round(amount);
      return Math.round(amount / 5) * 5;
    default:
      return Math.round(amount * 10) / 10;
  }
}

const UNIT_LABELS: Record<string, [string, string]> = {
  tsp: ['tsp', 'tsp'],
  tbsp: ['tbsp', 'tbsp'],
  oz: ['oz', 'oz'],
  lb: ['lb', 'lb'],
  pinch: ['pinch', 'pinches'],
  handful: ['handful', 'handfuls'],
  small_bunch: ['small bunch', 'small bunches'],
  bunch: ['bunch', 'bunches'],
  serving: ['serving', 'servings'],
  slices: ['slice', 'slices'],
  cup: ['cup', 'cups'],
  stick: ['stick', 'sticks'],
};

/** Metric units are written straight after the number, British style: "200g". */
const ATTACHED_UNITS = new Set(['g', 'kg', 'ml', 'l']);

/** e.g. (200,'g') → "200g", (2,'tsp') → "2 tsp", (2,'whole') → "2", to taste → "To taste". */
export function formatQuantity(amount: number, unit: Unit | string, item = ''): string {
  if (isToTaste(unit)) return /\bto serve\b/i.test(item) ? 'To serve' : 'To taste';
  const n = formatNumber(amount);
  if (unit === 'whole') return n;
  if (ATTACHED_UNITS.has(unit)) return n + unit;
  const labels = UNIT_LABELS[unit];
  if (!labels) return `${n} ${unit}`;
  return `${n} ${amount > 1 ? labels[1] : labels[0]}`;
}

const IRREGULAR: Record<string, string> = {
  tomato: 'tomatoes',
  potato: 'potatoes',
  leaf: 'leaves',
  loaf: 'loaves',
};

function pluralWord(word: string): string {
  const lower = word.toLowerCase();
  if (IRREGULAR[lower]) return IRREGULAR[lower];
  if (/(s|x|z|ch|sh)$/.test(lower)) return lower.endsWith('s') ? word : word + 'es';
  if (/[^aeiou]y$/.test(lower)) return word.slice(0, -1) + 'ies';
  if (/i$/.test(lower) && lower !== 'halloumi') return word + 'es'; // chilli → chillies
  return word + 's';
}

/**
 * Pluralise the head noun of an ingredient name for counted items:
 * "clove garlic, crushed" → "cloves garlic, crushed", "onion, diced" → "onions, diced".
 */
export function pluralizeItem(item: string, amount: number): string {
  if (amount <= 1) return item;
  const comma = item.indexOf(',');
  let head = comma === -1 ? item : item.slice(0, comma);
  const rest = comma === -1 ? '' : item.slice(comma);
  const paren = head.match(/\s*\([^)]*\)\s*$/);
  const parenText = paren ? paren[0] : '';
  if (paren) head = head.slice(0, -parenText.length);

  const measure = head.match(/^(clove|stick|sprig|slice|sheet|tin|can|piece)(\s+)/i);
  if (measure) {
    head = pluralWord(measure[1]) + measure[2] + head.slice(measure[0].length);
  } else {
    const m = head.match(/^(.*?)([A-Za-z]+)$/);
    if (m && !/s$/i.test(m[2])) head = m[1] + pluralWord(m[2]);
  }
  return head + parenText + rest;
}

/** The full, human friendly ingredient name for display next to its quantity. */
export function displayItem(ing: Pick<Ingredient, 'item' | 'unit'>, amount: number): string {
  let item = ing.item;
  if (isToTaste(ing.unit)) item = item.replace(/,\s*to serve\b/i, '');
  return ing.unit === 'whole' ? pluralizeItem(item, amount) : item;
}

/* ── Shopping list helpers ─────────────────────────────────────────── */

/** "onion, peeled and finely chopped" → "onion"; "medium banana (100g)" → "medium banana". */
export function baseName(item: string): string {
  return item
    .split(',')[0]
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

type Family = 'mass' | 'volume' | 'spoon' | string;

const FAMILY: Record<string, [Family, number]> = {
  g: ['mass', 1],
  kg: ['mass', 1000],
  oz: ['mass', 28.35],
  lb: ['mass', 453.6],
  ml: ['volume', 1],
  l: ['volume', 1000],
  tsp: ['spoon', 1],
  tbsp: ['spoon', 3],
};

export function unitFamily(unit: string): [Family, number] {
  return FAMILY[unit] ?? [unit, 1];
}

/** Turn a total in base units back into a tidy quantity. */
export function formatFamilyTotal(family: Family, total: number, name: string): string {
  switch (family) {
    case 'mass':
      return total >= 1000 ? `${Math.round(total / 100) / 10}kg` : `${Math.round(total)}g`;
    case 'volume':
      return total >= 1000 ? `${Math.round(total / 100) / 10} litres` : `${Math.round(total)}ml`;
    case 'spoon':
      return total >= 3
        ? formatQuantity(Math.round((total / 3) * 2) / 2, 'tbsp')
        : formatQuantity(Math.round(total * 4) / 4, 'tsp');
    default:
      return formatQuantity(total, family, name);
  }
}

export type Aisle =
  | 'Fruit & veg'
  | 'Meat, fish & tofu'
  | 'Dairy, eggs & chilled'
  | 'Bakery'
  | 'Pasta, rice & grains'
  | 'Tins, jars & sauces'
  | 'Herbs, spices & seasoning'
  | 'Baking, nuts & seeds'
  | 'Frozen'
  | 'Other';

export const AISLE_ORDER: Aisle[] = [
  'Fruit & veg',
  'Meat, fish & tofu',
  'Dairy, eggs & chilled',
  'Bakery',
  'Pasta, rice & grains',
  'Tins, jars & sauces',
  'Herbs, spices & seasoning',
  'Baking, nuts & seeds',
  'Frozen',
  'Other',
];

// Order matters: the first matching rule wins, so specific phrases come first.
const AISLE_RULES: [RegExp, Aisle][] = [
  // Household bits people add by hand.
  [/kitchen roll|toilet (roll|paper)|\bfoil\b|cling film|baking paper|bin bags?|washing|detergent|dishwasher|soap|tissues|batteries|sponges?|bleach/, 'Other'],
  [/sugar snap/, 'Fruit & veg'],
  [/frozen|fish fingers|sweet potato fries|\bpeas\b/, 'Frozen'],
  [/stock|gravy|tinned|chopped tomatoes|baked beans|coconut milk|puree|pesto|kimchi|pickles|artichoke|olives|jalapenos|apple sauce|ketchup|mayonnaise|bbq|barbecue|sauce|chipotle|mustard(?! powder)|tahini|peanut butter|almond butter|honey|maple|vinegar|\boil\b|sweetcorn/, 'Tins, jars & sauces'],
  [/\bsalt\b|black pepper|cumin|paprika|cinnamon|turmeric|garam masala|curry powder|chilli powder|chilli flakes|oregano|dried herbs|dried thyme|cajun|nutmeg|mustard powder|seasoning|cayenne/, 'Herbs, spices & seasoning'],
  [/flour|sugar|baking powder|protein powder|chocolate|seeds|almonds|hazelnuts|pecans|cashew|peanuts|raisins|cranberries|granola|cornflakes|breadcrumbs|panko/, 'Baking, nuts & seeds'],
  [/cauliflower|broccoli|courgette|onion|garlic|ginger|pepper|tomato|carrot|celery|mushroom|spinach|kale|lettuce|rocket|salad|greens|cucumber|avocado|lemon|lime|chilli|coriander|parsley|basil|mint|tarragon|thyme|banana|blueberries|berries|apple|asparagus|potato|leaves/, 'Fruit & veg'],
  [/tofu|chicken|beef|lamb|pork|sausage|bacon|chorizo|gammon|\bham\b|salmon|tuna|fish|cod|haddock|mince/, 'Meat, fish & tofu'],
  [/pasta|spaghetti|penne|macaroni|tagliatelle|pappardelle|noodles|udon|\brice\b|couscous|\boats\b|lentils/, 'Pasta, rice & grains'],
  [/pastry|gnocchi|lasagne sheets|milk|butter|cheese|cheddar|mozzarella|parmesan|pecorino|feta|halloumi|creme fraiche|yoghurt|quark|cream|\beggs?\b|egg yolk/, 'Dairy, eggs & chilled'],
  [/bread|\bbuns?\b|pitta|tortilla|wrap|panini|roll|naan|chapati|pizza base|taco shells|poppadoms|sourdough/, 'Bakery'],
];

/** Things you already have at home and never need to buy. */
export function isPantryFree(name: string): boolean {
  return /^(water|hot water|boiling water)$/.test(name);
}

export function aisleFor(name: string): Aisle {
  const n = name.toLowerCase();
  for (const [re, aisle] of AISLE_RULES) if (re.test(n)) return aisle;
  return 'Other';
}
