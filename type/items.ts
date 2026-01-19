
import { ItemType, ItemCategory, FoodTag } from './enums';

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
  isAnimal?: boolean;
  feedConsumption?: number; 
  productItem?: ItemType;
  productMin?: number;
  productMax?: number;
  iconName?: string; 
  imageUrl?: string; // NEW: Support for sprite images
  rarity?: 'COMMON' | 'UNCOMMON' | 'RARE' | 'LEGENDARY'; 
  tier?: number; 
  tags?: FoodTag[]; // NEW: For Cuisine System
  baseItem?: ItemType; // NEW: Explicitly points to the parent item ID (Database: base_item_id)
}
