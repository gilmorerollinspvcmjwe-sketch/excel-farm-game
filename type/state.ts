
import { GamePhase, CellType, ToolType, ItemType } from './enums';
import { CellData, ZoneData } from './buildings';
import { ResourceState } from './items';
import { LogEntry, WorkerData, QuestData, NetworkState, AIModPack, EnvironmentState } from './systems';
import { MapConfig } from './map';

export interface ClipboardContent {
    width: number;
    height: number;
    cells: {
        dx: number;
        dy: number;
        type: CellType;
    }[];
}

export interface GameState {
  grid: CellData[][];
  resources: ResourceState;
  selectedCells: { x: number; y: number }[]; 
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
  activeMods: AIModPack[];
  environment: EnvironmentState;
  clipboard: ClipboardContent | null;
  zones: ZoneData[];
}
