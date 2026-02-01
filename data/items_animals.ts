
import { ItemDef, ItemType, ItemCategory, AnimalTag } from '../types';

const BASE_URL = "https://xskonglfdjygjopypipe.supabase.co/storage/v1/object/public/animal";

export const ANIMAL_ITEMS: Record<string, ItemDef> = {
  [ItemType.CHICKEN]: {
    type: ItemType.CHICKEN,
    name: "母鸡",
    category: ItemCategory.ANIMAL,
    buyPrice: 300, sellPrice: 80,
    maxStages: 3, daysToGrow: 5, isAnimal: true, feedConsumption: 1, 
    iconName: 'Bird', imageUrl: `${BASE_URL}/Chicken.png`,
    
    animalTags: [AnimalTag.BIRD, AnimalTag.SMALL, AnimalTag.FORAGER], 
    lifespan: { min: 25, max: 35 },
    slaughterWorkload: 20, // Small ~ 1 day
    lootTable: [
        { itemId: ItemType.CHICKEN_MEAT, min: 1, max: 1, chance: 1.0, mode: 'SLAUGHTER' },
        { itemId: ItemType.FEATHER, min: 2, max: 4, chance: 1.0, mode: 'SLAUGHTER' },
        { itemId: ItemType.EGG, min: 1, max: 1, chance: 0.8, mode: 'DAILY' },
    ]
  },
  [ItemType.DUCK]: {
    type: ItemType.DUCK,
    name: "鸭子",
    category: ItemCategory.ANIMAL,
    buyPrice: 450, sellPrice: 120,
    maxStages: 3, daysToGrow: 6, isAnimal: true, feedConsumption: 1, 
    iconName: 'Bird', imageUrl: `${BASE_URL}/duck.png`,

    animalTags: [AnimalTag.BIRD, AnimalTag.SMALL, AnimalTag.CUTE, AnimalTag.FORAGER], 
    lifespan: { min: 30, max: 40 },
    slaughterWorkload: 20, // Small ~ 1 day
    lootTable: [
        { itemId: ItemType.DUCK_MEAT, min: 1, max: 1, chance: 1.0, mode: 'SLAUGHTER' },
        { itemId: ItemType.FEATHER, min: 3, max: 5, chance: 1.0, mode: 'SLAUGHTER' }, 
        { itemId: ItemType.EGG, min: 1, max: 1, chance: 0.5, mode: 'DAILY' },
        { itemId: ItemType.FEATHER, min: 1, max: 1, chance: 0.3, mode: 'DAILY' }
    ]
  },
  [ItemType.SHEEP]: {
    type: ItemType.SHEEP,
    name: "绵羊",
    category: ItemCategory.ANIMAL,
    buyPrice: 800, sellPrice: 250,
    maxStages: 4, daysToGrow: 8, isAnimal: true, feedConsumption: 3, 
    iconName: 'Smile', imageUrl: `${BASE_URL}/sheep.png`,

    animalTags: [AnimalTag.MAMMAL, AnimalTag.HERD, AnimalTag.CUTE],
    lifespan: { min: 50, max: 70 },
    slaughterWorkload: 60, // Medium ~ 3 days
    lootTable: [
        { itemId: ItemType.MUTTON, min: 2, max: 3, chance: 1.0, mode: 'SLAUGHTER' },
        { itemId: ItemType.WOOL, min: 1, max: 2, chance: 1.0, mode: 'DAILY' }
    ]
  },
  [ItemType.PIG]: {
    type: ItemType.PIG,
    name: "家猪",
    category: ItemCategory.ANIMAL,
    buyPrice: 1800, sellPrice: 600,
    maxStages: 4, daysToGrow: 12, isAnimal: true, feedConsumption: 5, 
    iconName: 'Smile', imageUrl: `${BASE_URL}/pig.png`,

    animalTags: [AnimalTag.MAMMAL, AnimalTag.SOLITARY, AnimalTag.DIRTY, AnimalTag.FORAGER],
    lifespan: { min: 40, max: 60 },
    slaughterWorkload: 60, // Medium ~ 3 days
    lootTable: [
        { itemId: ItemType.PORK, min: 3, max: 5, chance: 1.0, mode: 'SLAUGHTER' },
        { itemId: ItemType.LEATHER, min: 1, max: 1, chance: 0.5, mode: 'SLAUGHTER' },
        { itemId: ItemType.BONE, min: 1, max: 3, chance: 0.5, mode: 'SLAUGHTER' },
        { itemId: ItemType.TRUFFLE, min: 1, max: 1, chance: 0.15, mode: 'DAILY' },
        { itemId: ItemType.MANURE, min: 2, max: 3, chance: 1.0, mode: 'DAILY' }
    ]
  },
  [ItemType.COW]: {
    type: ItemType.COW,
    name: "奶牛",
    category: ItemCategory.ANIMAL,
    buyPrice: 1500, sellPrice: 400,
    maxStages: 4, daysToGrow: 10, isAnimal: true, feedConsumption: 4, 
    iconName: 'Smile', imageUrl: `${BASE_URL}/cow.png`,

    animalTags: [AnimalTag.MAMMAL, AnimalTag.HERD, AnimalTag.LARGE],
    lifespan: { min: 80, max: 120 },
    slaughterWorkload: 100, // Large ~ 5 days
    lootTable: [
        { itemId: ItemType.BEEF, min: 5, max: 8, chance: 1.0, mode: 'SLAUGHTER' },
        { itemId: ItemType.LEATHER, min: 2, max: 3, chance: 1.0, mode: 'SLAUGHTER' },
        { itemId: ItemType.BONE, min: 2, max: 4, chance: 0.8, mode: 'SLAUGHTER' },
        { itemId: ItemType.MILK, min: 2, max: 4, chance: 1.0, mode: 'DAILY' }
    ]
  },
};
