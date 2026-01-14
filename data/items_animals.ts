
import { ItemDef, ItemType, ItemCategory } from '../types';

export const ANIMAL_ITEMS: Record<string, ItemDef> = {
  [ItemType.CHICKEN]: {
    type: ItemType.CHICKEN,
    name: "母鸡",
    category: ItemCategory.ANIMAL,
    buyPrice: 300, sellPrice: 80,
    maxStages: 3, daysToGrow: 5, isAnimal: true, feedConsumption: 1, productItem: ItemType.EGG, productMin: 1, productMax: 2, iconName: 'Bird'
  },
  [ItemType.DUCK]: {
    type: ItemType.DUCK,
    name: "鸭子",
    category: ItemCategory.ANIMAL,
    buyPrice: 450, sellPrice: 120,
    maxStages: 3, daysToGrow: 6, isAnimal: true, feedConsumption: 2, productItem: ItemType.DUCK_FEATHER, productMin: 1, productMax: 2, iconName: 'Bird'
  },
  [ItemType.SHEEP]: {
    type: ItemType.SHEEP,
    name: "绵羊",
    category: ItemCategory.ANIMAL,
    buyPrice: 800, sellPrice: 250,
    maxStages: 4, daysToGrow: 8, isAnimal: true, feedConsumption: 3, productItem: ItemType.WOOL, productMin: 1, productMax: 3, iconName: 'Smile'
  },
  [ItemType.PIG]: {
    type: ItemType.PIG,
    name: "家猪",
    category: ItemCategory.ANIMAL,
    buyPrice: 1800, sellPrice: 600,
    maxStages: 4, daysToGrow: 12, isAnimal: true, feedConsumption: 5, productItem: ItemType.TRUFFLE, productMin: 1, productMax: 1, iconName: 'Smile'
  },
  [ItemType.COW]: {
    type: ItemType.COW,
    name: "奶牛",
    category: ItemCategory.ANIMAL,
    buyPrice: 1500, sellPrice: 400,
    maxStages: 4, daysToGrow: 10, isAnimal: true, feedConsumption: 4, productItem: ItemType.MILK, productMin: 2, productMax: 3, iconName: 'Smile'
  },
};
