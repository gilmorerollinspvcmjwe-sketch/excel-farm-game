
import { GamePhase, CellType, ToolType, ItemType, AIProvider, MapOverlay } from './enums';
import { CellData, ZoneData } from './buildings';
import { ResourceState } from './items';
import { LogEntry, WorkerData, NetworkState, AIModPack, EnvironmentState, EffectEvent, SeasonalStats, ResearchProgress, ResearchPointsState } from './systems';
import { QuestInstance } from './quests';
import { MapConfig } from './map';
import { Expedition } from './rpg';
import { SocialState } from './social';
import { Merchant } from './merchant';
import { CultureState } from './culture';
import { ActivePolicy } from './policy'; // New Import
import { VisitorData, VisitorEconomyState, VisitorQuest, RecruitCandidate, VisitorRequest, VisitorDashboardData, BuildingStorageState } from './visitor'; // Visitor System Import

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

export interface CheatState {
    enabled: boolean;
    uiOpen: boolean;
    infiniteStamina: boolean;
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
  movingSourceId: string | null; 
  mapConfig: MapConfig;
  hasBase: boolean; 
  workers: WorkerData[];
  candidates: WorkerData[];
  lastTavernRefreshDay: number;
  tavernManualRefreshCount: number; 
  
  // --- RECRUITMENT ---
  interviewTarget: WorkerData | null; 
  targetAssignmentCellId: string | null; 

  // --- QUEST SYSTEM ---
  quests: QuestInstance[]; 
  completedQuestIds: string[]; 

  // --- RPG SYSTEM ---
  activeExpeditions: Expedition[];

  // --- SOCIAL SYSTEM ---
  social: SocialState;

  // --- MERCHANT SYSTEM ---
  merchant: Merchant | null; // NEW FIELD

  // --- VISITOR SYSTEM ---
  visitors: VisitorData[]; // Visitor System
  visitorEconomy: VisitorEconomyState; // Visitor Economy
  visitorQuests: VisitorQuest[]; // Visitor Quests
  recruitCandidates: RecruitCandidate[]; // Visitor Recruitment
  visitorRequests: VisitorRequest[]; // Visitor Requests
  visitorStatistics: VisitorDashboardData; // Visitor Statistics
  buildingStorages: BuildingStorageState; // Building Storage Areas

  // --- CHEAT SYSTEM ---
  cheatMode: CheatState;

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

  // --- TUTORIAL STATE ---
  tutorial: TutorialState;

  // --- TECH SYSTEM ---
  techBonuses?: {
    global?: Record<string, number>;
    categories?: Record<string, Record<string, number>>;
  };
  unlockedMechanics?: string[];
  
  // --- RESEARCH SYSTEM ---
  currentResearch: ResearchProgress | null;  // 当前研究进度
  researchPoints: ResearchPointsState;        // 研究点数状态
  
  // --- CULTURE & POLICY SYSTEM ---
  cultureState: CultureState;                // 文化值状态
  unlockedPolicies: string[];                // 已解锁政策ID列表
  activePolicies: ActivePolicy[];            // 激活的政策列表

  // --- TECH EFFECTS ---
  passiveIncome?: Record<string, number>;
}
