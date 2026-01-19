
import { ItemType, ItemCategory, FoodTag, AnimalTag } from './enums';

export interface ResourceState {
  gold: number;
  wood: number; 
  stamina: number;
  maxStamina: number;
  inventory: Partial<Record<ItemType, number>>;
  foodAllowList: Partial<Record<ItemType, boolean>>; // Controls what can be eaten
  storageUsed: number;
  storageCapacity: number;
  population: number;
  maxPopulation: number; 
  satisfaction: number;
}

export interface LootRule {
    itemId: ItemType;
    min: number;
    max: number;
    chance: number; // 0.0 - 1.0
    mode: 'DAILY' | 'SLAUGHTER'; // Harvest vs Death
}

export interface ItemDef {
  type: ItemType;
  name: string;
  category: ItemCategory;
  description?: string;
  buyPrice: number;
  sellPrice: number;
  nutrition?: number; // How much satiety this item restores
  harvestItem?: ItemType; 
  harvestMin?: number;
  harvestMax?: number;
  maxStages?: number; 
  daysToGrow?: number; 
  regrows?: boolean;
  regrowDays?: number;
  
  // Animal Specifics
  isAnimal?: boolean;
  feedConsumption?: number; 
  productItem?: ItemType; // Legacy single product
  productMin?: number;
  productMax?: number;
  animalTags?: AnimalTag[]; // NEW: Tags
  lifespan?: { min: number, max: number }; // NEW: Days
  lootTable?: LootRule[]; // NEW: Multi-drop system

  iconName?: string; 
  imageUrl?: string; 
  rarity?: 'COMMON' | 'UNCOMMON' | 'RARE' | 'LEGENDARY'; 
  tier?: number; 
  tags?: FoodTag[]; 
  baseItem?: ItemType; 
}
