
import { WeatherType, SeasonType, ItemType } from './enums';
import { ResourceState, ItemDef } from './items';
import { BuildingDef } from './buildings';

export interface WorkerData {
  id: string;
  name: string;
  assignedCellId: string | null;
  personality: string; 
  
  // Bio Stats (New)
  gender: '男' | '女';
  age: number;
  height: number; // cm
  weight: number; // kg
  hairColor: string;
  traits: string[]; // Trait IDs
  recruitCost: number; // New: Cost to hire this worker
  
  // Satiety System
  satiety: number;      // Current fullness (0-20 + mods)
  maxSatiety: number;   // Max capacity (Calculated based on traits)
  starvationDays: number; // Consecutive days at 0 satiety
  
  // Preferences
  favoriteFood: ItemType; 
  
  // Narrative
  diaryHistory: { day: number; content: string }[]; 
  dialogueQueue?: string[];
}

export interface QuestData {
  id: string;
  title: string;
  description: string;
  isCompleted: boolean;
  reward: Partial<ResourceState>;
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

export interface NetworkState {
  isConnected: boolean;
  roomId: string | null;
  playerCount: number;
  lastSyncTime: string | null;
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
