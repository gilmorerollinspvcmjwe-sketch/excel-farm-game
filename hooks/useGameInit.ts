
import { useState } from 'react';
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
    AIProvider
} from '../types';
import * as NetworkSystem from '../systems/networkSystem';
import * as MapGenerator from '../systems/mapGenerator';
import * as EnvironmentSystem from '../systems/environmentSystem';
import { registerItem } from '../data/items';
import { registerBuilding, registerTech } from '../data/gameData';

const defaultMapConfig: MapConfig = {
    width: 20,
    height: 15,
    terrainRatios: { water: 20, plains: 60, mountain: 20, desert: 0, snow: 0 },
    resourceRichness: 5,
    mysteryFrequency: 2,
    hazardDensity: 5,
    seed: 'init_seed_' + Date.now()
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
    playerId: "PLAYER_1",
    unlockedTechs: [],
    workers: [],
    candidates: [], 
    lastTavernRefreshDay: 0, 
    quests: [],
    network: NetworkSystem.initialNetworkState,
    mapConfig: config,
    hasBase: false,
    selectedTool: ToolType.CURSOR,
    selectedSeed: ItemType.WHEAT_SEED,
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
        ItemType.WHEAT_SEED, // Default Seed
        ToolType.HARVEST,
        ToolType.GATHER,
        ToolType.BUILD,
        null 
    ],
    aiProvider: AIProvider.DEEPSEEK // Default Model
});

export function useGameInit() {
    const [state, setState] = useState<GameState>(getInitialState());

    const setGamePhase = (phase: GamePhase) => setState(prev => ({ ...prev, gamePhase: phase }));
    const setAIProvider = (provider: AIProvider) => setState(prev => ({ ...prev, aiProvider: provider }));

    const initializeGame = (config: MapConfig, activeMods: AIModPack[] = []) => {
        const currentAI = state.aiProvider; // Preserve selected AI
        const newState = getInitialState(config);
        newState.aiProvider = currentAI;
        
        // Register Mods
        activeMods.forEach(mod => {
            mod.items.forEach(i => registerItem(i));
            mod.buildings.forEach(b => registerBuilding(b));
            mod.techs.forEach(t => registerTech(t));
        });

        newState.activeMods = activeMods;
        newState.gamePhase = GamePhase.LOADING;
        
        newState.environment.currentWeather = WeatherType.SUNNY;
        newState.environment.nextWeather = EnvironmentSystem.generateNextWeather(WeatherType.SUNNY, SeasonType.SPRING);

        setState(newState);

        // Async World Gen Simulation
        setTimeout(() => {
            const { grid, suggestedStart } = MapGenerator.generateWorld(config);
            const startX = suggestedStart.x;
            const startY = suggestedStart.y;
            
            // OWNERSHIP LOGIC: Only center 3x3 is owned
            // VISIBILITY LOGIC: Only owned area is visible initially (Fog of War)
            for(let ry = 0; ry < grid.length; ry++) {
                for(let rx = 0; rx < grid[0].length; rx++) {
                    if (Math.abs(ry - startY) <= 1 && Math.abs(rx - startX) <= 1) {
                         grid[ry][rx].ownerId = "PLAYER_1";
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
                        ? `欢迎来到新表格。已加载 ${activeMods.length} 个自定义模组。按数字键 1-8 切换腰带工具。`
                        : '欢迎来到新表格。按数字键 1-8 切换腰带工具。右键腰带槽位可更换物品。',
                    type: 'system'
                }]
            }));
        }, 1000);
    };

    return {
        state,
        setState,
        initializeGame,
        setGamePhase,
        setAIProvider
    };
}
