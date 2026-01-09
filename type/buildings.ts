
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
  ZonePolicy 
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

// New Interface for Fishing State
export interface FishingData {
    activeBait: ItemType | null;
    catchTimer: number; // Days remaining
    caughtItem: ItemType | null;
    isFishing: boolean;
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
  disasterType?: DisasterType;
  disasterDurability?: number;
  mergeData?: MergeData;
  constructionData?: ConstructionData;
  zoneId?: string;
  preferredSeed?: ItemType;
  fishingData?: FishingData; // New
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
