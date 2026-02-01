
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
    mode?: 'BUILD' | 'DEMOLISH' | 'UPGRADE' | 'RELOCATE';
}

export interface FishingData {
    activeBait: ItemType | null;
    catchTimer: number; 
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

export interface AnimalState {
    age: number;
    maxAge: number; 
    health: number;
    sickness: string | null;
    name?: string;
}

export interface CellData {
  id: string;
  x: number;
  y: number;
  type: CellType;
  level: number;       // 新增：建筑等级 (1: 木屋, 2: 公寓, 3: 豪华公寓)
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
  
  troughAmount?: number;
  troughCapacity?: number;

  animalState?: AnimalState; 

  workerId?: string | null; // 历史遗留：主要负责工人的ID
  workerIds?: string[];    // 新增：协作工人ID列表 (用于多人协作建筑)
  residentIds?: string[];  // 新增：居住者ID列表 (用于居住建筑)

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
  dungeonId?: string; 
  
  // Runtime status
  isPaused?: boolean; // 新增：是否被玩家手动暂停或因欠费停摆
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
  maintenanceCost: number; // 新增：每日维护费 (金币)
  description: string;
  effectDescription: string;
  requiredTech?: string;
  allowedTerrains?: TerrainType[];
  forbiddenTerrains?: TerrainType[];
  workerCapacity: number; 
  residentCapacity?: number; // 新增：居住床位上限
  popCapBonus?: number;      // 新增：对总人口上限的贡献值
  storageBonus?: number;
  iconName?: string;
  buildTime: number; 
  // NEW: Custom upgrade costs for specific levels (Level 1->2, 2->3)
  upgradeCosts?: { gold: number, wood: number }[]; 
}

export interface FacilityEntry {
    id: string;
    type: CellType;
    name: string;
    coordinates: { x: number; y: number };
    zoneId?: string;
    workerId?: string | null;
    status: 'ACTIVE' | 'IDLE' | 'BLOCKED' | 'HAZARD' | 'CONSTRUCTION' | 'SHUTDOWN'; // Added SHUTDOWN
    efficiency: number; 
    progress: number; 
    config?: string; 
    item?: ItemType; 
}
