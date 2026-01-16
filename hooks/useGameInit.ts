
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
    MapOverlay
} from '../types';
import * as NetworkSystem from '../systems/networkSystem';
import * as MapGenerator from '../systems/mapGenerator';
import * as EnvironmentSystem from '../systems/environmentSystem';
import * as QuestSystem from '../systems/questSystem'; // Import Quest System
import { registerItem } from '../data/items';
import { registerBuilding, registerTech } from '../data/gameData';
import { getCurrentUser } from '../services/authService';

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
      inventory: { [ItemType.WHEAT_SEED]: 2 },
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
    playerId: getGuestPlayerId(), // Default to guest initially
    userEmail: null,
    unlockedTechs: [],
    workers: [],
    candidates: [], 
    lastTavernRefreshDay: 0, 
    
    // Quest Init
    quests: [],
    completedQuestIds: [],

    network: NetworkSystem.initialNetworkState,
    mapConfig: config,
    hasBase: false,
    selectedTool: ToolType.CURSOR,
    selectedSeed: ItemType.WHEAT_SEED,
    selectedBuilding: null, 
    activeMods: [], 
    environment: {
        currentWeather: WeatherType.SUNNY,
        nextWeather: WeatherType.SUNNY,
        disasterActive: false,
        currentSeason: SeasonType.SPRING,
        seasonDay: 1
    },
    clipboard: null,
    zones: [],
    activeEffects: [],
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
    statsHistory: []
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
        
        // Fix: Only preserve network state if actually connected. 
        // Otherwise, reset to initial to prevents ghost data in Single Player.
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

        // Initialize Quests
        const questState = QuestSystem.initializeQuests(newState);
        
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
                        : '欢迎来到新表格。请点击下方“建设”或使用快捷键 7 建立你的农场。',
                    type: 'system'
                }]
            }));
        }, 1000);
    };

    // Used for Loading Save
    const hydrateGame = (saveData: any) => {
        // We merge the save data into the initial state to ensure structure integrity
        const base = getInitialState(saveData.mapConfig || defaultMapConfig);
        
        // Preserve Network State if currently connected
        // If loading a save while offline/main menu, we want a clean network state (Single Player)
        // If loading a save while in a Lobby (Drop-in), we keep the network state
        const preservedNetwork = state.network.isConnected ? state.network : NetworkSystem.initialNetworkState;

        const restoredState: GameState = {
            ...base,
            ...saveData,
            gamePhase: GamePhase.PLAYING,
            network: preservedNetwork,
            playerId: state.playerId, // Keep current auth ID
            userEmail: state.userEmail,
            aiProvider: state.aiProvider,
            activeEffects: [] // Clear visual effects
        };

        // Re-register Mods if saved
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
        hydrateGame,
        setGamePhase,
        setAIProvider
    };
}
