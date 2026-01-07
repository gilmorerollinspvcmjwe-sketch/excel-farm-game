
import { useState, useEffect, useCallback } from 'react';
import { 
    GameState, 
    CellType, 
    ItemType,
    LogEntry,
    GamePhase,
    VisibilityState,
    TerrainType,
    MapConfig,
    DiscoveryType,
    ToolType,
    SoilState,
    AIModPack
} from '../types';
import { ITEMS, registerItem } from '../data/items';
import * as BuildingSystem from '../systems/buildingSystem';
import * as FarmingSystem from '../systems/farmingSystem';
import * as TechSystem from '../systems/techSystem';
import * as NetworkSystem from '../systems/networkSystem';
import * as MapGenerator from '../systems/mapGenerator';
import * as WorkerSystem from '../systems/workerSystem';
import * as GeminiService from '../services/geminiService';
import { TECHS, registerBuilding, registerTech } from '../data/gameData';

const defaultMapConfig: MapConfig = {
    width: 20,
    height: 15,
    terrainRatios: { water: 20, plains: 60, mountain: 20 },
    resourceRichness: 5,
    mysteryFrequency: 2,
    seed: 'init_seed_' + Date.now()
};

// Returns a fresh initial state object
const getInitialState = (config: MapConfig = defaultMapConfig): GameState => ({
    grid: [], 
    resources: {
      gold: 600, 
      wood: 250,
      
      stamina: 100,
      maxStamina: 100,

      inventory: {
          [ItemType.WHEAT_SEED]: 2 
      },
      storageUsed: 2,
      storageCapacity: 50, 

      population: 0,
      maxPopulation: 5,
      satisfaction: 80,
    },
    selectedCell: null,
    logs: [],
    tickCount: 0,
    day: 1,
    resourceHistory: [],
    gamePhase: GamePhase.MAIN_MENU,
    playerId: "PLAYER_1",
    unlockedTechs: [],
    workers: [],
    quests: [],
    network: NetworkSystem.initialNetworkState,
    mapConfig: config,
    hasBase: false,
    selectedTool: ToolType.CURSOR,
    selectedSeed: ItemType.WHEAT_SEED,
    activeMods: [] // Init empty
});

