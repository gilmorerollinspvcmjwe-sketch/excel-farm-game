
import { GamePhase, CellType, ToolType, ItemType, AIProvider, MapOverlay } from './enums';
import { CellData, ZoneData } from './buildings';
import { ResourceState } from './items';
import { LogEntry, WorkerData, QuestData, NetworkState, AIModPack, EnvironmentState, EffectEvent, SeasonalStats } from './systems';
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
  userEmail?: string | null; // NEW: Track logged in user email
  unlockedTechs: string[];
  selectedTool: ToolType;
  selectedSeed: ItemType | null; 
  selectedBuilding: CellType | null; // NEW: Track building to place
  mapConfig: MapConfig;
  hasBase: boolean; 
  workers: WorkerData[];
  candidates: WorkerData[];
  lastTavernRefreshDay: number;
  quests: QuestData[];
  network: NetworkState;
  activeMods: AIModPack[];
  environment: EnvironmentState;
  clipboard: ClipboardContent | null;
  zones: ZoneData[];
  activeEffects: EffectEvent[];
  hotbar: (string | null)[]; // NEW: Stores ItemType or ToolType IDs for the belt (8 slots)
  aiProvider: AIProvider; // NEW: Selected AI Model Provider
  overlayMode: MapOverlay; // NEW: Global map overlay state

  // Seasonal Report State
  showReport: boolean;
  seasonalStartGold: number; // Snapshot of gold at the start of the season
  currentSeasonStats: SeasonalStats; // Track stats for the current season
  statsHistory: SeasonalStats[]; // History of past reports
  reportData?: {
      headline: string;
      gossip: string;
      luckyTip: string;
      stats: SeasonalStats;
  };
}
