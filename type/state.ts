import { GamePhase, CellType, ToolType, ItemType, AIProvider, MapOverlay } from './enums';
import { CellData, ZoneData } from './buildings';
import { ResourceState } from './items';
import { LogEntry, WorkerData, NetworkState, AIModPack, EnvironmentState, EffectEvent, SeasonalStats } from './systems';
import { QuestInstance } from './quests';
import { MapConfig } from './map';
import { Expedition } from './rpg';
import { SocialState } from './social';

export interface ClipboardContent {
    width: number;
    height: number;
    cells: {
        dx: number;
        dy: number;
        type: CellType;
    }[];
}

export interface TutorialState {
    isActive: boolean;
    scriptId: string; // 'FARMING' | 'RANCHING' | 'HR'
    stepIndex: number;
    isComplete: boolean;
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
  userEmail?: string | null; 
  unlockedTechs: string[];
  selectedTool: ToolType;
  selectedSeed: ItemType | null; 
  selectedBuilding: CellType | null; 
  movingSourceId: string | null; // NEW: Track source for relocation
  mapConfig: MapConfig;
  hasBase: boolean; 
  workers: WorkerData[];
  candidates: WorkerData[];
  lastTavernRefreshDay: number;
  tavernManualRefreshCount: number; // NEW: Track manual refreshes for pricing
  
  // --- RECRUITMENT (GLOBALIZED) ---
  interviewTarget: WorkerData | null; // Globalize this for Modal reliability

  // --- QUEST SYSTEM ---
  quests: QuestInstance[]; 
  completedQuestIds: string[]; 

  // --- RPG SYSTEM (NEW) ---
  activeExpeditions: Expedition[];

  // --- SOCIAL SYSTEM (NEW) ---
  social: SocialState;

  network: NetworkState;
  activeMods: AIModPack[];
  environment: EnvironmentState;
  clipboard: ClipboardContent | null;
  zones: ZoneData[];
  activeEffects: EffectEvent[];
  hotbar: (string | null)[]; 
  aiProvider: AIProvider; 
  overlayMode: MapOverlay; 

  // Seasonal Report State
  showReport: boolean;
  seasonalStartGold: number; 
  currentSeasonStats: SeasonalStats; 
  statsHistory: SeasonalStats[]; 
  reportData?: {
      headline: string;
      gossip: string;
      luckyTip: string;
      stats: SeasonalStats;
  };

  // --- NEW: TUTORIAL STATE ---
  tutorial: TutorialState;
}