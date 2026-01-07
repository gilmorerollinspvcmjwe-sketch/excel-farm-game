
export const CellType = {
  EMPTY: 'EMPTY',
  FARM: 'FARM',
  BARN: 'BARN',
  HOUSE: 'HOUSE',
  WAREHOUSE: 'WAREHOUSE',
  COMPOST: 'COMPOST',
  MARKET: 'MARKET',
  WELL: 'WELL',
  CAMP: 'CAMP',
  SCHOOL: 'SCHOOL',
  CLINIC: 'CLINIC',
  PARK: 'PARK',
  SAWMILL: 'SAWMILL',
  WORKSHOP: 'WORKSHOP'
} as const;
export type CellType = typeof CellType[keyof typeof CellType] | string;

export const BuildingCategory = {
  FOOD: 'FOOD',
  RESOURCE: 'RESOURCE',
  INFRA: 'INFRA',
  CIVIC: 'CIVIC',
  COMMERCIAL: 'COMMERCIAL',
  INDUSTRY: 'INDUSTRY'
} as const;
export type BuildingCategory = typeof BuildingCategory[keyof typeof BuildingCategory] | string;

export const ItemType = {
  // --- T1 Basic Resources ---
  WOOD: 'WOOD',
  STONE: 'STONE',
  IRON_ORE: 'IRON_ORE',
  COAL: 'COAL',
  FIBER: 'FIBER',
  BERRY: 'BERRY',
  HERB: 'HERB',

  // --- T2 Processed Resources ---
  PLANK: 'PLANK',

  // --- T3 Manufactured Goods ---
  WOODEN_TOOL: 'WOODEN_TOOL',

  // Crops
  WHEAT: 'WHEAT',
  CORN: 'CORN',
  CARROT: 'CARROT',
  
  // Seeds
  WHEAT_SEED: 'WHEAT_SEED',
  CORN_SEED: 'CORN_SEED',
  CARROT_SEED: 'CARROT_SEED',

  // Animals
  CHICKEN: 'CHICKEN',
  DUCK: 'DUCK',
  SHEEP: 'SHEEP',
  PIG: 'PIG',
  COW: 'COW',

  // Products
  EGG: 'EGG',
  DUCK_FEATHER: 'DUCK_FEATHER',
  WOOL: 'WOOL',
  MILK: 'MILK',
  TRUFFLE: 'TRUFFLE',
  
  // Consumables
  FEED: 'FEED',
  FERTILIZER: 'FERTILIZER'
} as const;
export type ItemType = typeof ItemType[keyof typeof ItemType] | string;

export const ItemCategory = {
  SEED: 'SEED',
  CROP: 'CROP',
  ANIMAL: 'ANIMAL',
  PRODUCT: 'PRODUCT',
  CONSUMABLE: 'CONSUMABLE',
  MATERIAL: 'MATERIAL', 
  CRAFTED: 'CRAFTED',
  FOOD: 'FOOD'          
} as const;
export type ItemCategory = typeof ItemCategory[keyof typeof ItemCategory] | string;

export enum ToolType {
  CURSOR = 'CURSOR',
  HOE = 'HOE',        
  WATER = 'WATER',    
  SEED = 'SEED',      
  FEED = 'FEED',      
  FERTILIZE = 'FERTILIZE', 
  GATHER = 'GATHER',     
  INTERACT = 'INTERACT', 
  HARVEST = 'HARVEST', 
  DESTROY = 'DESTROY' 
}

export enum SoilState {
  UNTILLED = 'UNTILLED', 
  TILLED = 'TILLED',     
}

export enum TerrainType {
  PLAINS = 'PLAINS',
  MOUNTAIN = 'MOUNTAIN',
  WATER = 'WATER'
}

export enum BiomeType {
  GRASSLAND = 'GRASSLAND',
  FOREST = 'FOREST',
  DESERT = 'DESERT'
}

export enum VisibilityState {
  HIDDEN = 'HIDDEN',
  VISIBLE = 'VISIBLE'
}

