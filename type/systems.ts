
import { WeatherType, SeasonType, ItemType, FoodTag } from './enums';
import { ResourceState, ItemDef } from './items';
import { BuildingDef } from './buildings';
import { WorkerRPGData } from './rpg';
import { WorkerNarrativeState } from './narrative'; // Import new type

export interface LootEntry {
    itemId: string;
    min: number;
    max: number;
    chance: number; 
}

export interface SeasonalStats {
    season: number;
    buildingsConstructed: number;
    buildingsDemolished: number;
    landExpanded: number;
    workersHired: number;
    workersFired: number;
    agricultureYield: number; 
    husbandryYield: number;   
    fishingYield: number;     
    miningYield: number;      
    tier1Crops: number; 
    tier2Crops: number; 
    tier3Crops: number; 
    tradeRevenue: number;
    tradeExpense: number;
    itemProduction: Record<string, number>; 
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
    funds_claimed?: boolean; 
}

export interface RoomListing {
    room_code: string;
    room_name: string; 
    host_id: string;
    created_at: string;
    player_count?: number; 
}

export interface TraitEffect {
    maxSatietyMod?: number; 
    consumptionMod?: number; 
    workSpeedMod?: number; 
    happinessMod?: number;
    
    // --- Economy ---
    salaryMod?: number;       // 薪资倍率 (e.g. 1.2 = +20%)
    maintenanceMod?: number;  // 维护费倍率 (e.g. 0.8 = -20%)
    
    // --- Behavior ---
    breakChance?: number;     // 工作时破坏设施的概率 (0-1)
    socialAura?: number;      // 社交光环 (影响同房间其他人心情)
    
    // --- RPG/Combat ---
    combatStatsMod?: {
        atk?: number; // %
        def?: number; // %
        hp?: number;  // %
        crit?: number; // Flat
        dodge?: number; // Flat
    };
    
    // --- Production ---
    doubleDropChance?: number; // 双倍产出概率
    failureChance?: number;    // 产出失败概率
}

export interface TraitDef {
    id: string;
    name: string;
    description: string;
    effects: TraitEffect;
    color: string;
}

export interface PersonalityDef {
    id: string;
    name: string;
    description: string;
    mbtiOptions?: string[]; // DB Loaded MBTI options
    // 行为逻辑标记，用于 AI 决策树
    behaviorFlags?: {
        staminaThreshold?: number; // 休息阈值 (默认 20%)
        workaholic?: boolean;      // 是否拒绝休息
        slacker?: boolean;         // 是否偷懒
        socialNeed?: 'HIGH' | 'LOW' | 'NONE'; // 社交需求
        environmentPref?: 'TECH' | 'NATURE' | 'QUIET' | 'CLEAN'; // 环境偏好
    };
}

export type WorkerRarity = 'R' | 'SR' | 'SSR' | 'UR';

export interface ResumeJob {
    company: string;   // e.g. "皇家史莱姆养殖场"
    title: string;     // e.g. "粘液收集员"
    duration: string;  // e.g. "2年"
    desc: string;      // e.g. "因为试图喝掉产品而被开除"
}

export interface WorkerProfile {
    mbti: string;           // e.g. "INTJ"
    bio?: {                 // AI Generated Resume
        pastJobs: ResumeJob[]; // History based on age
        leaveReason: string;   // Why they left the last job / came here
        motto: string;         // Personal quote
        secrets: string[];     // Changed from single secret to array
        backstory?: string[];  // NEW: Hidden plot fragments based on rarity
    };
}

export interface WorkerData {
  id: string;
  name: string;
  assignedCellId: string | null; // 工作单元格
  homeCellId: string | null;     // 新增：居住单元格（床位）ID
  personality: string; 
  rarity: WorkerRarity; // 新增：品质
  
  gender: '男' | '女';
  age: number;
  birthday?: { season: SeasonType, day: number }; // NEW: Birthday
  height: number; 
  weight: number; 
  hairColor: string;
  traits: string[]; 
  recruitCost: number; 
  avatarRef: number; 
  
  profile?: WorkerProfile; // NEW: Social Profile
  narrative?: WorkerNarrativeState; // NEW: Narrative Engine State

  // Stamina System (Stamina 2.0)
  stamina: number;      // 新增：当前体力
  maxStamina: number;   // 新增：体力上限
  
  // Satiety System
  satiety: number;      
  maxSatiety: number;   
  starvationDays: number; 
  
  // Health & Mood System
  health: number; 
  maxHealth: number; 
  mood: number; 
  consecutiveWorkDays: number; // Current streak (resets on rest)
  daysEmployed: number;        // NEW: Total days employed (Cumulative)
  
  status: 'ACTIVE' | 'SICK' | 'HOSPITALIZED' | 'UNPAID'; // 新增 UNPAID 状态

  favoriteFood: ItemType; 
  likedTags: FoodTag[];    
  dislikedTags: FoodTag[]; 
  
  rpg: WorkerRPGData;

  diaryHistory: { day: number; content: string }[]; 
  dialogueQueue?: string[];
}

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'system' | 'ai' | 'event';
  severity?: 'normal' | 'warning' | 'critical' | 'success'; 
  cellId?: string; 
  workerId?: string; 
  isSticky?: boolean; 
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
    currentSheetId?: string; 
    cursorX?: number;
    cursorY?: number;
    isAfk?: boolean; 
}

export interface TurnState {
    votes: string[]; 
    forceTimerStart: string | null; 
    strikes: Record<string, number>; 
    turnNumber: number;
}

export interface NetworkState {
  isConnected: boolean;
  roomId: string | null;
  roomName?: string | null; 
  hostId: string | null; 
  isHost: boolean; 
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
    seasonDay: number; 
}

export interface EffectEvent {
    id: string;
    cellId: string;
    type: 'RESOURCE' | 'CHAT' | 'EMOJI';
    content: string; 
    style?: 'positive' | 'negative' | 'neutral';
    icon?: string; 
    createdAt: number;
}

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
    category?: 'KITCHEN' | 'SMITHY' | 'WORKSHOP'; // NEW FIELD
    tags: FoodTag[];
    unlockCondition?: string;
    craftTime?: number;
}
