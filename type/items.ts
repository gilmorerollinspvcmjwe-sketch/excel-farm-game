
import { ItemType, ItemCategory } from './enums';

export interface ResourceState {
  gold: number;
  wood: number; 
  stamina: number;
  maxStamina: number;
  inventory: Partial<Record<ItemType, number>>;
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
}