export enum GamePhase {
  MAIN_MENU = 'MAIN_MENU',
  GAME_SETUP = 'GAME_SETUP',
  LOADING = 'LOADING',
  SPAWN_SELECTION = 'SPAWN_SELECTION',
  PLAYING = 'PLAYING'
}

export enum DiscoveryType {
  NONE = 'NONE',
  RUIN = 'RUIN',
  WONDER = 'WONDER',
  RESOURCE_CACHE = 'RESOURCE_CACHE',
  ANOMALY = 'ANOMALY'
}

export interface TerrainRatios {
    water: number;
    plains: number;
    mountain: number;
}

export interface MapConfig {
  width: number;
  height: number;
  terrainRatios: TerrainRatios;
  resourceRichness: number;
  mysteryFrequency: number;
  seed: string;
}

export interface CellData {
  id: string;
  x: number;
  y: number;
  type: CellType;
  soilState: SoilState;
  isWatered: boolean; 
  fertilizerTurns?: number; 
  item?: ItemType;
  growth: number; 
  currentStage: number; 
  witheringCount: number; 
  readyToHarvest: boolean; 
  productReady?: boolean; 
  productCount?: number; 
  happiness?: number; 
  fedToday?: boolean;
  interactedToday?: boolean; 
  workerId?: string | null; 
  terrain: TerrainType;
  biome: BiomeType;
  fertility: number; 
  resourceValue: number; 
  resourceAmount: number; 
  visibility: VisibilityState;
  discoveryType: DiscoveryType;
  isDiscoveryRevealed: boolean;
  landmarkDescription?: string;
  ownerId: string | null;
}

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

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'system' | 'ai' | 'event';
}

export interface TechNode {
  id: string;
  name: string;
  description: string;
  cost: { gold: number; wood: number };
  prerequisites: string[];
}

export interface BuildingCost {
  gold: number;
  wood: number;
}

export interface ProcessingRecipe {
  inputs: { item: ItemType; count: number }[];
  outputs: { item: ItemType; count: number }[];
  actionLogPrefix: string; 
}

export interface BuildingDef {
  type: CellType;
  name: string;
  category: BuildingCategory;
  cost: BuildingCost;
  description: string;
  effectDescription: string;
  requiredTech?: string;
  allowedTerrains?: TerrainType[];
  forbiddenTerrains?: TerrainType[];
  workerCapacity: number; 
  storageBonus?: number;
  processingRecipe?: ProcessingRecipe;
  iconName?: string; // New: For dynamic icons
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
  iconName?: string; // New: For dynamic icons
}

export interface TerrainDef {
  type: TerrainType;
  name: string;
  buildable: boolean;
  description: string;
}

export interface WorkerData {
  id: string;
  name: string;
  assignedCellId: string | null;
}

export interface QuestData {
  id: string;
  title: string;
  description: string;
  isCompleted: boolean;
  reward: Partial<ResourceState>;
}

export interface NetworkState {
  isConnected: boolean;
  roomId: string | null;
  playerCount: number;
  lastSyncTime: string | null;
}

// AI Mod Pack Type
export interface AIModPack {
  packId: string;
  packName: string;
  items: ItemDef[];
  buildings: BuildingDef[];
  techs: TechNode[];
}

export interface GameState {
  grid: CellData[][];
  resources: ResourceState;
  selectedCell: { x: number; y: number } | null;
  logs: LogEntry[];
  day: number;
  tickCount: number; 
  resourceHistory: { tick: number; gold: number; wood: number; pop: number }[];
  gamePhase: GamePhase;
  playerId: string;
  unlockedTechs: string[];
  selectedTool: ToolType;
  selectedSeed: ItemType | null; 
  mapConfig: MapConfig;
  hasBase: boolean; 
  workers: WorkerData[];
  quests: QuestData[];
  network: NetworkState;
  activeMods: AIModPack[]; // New: Track active mods
}

export interface GameAction {
  type: string;
  payload?: any;
}