export function useGameState() {
    // Start with default state
    const [state, setState] = useState<GameState>(getInitialState());

    // --- Logging Helper ---
    const addLog = useCallback((message: string, type: LogEntry['type'] = 'system') => {
        setState(prev => ({
            ...prev,
            logs: [
                {
                    id: Date.now().toString() + Math.random().toString().slice(2, 6),
                    timestamp: `Day ${prev.day}`,
                    message,
                    type
                },
                ...prev.logs
            ].slice(0, 50) // Fix: Keep first 50 logs, do not return empty array
        }));
    }, []);

    // --- Market Handlers ---
    const handleBuyItem = (item: ItemType, amount: number) => {
        setState(prev => {
            const def = ITEMS[item];
            const cost = def.buyPrice * amount;
            if (prev.resources.gold < cost) return prev; 
            if (prev.resources.storageUsed + amount > prev.resources.storageCapacity) return prev;

            const newInventory = { ...prev.resources.inventory };
            newInventory[item] = (newInventory[item] || 0) + amount;

            return {
                ...prev,
                resources: {
                    ...prev.resources,
                    gold: prev.resources.gold - cost,
                    inventory: newInventory,
                    storageUsed: prev.resources.storageUsed + amount
                }
            };
        });
        addLog(`购买了 ${ITEMS[item].name} x${amount}`);
    };

    const handleSellItem = (item: ItemType, amount: number) => {
        setState(prev => {
            const current = prev.resources.inventory[item] || 0;
            if (current < amount) return prev;

            const def = ITEMS[item];
            const value = def.sellPrice * amount;
            const newInventory = { ...prev.resources.inventory };
            newInventory[item] = current - amount;
            if (newInventory[item] === 0) delete newInventory[item];

            return {
                ...prev,
                resources: {
                    ...prev.resources,
                    gold: prev.resources.gold + value,
                    inventory: newInventory,
                    storageUsed: prev.resources.storageUsed - amount
                }
            };
        });
        addLog(`出售了 ${ITEMS[item].name} x${amount}`);
    };

    // --- Core Game Loop ---
    const handleNextDay = () => {
        setState(prev => {
            const { newGrid, newResources, income, logs } = FarmingSystem.processDayCycle(prev.grid, prev.resources);
            
            const historyEntry = {
                tick: prev.day,
                gold: newResources.gold,
                wood: newResources.wood,
                pop: prev.workers.length
            };

            const newLogs = logs.map(msg => ({
                id: Math.random().toString(),
                timestamp: `Day ${prev.day}`,
                message: msg,
                type: 'system' as const
            }));

            const dayEndLog: LogEntry = {
                id: Date.now().toString(), 
                timestamp: `Day ${prev.day + 1}`, 
                message: `--- 第 ${prev.day} 天结束。 ---`, 
                type: 'system'
            };

            return {
                ...prev,
                grid: newGrid,
                resources: newResources, // Stamina reset happens in FarmingSystem
                day: prev.day + 1,
                resourceHistory: [...prev.resourceHistory, historyEntry].slice(-50),
                logs: [
                    dayEndLog,
                    ...newLogs,
                    ...prev.logs
                ].slice(0, 50) // Fix: Limit log history
            };
        });
    };

    // --- Game Initialization ---
    const initializeGame = (config: MapConfig, activeMods: AIModPack[] = []) => {
        // RESET STATE COMPLETELY
        const newState = getInitialState(config);
        
        // --- 1. Register Mods ---
        // Ensure mods are registered in global registries so logic works
        activeMods.forEach(mod => {
            mod.items.forEach(i => registerItem(i));
            mod.buildings.forEach(b => registerBuilding(b));
            mod.techs.forEach(t => registerTech(t));
        });

        newState.activeMods = activeMods;
        newState.gamePhase = GamePhase.LOADING;
        
        setState(newState);

        setTimeout(() => {
            const { grid, suggestedStart } = MapGenerator.generateWorld(config);
            
            // Auto-reveal start area
            const startX = suggestedStart.x;
            const startY = suggestedStart.y;
            for(let ry = startY - 1; ry <= startY + 1; ry++) {
                for(let rx = startX - 1; rx <= startX + 1; rx++) {
                    if (grid[ry] && grid[ry][rx]) {
                        grid[ry][rx].visibility = VisibilityState.VISIBLE;
                        grid[ry][rx].ownerId = "PLAYER_1"; // Own the starting land
                    }
                }
            }
            
            setState(prev => ({ 
                ...prev, 
                grid: grid,
                gamePhase: GamePhase.PLAYING,
                selectedCell: { x: startX, y: startY },
                logs: [{
                    id: 'init',
                    timestamp: 'System',
                    message: activeMods.length > 0 
                        ? `欢迎来到新地块。已加载 ${activeMods.length} 个自定义模组。`
                        : '欢迎来到新地块。请先在【建筑】菜单中选址建造【农场主小屋】作为基地。',
                    type: 'system'
                }]
            }));
        }, 1000);
    };

    // --- Interaction Handlers ---

    const handleCellClick = (x: number, y: number) => {
        const { grid, selectedTool, selectedSeed, resources, gamePhase } = state;
        
        setState(prev => ({ ...prev, selectedCell: { x, y } }));

        if (gamePhase === GamePhase.SPAWN_SELECTION) {
             handleSpawnSelect(x, y);
             return;
        }

        const cell = grid[y][x];

        // Handle Tools (Only if cell is visible)
        if (cell.visibility === VisibilityState.VISIBLE && selectedTool !== ToolType.CURSOR) {
            const result = FarmingSystem.handleToolAction(cell, selectedTool, selectedSeed, resources);
            
            if (result.success) {
                setState(prev => {
                    const newGrid = [...prev.grid];
                    newGrid[y][x] = result.newCell;
                    return { ...prev, grid: newGrid, resources: result.newResources };
                });
                if (result.actionLog) addLog(result.actionLog, 'system');
            } else {
                if (result.actionLog) addLog(result.actionLog, 'system'); 
            }
        }
    };

    const handleSpawnSelect = (x: number, y: number) => {
        setState(prev => ({ ...prev, gamePhase: GamePhase.PLAYING }));
    };

    const handleBuild = async (type: CellType) => {
        const { selectedCell, resources, grid, unlockedTechs, hasBase } = state;
        if (!selectedCell) return;
        const currentCell = grid[selectedCell.y][selectedCell.x];
        
        // Stamina Check for Building
        if (resources.stamina < 5) {
             addLog("体力不足！需要 5 点体力。", 'system');
             return;
        }

        if (currentCell.type !== CellType.EMPTY) {
            addLog("错误：地块非空。", 'system');
            return;
        }

        // Enforce Base Building First
        if (!hasBase && type !== CellType.CAMP) {
            addLog("必须先建造【农场主小屋】作为基地！", 'system');
            return;
        }

        const buildCheck = BuildingSystem.canBuildOnCell(type, currentCell.terrain, unlockedTechs);
        if (!buildCheck.allowed) {
            addLog(`建设失败：${buildCheck.reason}`, 'system');
            return;
        }

        if (BuildingSystem.canAffordBuilding(type, resources)) {
            setState(prev => {
                const newGrid = [...prev.grid];
                const def = BuildingSystem.BUILDING_REGISTRY[type];
                
                newGrid[selectedCell.y][selectedCell.x] = {
                    ...newGrid[selectedCell.y][selectedCell.x],
                    type: type,
                    soilState: SoilState.UNTILLED, 
                    ownerId: prev.playerId
                };
                
                let newResources = BuildingSystem.deductResourcesForBuilding(type, prev.resources);
                
                // Deduct Stamina
                newResources.stamina -= 5;
                
                // Apply Storage Bonus
                if (def.storageBonus) {
                    newResources.storageCapacity += def.storageBonus;
                }

                // Apply Housing Bonus
                if (def.type === CellType.HOUSE) {
                    newResources.maxPopulation += 2;
                }
                
                // Trigger Base Flag
                let newHasBase = prev.hasBase;
                if (type === CellType.CAMP) {
                    newHasBase = true;
                    // Camp also gives housing
                    newResources.maxPopulation += 1; 
                }

                return { ...prev, resources: newResources, grid: newGrid, hasBase: newHasBase };
            });
            addLog(`建造了 ${type}。`, 'system');
        } else {
            addLog("资金或材料不足。", 'system');
        }
    };

    const handleUnlockTech = (techId: string) => {
        const result = TechSystem.unlockTech(techId, state);
        if (result.success) setState(result.newState);
        else addLog(result.error || "无法解锁", 'system');
    };

    const handleRecruitWorker = () => {
        const res = WorkerSystem.recruitWorker(state);
        if (res.success) {
            setState(res.newState);
            addLog(res.message);
        } else {
            addLog(res.message);
        }
    };

    const handleAssignWorker = (cellId: string) => {
        const res = WorkerSystem.toggleWorkerAssignment(state, cellId);
        if (res.success) {
            setState(res.newState);
            addLog(res.message);
        } else {
            addLog(res.message);
        }
    };

    const selectTool = (tool: ToolType) => {
        setState(prev => ({ ...prev, selectedTool: tool }));
    };

    const selectSeed = (item: ItemType) => {
        setState(prev => ({ ...prev, selectedSeed: item }));
    };

    // --- Developer Cheats ---
    const handleDevCheat = useCallback(() => {
        setState(prev => ({
            ...prev,
            resources: {
                ...prev.resources,
                gold: 99999,
                wood: 99999,
                inventory: {
                    ...prev.resources.inventory,
                    [ItemType.WOOD]: 99999,
                    [ItemType.STONE]: 99999,
                    [ItemType.PLANK]: 999
                },
                storageCapacity: 999999
            },
            unlockedTechs: Object.keys(TECHS)
        }));
        addLog("开发者模式已启用：资金无限，科技全开。", 'system');
    }, [addLog]);

    // --- Exploration ---
    const handleExplore = async (x: number, y: number) => {
        const { resources, grid } = state;
        const EXPLORE_COST = 10;

        if (resources.stamina < EXPLORE_COST) {
            addLog("体力不足！探索需要 10 点体力。", 'system');
            return;
        }

        // Logic handled inside component for checks, but here we commit state
        setState(prev => {
            const newGrid = [...prev.grid];
            const cell = { ...newGrid[y][x], visibility: VisibilityState.VISIBLE };
            
            // Check for discovery
            if (cell.discoveryType !== DiscoveryType.NONE && !cell.isDiscoveryRevealed) {
                cell.isDiscoveryRevealed = true;
                // Async lore gen
                GeminiService.generateDiscoveryLore(cell.discoveryType, cell.biome).then(lore => {
                    addLog(`[探索] 发现了 ${lore.name}: ${lore.desc}`, 'event');
                    // Add slight resource bonus for discovery
                    setState(curr => ({
                         ...curr,
                         resources: { ...curr.resources, gold: curr.resources.gold + 50 }
                    }));
                });
            } else {
                addLog(`探索了未知区域 (${x},${y})。`, 'system');
            }

            newGrid[y][x] = cell;
            return {
                ...prev,
                grid: newGrid,
                resources: {
                    ...prev.resources,
                    stamina: prev.resources.stamina - EXPLORE_COST
                }
            };
        });
    };

    const setGamePhase = (phase: GamePhase) => setState(prev => ({ ...prev, gamePhase: phase }));
    const handlePlant = (item: ItemType) => {}; 
    const handleHarvest = () => selectTool(ToolType.HARVEST); 

    return {
        state,
        initializeGame,
        setGamePhase,
        handleCellClick,
        handleBuild,
        handlePlant, 
        handleHarvest,
        handleUnlockTech,
        handleAssignWorker,
        handleRecruitWorker,
        handleNextDay,
        handleSpawnSelect,
        handleBuyItem,
        handleSellItem,
        selectTool,
        selectSeed,
        handleDevCheat, // Exposed
        handleExplore   // Exposed
    };
}
