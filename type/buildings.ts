
import { 
  CellType, 
  BuildingCategory, 
  TerrainType, 
  SoilState, 
  ItemType, 
  BiomeType, 
  VisibilityState, 
  DiscoveryType, 
  DisasterType, 
  ZonePolicy, 
  HazardType 
} from './enums';

export interface ZoneData {
    id: string;
    name: string;
    color: string;
    policy: ZonePolicy;
    cells: string[];
}

export interface MergeData {
    masterId: string | null;
    isMaster: boolean;
    width: number;
    height: number;
    memberCells: string[];
}

export interface ConstructionData {
    targetBuildingType: CellType;
    currentProgress: number; 
    totalDuration: number;   
}

export interface FishingData {
    activeBait: ItemType | null;
    catchTimer: number; // Days remaining
    caughtItem: ItemType | null;
    isFishing: boolean;
}

export interface ProcessingData {
    recipeId: string;
    currentProgress: number;
    maxProgress: number;
    outputItem: ItemType;
    isWorking: boolean;
}

// NEW: Animal Individual State
export interface AnimalState {
    age: number;
    maxAge: number; // Death day
    health: number;
    sickness: string | null;
    name?: string;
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
  manureCount?: number; 
  
  // Feed Trough System
  troughAmount?: number;
  troughCapacity?: number;

  animalState?: AnimalState; // NEW: Individual Data

  workerId?: string | null; 
  terrain: TerrainType;
  biome: BiomeType;
  hazardType?: HazardType;    
  hazardDurability?: number; 
  temperature?: number;       
  fertility: number; 
  resourceValue: number; 
  resourceAmount: number; 
  visibility: VisibilityState;
  discoveryType: DiscoveryType;
  isDiscoveryRevealed: boolean;
  landmarkDescription?: string;
  ownerId: string | null; 
  collaborators?: string[]; 
  disasterType?: DisasterType;
  disasterDurability?: number;
  mergeData?: MergeData;
  constructionData?: ConstructionData;
  zoneId?: string;
  preferredSeed?: ItemType;
  fishingData?: FishingData; 
  processingData?: ProcessingData; 
  dungeonId?: string; // NEW: Track which dungeon this entrance leads to
}

export interface BuildingCost {
  gold: number;
  wood: number;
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
  iconName?: string;
  buildTime: number; 
}

export interface FacilityEntry {
    id: string;
    type: CellType;
    name: string;
    coordinates: { x: number; y: number };
    zoneId?: string;
    workerId?: string | null;
    status: 'ACTIVE' | 'IDLE' | 'BLOCKED' | 'HAZARD' | 'CONSTRUCTION';
    efficiency: number; // 0-100+
    progress: number; // 0-100
    config?: string; // Display string for current item/recipe
    item?: ItemType; // For filtering
}
