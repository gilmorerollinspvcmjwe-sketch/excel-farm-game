
import { ItemDef } from '../types';
import { BASE_ITEMS } from './items_base';
import { AGRI_ITEMS } from './items_agri';
import { SEED_ITEMS } from './items_seeds';
import { ANIMAL_ITEMS } from './items_animals';
import { FOOD_ITEMS } from './items_food';
import { AQUACULTURE_ITEMS } from './items_aquaculture';

// Aggregate all items
export const ITEMS: Record<string, ItemDef> = {
    ...BASE_ITEMS,
    ...AGRI_ITEMS,
    ...SEED_ITEMS,
    ...ANIMAL_ITEMS,
    ...FOOD_ITEMS,
    ...AQUACULTURE_ITEMS
};

export const registerItem = (def: ItemDef) => {
  ITEMS[def.type] = def;
};

export const overrideItems = (newItems: Record<string, ItemDef>) => {
    Object.assign(ITEMS, newItems);
};
