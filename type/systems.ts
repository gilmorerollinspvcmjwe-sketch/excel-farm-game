
import { WeatherType } from './enums';
import { ResourceState, ItemDef } from './items';
import { BuildingDef } from './buildings';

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
}
