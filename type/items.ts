
import { ItemType, ItemCategory, FoodTag, AnimalTag, TerrainType } from './enums';
import { EquipmentInstance, CombatStats, BaseStats } from './rpg';

export interface ResourceState {
  gold: number;
  wood: number; 
  stamina: number;
  maxStamina: number;
  inventory: Partial<Record<ItemType, number>>;
  equipment: EquipmentInstance[]; // New: Equipment Vault (Unstackable)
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

// NEW: Animal Tag Configuration from Database
export interface AnimalTagEffects {
    feed_consumption_mult?: number;
    slaughter_yield_mult?: number;
    interact_happiness?: number;
    slaughter_mood_penalty?: number;
    ignore_filth_penalty?: boolean;
    neighbor_bonus_chance?: number;
    solitary_bonus_chance?: number;
    forage_chance?: number;
    forage_loot_table?: string[];
}

export interface AnimalTagDef {
    id: string;
    name: string;
    description: string;
    color: string;
    effects?: AnimalTagEffects;
}

export interface TemperatureConfig {
    optimal: [number, number]; // [min, max] Growth 100%
    tolerance: [number, number]; // [min, max] Growth 50%, outside this = 0% + Withering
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
  slaughterWorkload?: number; // NEW: Processing time for slaughter (Work Points)

  // Configuration for Data-Driven Logic
  plantConfig?: {
      resultItemId: string;
      allowedTerrains: TerrainType[];
  };
  
  // NEW: Temperature Sensitivity
  tempConfig?: TemperatureConfig;

  baitConfig?: {
      duration: number;
      catchRates: Record<string, number>;
  };

  iconName?: string; 
  imageUrl?: string; 
  rarity?: 'COMMON' | 'UNCOMMON' | 'RARE' | 'LEGENDARY'; 
  tier?: number; 
  tags?: FoodTag[]; 
  baseItem?: ItemType;
  
  // Skill Books
  learnSkillId?: string; 

  // --- UNIFIED EQUIPMENT FIELDS ---
  slot?: 'MAIN_HAND' | 'OFF_HAND' | 'HEAD' | 'BODY' | 'ACC';
  baseStats?: Partial<CombatStats>;
  bonusStats?: Partial<BaseStats>;
  efficiency?: number;
  warmth?: number;
}
