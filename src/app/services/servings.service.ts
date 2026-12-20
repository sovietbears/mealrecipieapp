import { Injectable } from '@angular/core';
import { Ingredient, ScaledIngredient } from '../models/recipe.model';
import { displayItem, formatQuantity, isToTaste, roundForUnit } from '../utils/ingredients';

@Injectable({ providedIn: 'root' })
export class ServingsService {
  scaleIngredient(ingredient: Ingredient, baseServings: number, targetServings: number): ScaledIngredient {
    if (isToTaste(ingredient.unit)) {
      return {
        ...ingredient,
        scaledAmount: 0,
        originalAmount: ingredient.amount,
        quantity: formatQuantity(0, ingredient.unit, ingredient.item),
        name: displayItem(ingredient, 0),
      };
    }

    const ratio = targetServings / (baseServings || 1);
    const rounded = roundForUnit(ingredient.amount * ratio, ingredient.unit);

    return {
      ...ingredient,
      scaledAmount: rounded,
      originalAmount: ingredient.amount,
      quantity: formatQuantity(rounded, ingredient.unit, ingredient.item),
      name: displayItem(ingredient, rounded),
    };
  }
}
