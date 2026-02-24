
import { useState, useEffect } from 'react';
import { 
    GameState, 
    GamePhase, 
    MapConfig, 
    ItemType, 
    ToolType, 
    WeatherType, 
    AIModPack, 
    VisibilityState, 
    SeasonType, 
    AIProvider,
    CellType,
    MapOverlay,
    SoilState
} from '../types';
import * as NetworkSystem from '../systems/networkSystem';
import * as MapGenerator from '../systems/mapGenerator';
import * as EnvironmentSystem from '../systems/environmentSystem';
import * as QuestSystem from '../systems/questSystem'; 
import { registerItem } from '../data/items';
import { registerBuilding, registerTech } from '../data/gameData';
import { getCurrentUser } from '../services/authService';
import * as WorkerSystem from '../systems/workerSystem';
import { createEquipmentInstance } from '../systems/rpg/equipmentSystem';

const defaultMapConfig: MapConfig = {
    width: 20,
    height: 15,
    terrainRatios: { water: 20, plains: 60, mountain: 20, desert: 0, snow: 0 },
    resourceRichness: 5,
    mysteryFrequency: 2,
    hazardDensity: 5,
    seed: 'init_seed_' + Date.now()
};

const initialStats = {
    season: 1,
    buildingsConstructed: 0,
    buildingsDemolished: 0,
    landExpanded: 0,
    workersHired: 0,
    workersFired: 0,
    
    agricultureYield: 0,
    husbandryYield: 0,
    fishingYield: 0,
    miningYield: 0,

    tier1Crops: 0,
    tier2Crops: 0,
    tier3Crops: 0,
    
    tradeRevenue: 0,
    tradeExpense: 0,
    itemProduction: {} 
};

// PERSISTENCE LOGIC (Fallback for Guest)
const getGuestPlayerId = () => {
    try {
        const stored = localStorage.getItem('EXCEL_FARM_PLAYER_ID');
        if (stored) return stored;
        
        const newId = 'PLAYER_' + Math.random().toString(36).substr(2, 5).toUpperCase();
        localStorage.setItem('EXCEL_FARM_PLAYER_ID', newId);
        return newId;
    } catch (e) {
        return 'PLAYER_' + Math.random().toString(36).substr(2, 5).toUpperCase();
    }
};

const getInitialState = (config: MapConfig = defaultMapConfig): GameState => ({
    grid: [], 
    resources: {
      gold: 600, 
      wood: 250,
      stamina: 100,
      maxStamina: 100,
      inventory: { 
          [ItemType.WHEAT_SEED]: 2,
          [ItemType.SKILL_BOOK_HEAL]: 1 // NEW: Starter Skill Book
      },
      equipment: [], // Initial empty vault
      foodAllowList: {}, 
      storageUsed: 2,
      storageCapacity: 50, 
      population: 0,
      maxPopulation: 5,
      satisfaction: 80,
    },
    selectedCells: [],
    logs: [],
    tickCount: 0,
    day: 1,
    resourceHistory: [],
    gamePhase: GamePhase.MAIN_MENU,
    playerId: getGuestPlayerId(), 
    userEmail: null,
    unlockedTechs: [],
    
    // Research System
    currentResearch: null,
    researchPoints: {
        current: 0,
        dailyIncome: 5,
        totalSpent: 0,
        totalEarned: 0
    },

    workers: [],
    candidates: [], 
    lastTavernRefreshDay: 0, 
    tavernManualRefreshCount: 0, // Initialize
    interviewTarget: null, // Init
    targetAssignmentCellId: null, // Init
    
    // Quest Init
    quests: [],
    completedQuestIds: [],

    // RPG System
    activeExpeditions: [],

    // Social System
    social: {
        posts: [],
        trending: [],
        unreadCount: 0,
        lastUpdateDay: 0,
        followingIds: []
    },

    // Merchant System
    merchant: null, // Initial merchant is null

    // Visitor System
    visitors: [],
    visitorEconomy: {
        totalRevenue: 0,
        totalExpenses: 0,
        totalProfit: 0,
        taxCollected: 0,
        revenueByCategory: {},
        totalVisitors: 0,
        visitorsByRarity: { R: 0, SR: 0, SSR: 0, UR: 0 },
        averageSpending: 0,
        averageSatisfaction: 0
    },
    visitorQuests: [],
    recruitCandidates: [],
    visitorRequests: [],
    visitorStatistics: {
        today: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' },
        thisWeek: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' },
        thisMonth: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' }
    },
    buildingStorages: {
        storages: [],
        dailyConsumption: {},
        lastUpdateDay: 0
    },

    // Cheat System
    cheatMode: { enabled: false, uiOpen: false, infiniteStamina: false },

    network: NetworkSystem.initialNetworkState,
    mapConfig: config,
    hasBase: false,
    selectedTool: ToolType.CURSOR,
    selectedSeed: ItemType.WHEAT_SEED,
    selectedBuilding: null,
    movingSourceId: null, // NEW
    activeMods: [], 
    environment: {
        currentWeather: WeatherType.SUNNY,
        nextWeather: WeatherType.SUNNY,
        disasterActive: false,
        currentSeason: SeasonType.SPRING,
        seasonDay: 1,
        weatherTempModifier: 5 // Default for Sunny
    },
    clipboard: null,
    zones: [],
    activeEffects: [],

    // Culture & Policy System
    cultureState: {
        current: 0,
        dailyIncome: 0,
        totalEarned: 0,
        totalSpent: 0
    },
    unlockedPolicies: [],
    activePolicies: [],

    hotbar: [
        ToolType.CURSOR,
        ToolType.HOE,
        ToolType.WATER,
        ItemType.WHEAT_SEED, 
        ToolType.HARVEST,
        ToolType.GATHER,
        ToolType.BUILD,
        null 
    ],
    aiProvider: AIProvider.DEEPSEEK,
    overlayMode: MapOverlay.NONE,
    showReport: false,
    seasonalStartGold: 600,
    reportData: undefined,
    currentSeasonStats: { ...initialStats },
    statsHistory: [],
    tutorial: {
        isActive: false,
        scriptId: '',
        stepIndex: 0,
        isComplete: false
    }
});

