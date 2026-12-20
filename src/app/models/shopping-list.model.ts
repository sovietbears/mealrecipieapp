import type { Aisle } from '../utils/ingredients';

export interface ShoppingListItem {
  /** Stable key used to remember ticked items between visits. */
  key: string;
  name: string;
  /** Combined quantity, e.g. "650g", "3 tbsp + 25g", "To taste". */
  quantity: string;
  aisle: Aisle;
  recipes: string[];
  /** Added by hand rather than coming from a planned recipe. */
  extra?: boolean;
}

export interface ShoppingListGroup {
  aisle: Aisle;
  items: ShoppingListItem[];
}
