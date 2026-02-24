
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
  HazardType,
  RoadLevel,
  ZonePolicy
} from './enums';
import { AquacultureData } from './aquaculture';

export interface ZoneData {
    id: string;
    name: string;
    color: string;
    zoneType: ZonePolicy;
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
    lastFedResetTick?: number;  // 防止 fedToday 重复重置
    lastWaterResetTick?: number;  // 防止 isWatered 重复重置
}

// NEW: Infrastructure (Roads/Misc) Task Data
export interface InfrastructureTask {
    type: 'ROAD';           // Task Type
    targetLevel: RoadLevel; // Target Road Level
    progress: number;       // Current Effort
    totalWork: number;      // Total Effort Required
    status: 'PENDING' | 'WORKING' | 'PAUSED';
    workerIds?: string[];   // Workers who contributed this turn (for visuals)
}

// NEW: Logistics Calculation Data (Cached on Cell)
export interface LogisticsData {
    hubId: string | null;      // Which warehouse serves this cell
    distance: number;          // Path distance to warehouse
    efficiency: number;        // 0.0 - 1.0 (Based on Hub load)
    lastLoad: number;          // Last calculated transport load
    parentId?: string | null;  // NEW: upstream node ID for visualization
    pathCost?: number;         // NEW: Exact cost from hub
}

// NEW: Output Slot for produced goods awaiting transport
export interface OutputSlot {
    item: ItemType;
    count: number;
}

export interface CellData {
  id: string;
  x: number;
  y: number;
  type: CellType;
  level: number;       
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
  
  // Heating System
  fuelAmount?: number; 

  animalState?: AnimalState; 

  workerId?: string | null; 
  workerIds?: string[];    
  residentIds?: string[];  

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
  isPaused?: boolean; 
  
  // NEW: Logistics
  logistics?: LogisticsData;
  outputSlots?: OutputSlot[]; // CHANGED: Array for multi-slot storage (Max 10)
  
  // NEW: Road Infrastructure
  roadLevel: RoadLevel; 
  
  // NEW: Parallel Infrastructure Task (Does not block main building)
  infrastructureTask?: InfrastructureTask;
  
  // 防止重复重置的标记字段
  lastFedResetTick?: number;
  lastWaterResetTick?: number;
  
  // --- AQUACULTURE ---
  aquacultureData?: AquacultureData;
  
  // --- VISITOR SYSTEM ---
  visitorInventory?: Record<string, number>; // 消费建筑专用库存
}

export interface BuildingCost {
  gold: number;
  wood: number;
  stone?: number;
}

export interface BuildingDef {
  type: CellType;
  name: string;
  category: BuildingCategory;
  cost: BuildingCost;
  maintenanceCost: number; 
  description: string;
  effectDescription: string;
  requiredTech?: string;
  allowedTerrains?: TerrainType[];
  forbiddenTerrains?: TerrainType[];
  workerCapacity: number; 
  residentCapacity?: number; 
  popCapBonus?: number;      
  storageBonus?: number;
  iconName?: string;
  buildTime: number; 
  upgradeCosts?: { gold: number, wood: number }[]; 
  
  // NEW: Logistics Params
  transportCapacity?: number; // For Warehouses (Base capacity)
  transportLoad?: number;     // Base load per tick for producers
  
  // NEW: Culture Output
  cultureOutput?: number;      // Daily culture points output
}

export interface FacilityEntry {
    id: string;
    type: CellType;
    name: string;
    coordinates: { x: number; y: number };
    zoneId?: string;
    workerId?: string | null;
    status: 'ACTIVE' | 'IDLE' | 'BLOCKED' | 'HAZARD' | 'CONSTRUCTION' | 'SHUTDOWN'; 
    efficiency: number; 
    progress: number; 
    config?: string; 
    item?: ItemType; 
}