export function useGameInit() {
    const [state, setState] = useState<GameState>(getInitialState());

    // Check for Auth Session on Mount
    useEffect(() => {
        const checkAuth = async () => {
            const user = await getCurrentUser();
            if (user) {
                console.log("Auth: Found existing session", user.id);
                setState(prev => ({
                    ...prev,
                    playerId: user.id,
                    userEmail: user.email
                }));
            }
        };
        checkAuth();
    }, []);

    const setGamePhase = (phase: GamePhase) => setState(prev => ({ ...prev, gamePhase: phase }));
    const setAIProvider = (provider: AIProvider) => setState(prev => ({ ...prev, aiProvider: provider }));

    // Used for New Game
    const initializeGame = (config: MapConfig, activeMods: AIModPack[] = []) => {
        const currentAI = state.aiProvider; 
        const currentNetwork = state.network; 
        const currentPlayerId = state.playerId; 
        const currentUserEmail = state.userEmail;

        const newState = getInitialState(config);
        newState.aiProvider = currentAI;
        
        if (currentNetwork.isConnected) {
            newState.network = currentNetwork;
        } else {
            newState.network = NetworkSystem.initialNetworkState;
        }

        newState.playerId = currentPlayerId; 
        newState.userEmail = currentUserEmail;
        
        activeMods.forEach(mod => {
            mod.items.forEach(i => registerItem(i));
            mod.buildings.forEach(b => registerBuilding(b));
            mod.techs.forEach(t => registerTech(t));
        });

        newState.activeMods = activeMods;
        newState.gamePhase = GamePhase.LOADING;
        
        newState.environment.currentWeather = WeatherType.SUNNY;
        newState.environment.nextWeather = EnvironmentSystem.generateNextWeather(WeatherType.SUNNY, SeasonType.SPRING);
        // Ensure consistent initial temp modifier
        newState.environment.weatherTempModifier = 5; 

        // Initialize Quests
        const questState = QuestSystem.initializeQuests(newState);
        
        // Add Starter Equipment to Vault
        const starterGearIds = ['RUSTY_SWORD', 'CLOTH_TUNIC', 'WORK_GLOVES', 'STRAW_HAT'];
        const starterGear = starterGearIds.map(id => createEquipmentInstance(id)).filter(i => i !== null) as any[];
        questState.resources.equipment = starterGear;

        setState(questState);

        setTimeout(() => {
            const { grid, suggestedStart } = MapGenerator.generateWorld(config);
            const startX = suggestedStart.x;
            const startY = suggestedStart.y;
            
            for(let ry = 0; ry < grid.length; ry++) {
                for(let rx = 0; rx < grid[0].length; rx++) {
                    if (Math.abs(ry - startY) <= 1 && Math.abs(rx - startX) <= 1) {
                         grid[ry][rx].ownerId = currentPlayerId;
                         grid[ry][rx].visibility = VisibilityState.VISIBLE;
                    } else {
                         grid[ry][rx].ownerId = null; 
                    }
                }
            }
            
            setState(prev => ({ 
                ...prev, 
                grid: grid,
                gamePhase: GamePhase.PLAYING,
                selectedCells: [{ x: startX, y: startY }],
                logs: [{
                    id: 'init',
                    timestamp: 'System',
                    message: activeMods.length > 0 
                        ? `欢迎来到新表格。已加载 ${activeMods.length} 个自定义模组。`
                        : '欢迎来到新表格。请点击下方“建设”或使用快捷键 7 建立你的农场。已发放新手装备包。',
                    type: 'system'
                }]
            }));
        }, 1000);
    };

    const startTutorial = (scriptId: string) => {
        // Pre-configured small map for tutorial
        const tutorialConfig: MapConfig = {
            width: 10,
            height: 10,
            terrainRatios: { water: 0, plains: 100, mountain: 0, desert: 0, snow: 0 },
            resourceRichness: 0,
            mysteryFrequency: 0,
            hazardDensity: 0,
            seed: 'TUTORIAL_SEED'
        };

        const currentAI = state.aiProvider; 
        const currentPlayerId = state.playerId; 

        const newState = getInitialState(tutorialConfig);
        newState.aiProvider = currentAI;
        newState.playerId = currentPlayerId;
        newState.gamePhase = GamePhase.PLAYING; 
        newState.hasBase = true; 
        
        newState.tutorial = {
            isActive: true,
            scriptId: scriptId,
            stepIndex: 0,
            isComplete: false
        };

        if (scriptId === 'FARMING') {
            newState.resources.inventory = { [ItemType.WHEAT_SEED]: 5 };
            newState.unlockedTechs = ['LOGISTICS_1']; 
            newState.hotbar = [ToolType.CURSOR, ToolType.HOE, ToolType.WATER, ItemType.WHEAT_SEED, ToolType.HARVEST, ToolType.GATHER, ToolType.BUILD, null];
        } else if (scriptId === 'RANCHING') {
            newState.resources.inventory = { [ItemType.CHICKEN]: 1, [ItemType.FEED]: 10 };
            newState.resources.gold = 500;
            newState.resources.wood = 500;
            newState.hotbar = [ToolType.CURSOR, null, ItemType.CHICKEN, ToolType.FEED, null, null, ToolType.BUILD, null];
            newState.unlockedTechs = ['AGRICULTURE_1']; 
        } else if (scriptId === 'HR') {
            newState.resources.gold = 1000;
            newState.resources.wood = 1000;
            newState.resources.stamina = 5; 
            newState.resources.inventory = { [ItemType.WHEAT]: 10, [ItemType.BERRY]: 10 };
            newState.candidates = WorkerSystem.generateCandidates(3, 1); 
            newState.hotbar = [ToolType.CURSOR, null, null, null, null, null, null, null];
        }

        const { grid } = MapGenerator.generateWorld(tutorialConfig);
        for(let r=0; r<10; r++) {
            for(let c=0; c<10; c++) {
                grid[r][c].ownerId = currentPlayerId;
                grid[r][c].visibility = VisibilityState.VISIBLE;
                if (r === 4 && c === 4) {
                    grid[r][c].type = CellType.CAMP;
                }
                if (scriptId === 'HR' && r === 4 && c === 2) {
                    grid[r][c].type = CellType.FARM;
                    grid[r][c].soilState = SoilState.TILLED; 
                    grid[r][c].item = ItemType.WHEAT; 
                    grid[r][c].growth = 50;
                }
            }
        }

        newState.grid = grid;
        newState.selectedCells = [{x: 4, y: 4}]; 

        setState(newState);
    };

    const hydrateGame = (saveData: any) => {
        const base = getInitialState(saveData.mapConfig || defaultMapConfig);
        const preservedNetwork = state.network.isConnected ? state.network : NetworkSystem.initialNetworkState;

        // Ensure equipment vault is initialized if loading old save
        const equipment = saveData.resources?.equipment || [];

        // Fix: Explicitly merge social state to ensure arrays exist
        const mergedSocial = {
            posts: [],
            trending: [],
            unreadCount: 0,
            lastUpdateDay: 0,
            followingIds: [],
            ...(base.social || {}),
            ...(saveData.social || {})
        };

        // Ensure buildingStorages is initialized for old saves
        const mergedBuildingStorages = {
            storages: [],
            dailyConsumption: {},
            lastUpdateDay: 0,
            ...(base.buildingStorages || {}),
            ...(saveData.buildingStorages || {})
        };

        const restoredState: GameState = {
            ...base,
            ...saveData,
            resources: { ...base.resources, ...saveData.resources, equipment },
            social: mergedSocial,
            // Ensure merchant is restored if present, or null
            merchant: saveData.merchant || null,
            // Ensure cheatMode is restored or default
            cheatMode: { ...base.cheatMode, ...(saveData.cheatMode || {}) },
            // Ensure environment has temp modifier for old saves
            environment: {
                ...base.environment,
                ...(saveData.environment || {}),
                weatherTempModifier: saveData.environment?.weatherTempModifier ?? 5
            },
            // Ensure buildingStorages is properly merged
            buildingStorages: mergedBuildingStorages,
            gamePhase: GamePhase.PLAYING,
            network: preservedNetwork,
            playerId: state.playerId, 
            userEmail: state.userEmail,
            aiProvider: state.aiProvider,
            activeEffects: [] 
        };

        if (saveData.activeMods) {
             saveData.activeMods.forEach((mod: AIModPack) => {
                mod.items.forEach(i => registerItem(i));
                mod.buildings.forEach(b => registerBuilding(b));
                mod.techs.forEach(t => registerTech(t));
            });
        }

        setState(restoredState);
    };

    return {
        state,
        setState,
        initializeGame,
        startTutorial,
        hydrateGame,
        setGamePhase,
        setAIProvider
    };
}
