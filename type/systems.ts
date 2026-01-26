
import { WeatherType, SeasonType, ItemType, FoodTag } from './enums';
import { ResourceState, ItemDef } from './items';
import { BuildingDef } from './buildings';
import { WorkerRPGData } from './rpg';

// 掉落表条目定义
export interface LootEntry {
    itemId: string;
    min: number;
    max: number;
    chance: number; // 0-1
}

export interface SeasonalStats {
    season: number;
    buildingsConstructed: number;
    buildingsDemolished: number;
    landExpanded: number;
    workersHired: number;
    workersFired: number;
    
    // Detailed Yields
    agricultureYield: number; // Crops
    husbandryYield: number;   // Animal Products
    fishingYield: number;     // Fish
    miningYield: number;      // Stones, Ores, Foraging
    
    // Quality Tracking
    tier1Crops: number; // Common
    tier2Crops: number; // Uncommon/Rare
    tier3Crops: number; // Legendary
    
    tradeRevenue: number;
    tradeExpense: number;
    itemProduction: Record<string, number>; // Track specific item counts
}

export interface MarketOrder {
    id: string;
    room_code: string;
    seller_id: string;
    seller_name: string;
    item_type: ItemType;
    amount: number;
    price_per_unit: number;
    status: 'OPEN' | 'COMPLETED' | 'CANCELLED';
    created_at: string;
    funds_claimed?: boolean; // New field for claiming funds
}

export interface RoomListing {
    room_code: string;
    room_name: string; // New: Room Name
    host_id: string;
    created_at: string;
    player_count?: number; // Optional, if we can fetch it
}

export interface TraitDef {
    id: string;
    name: string;
    description: string;
    effects: {
        maxSatietyMod?: number; // Additive
        consumptionMod?: number; // Multiplier
        workSpeedMod?: number; // Multiplier (Future use)
        happinessMod?: number; // Additive base
    };
    color: string;
}

export interface WorkerData {
  id: string;
  name: string;
  assignedCellId: string | null;
  personality: string; 
  
  // Bio Stats
  gender: '男' | '女';
  age: number;
  height: number; // cm
  weight: number; // kg
  hairColor: string;
  traits: string[]; // Trait IDs
  recruitCost: number; 
  avatarRef: number; // New: Reference ID for avatar image (1-50)
  
  // Satiety System
  satiety: number;      // Current fullness (0-20 + mods)
  maxSatiety: number;   // Max capacity (Calculated based on traits)
  starvationDays: number; // Consecutive days at 0 satiety
  
  // Health & Mood System (New)
  health: number; // 0-100
  maxHealth: number; // 100 default
  mood: number; // 0-100
  consecutiveWorkDays: number;
  status: 'ACTIVE' | 'SICK' | 'HOSPITALIZED'; 

  // Preferences
  favoriteFood: ItemType; 
  likedTags: FoodTag[];    // NEW: Tastes they love
  dislikedTags: FoodTag[]; // NEW: Tastes they hate
  
  // RPG Extension (Step 2)
  rpg: WorkerRPGData;

  // Narrative
  diaryHistory: { day: number; content: string }[]; 
  dialogueQueue?: string[];
}

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'system' | 'ai' | 'event';
  severity?: 'normal' | 'warning' | 'critical' | 'success'; // 严重程度：决定看板显示和颜色
  cellId?: string; // 关联的地块，用于点击跳转
  workerId?: string; // 关联的员工
  isSticky?: boolean; // 是否置顶
}

export interface TechNode {
  id: string;
  name: string;
  description: string;
  cost: { gold: number; wood: number };
  prerequisites: string[];
}

export interface OnlinePlayer {
    uid: string;
    nickname: string;
    avatarRef: number;
    isOnline: boolean;
    lastActive: string;
    currentSheetId?: string; // For "Ghost Cursor" later
    cursorX?: number;
    cursorY?: number;
    isAfk?: boolean; // New: AFK Flag
}

export interface TurnState {
    votes: string[]; // Player IDs who are ready
    forceTimerStart: string | null; // ISO Timestamp when 75% reached
    strikes: Record<string, number>; // Consecutive forced turns count
    turnNumber: number;
}

export interface NetworkState {
  isConnected: boolean;
  roomId: string | null;
  roomName?: string | null; // New: Current room name
  hostId: string | null; // Source of Truth for who is running simulation
  isHost: boolean; // Derived helper (hostId === myId)
  activePlayers: OnlinePlayer[];
  lastSyncTime: string | null;
  turnState?: TurnState; 
}

export interface AIModPack {
  packId: string;
  packName: string;
  items: ItemDef[];
  buildings: BuildingDef[];
  techs: TechNode[];
}

export interface EnvironmentState {
    currentWeather: WeatherType;
    nextWeather: WeatherType;
    disasterActive: boolean;
    currentSeason: SeasonType;
    seasonDay: number; // 1-10
}

export interface EffectEvent {
    id: string;
    cellId: string;
    type: 'RESOURCE' | 'CHAT' | 'EMOJI';
    content: string; // "+2 Wheat" or "I'm tired..."
    style?: 'positive' | 'negative' | 'neutral';
    icon?: string; // Optional icon name
    createdAt: number;
}

// --- NEW COOKING SYSTEM INTERFACES ---

export interface FoodTagDef {
    id: FoodTag;
    name: string;
    category: 'FLAVOR' | 'TEMP' | 'TYPE' | 'STYLE';
    description?: string;
}

export interface RecipeDef {
    id: string;
    name: string;
    description?: string;
    inputs: { item: ItemType, count: number }[];
    outputItemId: ItemType;
    baseStats: {
        calories: number;
        delicacy: number;
        cost: number;
    };
    tags: FoodTag[];
    unlockCondition?: string;
    craftTime?: number;
}
