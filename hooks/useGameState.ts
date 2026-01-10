
import { useCallback, useEffect } from 'react';
import { 
    CellType, 
    ItemType,
    LogEntry,
    ToolType,
    SoilState,
    EffectEvent
} from '../types';
import * as BuildingSystem from '../systems/buildingSystem';
import * as FarmingSystem from '../systems/farmingSystem';
import * as WorkerSystem from '../systems/workerSystem';
import * as EnvironmentSystem from '../systems/environmentSystem';
import * as GeminiService from '../services/geminiService';
import { TECHS } from '../data/gameData';
import { useGameInit } from './useGameInit';
import { useClipboard } from './useClipboard';
import { useGridInteraction } from './useGridInteraction';
import { useEconomy } from './useEconomy';

export function useGameState() {
    const { state, setState, initializeGame, setGamePhase } = useGameInit();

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
            ].slice(0, 50)
        }));
    }, [setState]);

    // Effect Cleanup Loop
    useEffect(() => {
        const interval = setInterval(() => {
            setState(prev => {
                if (prev.activeEffects.length === 0) return prev;
                const now = Date.now();
                // Keep effects younger than 5000ms
                const filtered = prev.activeEffects.filter(e => now - e.createdAt < 5000);
                if (filtered.length === prev.activeEffects.length) return prev;
                return { ...prev, activeEffects: filtered };
            });
        }, 500);
        return () => clearInterval(interval);
    }, [setState]);

    // --- Sub-Hooks ---
    const { handleCopy, handlePaste } = useClipboard(state, setState, addLog);
    const { handleCellClick, handleSpawnSelect, handleExplore } = useGridInteraction(state, setState, addLog);
    const { handleBuyItem, handleSellItem, handleBuyLand, handleUnlockTech, handleToggleFoodPolicy } = useEconomy(state, setState, addLog);

    const handleNextDay = () => {
        setState(prev => {
            // Update Environment (Season, Weather, Day)
            const { newState: newEnvState, logs: envLogs } = EnvironmentSystem.updateEnvironment(prev.environment);
            
            const { newGrid: gridWithDisasters, logs: disasterLogs } = EnvironmentSystem.checkDisasters(prev.grid, newEnvState.currentWeather);

            const { newGrid, newResources, income, logs, updatedWorkers, effects } = FarmingSystem.processDayCycle(
                gridWithDisasters, 
                prev.resources, 
                newEnvState,
                prev.zones, 
                prev.workers 
            );
            
            const historyEntry = {
                tick: prev.day,
                gold: newResources.gold,
                wood: newResources.wood,
                pop: updatedWorkers.length
            };

            const allLogs = [...envLogs, ...disasterLogs, ...logs];
            const newLogs: LogEntry[] = allLogs.map(msg => ({
                id: Math.random().toString(),
                timestamp: `Day ${prev.day}`,
                message: msg,
                type: 'system'
            }));

            const weatherName = EnvironmentSystem.getWeatherName(newEnvState.currentWeather);
            const weatherDesc = EnvironmentSystem.getWeatherDescription(newEnvState.currentWeather);

            const dayEndLog: LogEntry = {
                id: Date.now().toString(), 
                timestamp: `Day ${prev.day + 1}`, 
                message: `=== 第 ${prev.day + 1} 天 (${weatherName}) === ${weatherDesc}`, 
                type: 'system'
            };

            // --- AI Worker Banter Logic ---
            if (updatedWorkers.length > 0 && Math.random() < 0.3) {
                const workingWorkers = updatedWorkers.filter(w => w.assignedCellId);
                const candidates = workingWorkers.length > 0 ? workingWorkers : updatedWorkers;
                const speaker = candidates[Math.floor(Math.random() * candidates.length)];
                
                setTimeout(async () => {
                    const text = await GeminiService.generateWorkerDialogue(
                        speaker.name, 
                        speaker.personality, 
                        speaker.assignedCellId ? "正在干活" : "正在休息"
                    );
                    
                    if (speaker.assignedCellId) {
                        const newEffect: EffectEvent = {
                            id: `chat-${Date.now()}`,
                            cellId: speaker.assignedCellId,
                            type: 'CHAT',
                            content: text,
                            createdAt: Date.now()
                        };
                        
                        setState(curr => ({
                            ...curr,
                            activeEffects: [...curr.activeEffects, newEffect]
                        }));
                    }
                }, 100);
            }

            return {
                ...prev,
                grid: newGrid,
                resources: newResources, 
                workers: updatedWorkers,
                day: prev.day + 1,
                environment: newEnvState,
                resourceHistory: [...prev.resourceHistory, historyEntry].slice(-50),
                logs: [dayEndLog, ...newLogs, ...prev.logs].slice(0, 50),
                activeEffects: [...prev.activeEffects, ...effects] 
            };
        });
    };

    const handleRenameWorker = (workerId: string, newName: string) => {
        const res = WorkerSystem.renameWorker(state, workerId, newName);
        if (res.success) setState(res.newState);
    };

    const handleFireWorker = (workerId: string) => {
        const res = WorkerSystem.dismissWorker(state, workerId);
        if (res.success) {
            setState(res.newState);
            addLog(res.message);
        } else {
            addLog(res.message);
        }
    };

    const handleManualFeed = (workerId: string, foodType: ItemType) => {
        const res = WorkerSystem.manualFeedWorker(state, workerId, foodType);
        if (res.success) {
            setState(res.newState);
            addLog(res.message);
        } else {
            addLog(res.message);
        }
    };

    const handlePraiseWorker = (workerId: string) => {
        const res = WorkerSystem.praiseWorker(state, workerId);
        if (res.success) {
            setState(res.newState);
            addLog(res.message);
        } else {
            addLog(res.message);
        }
    };

    const handleHireWorker = (candidateId: string) => {
        const res = WorkerSystem.hireWorker(state, candidateId);
        if (res.success) {
            setState(res.newState);
            addLog(res.message, 'event');
        } else {
            addLog(res.message);
        }
    };

    const handleBuild = async (type: CellType) => {
        const { selectedCells, resources, grid, unlockedTechs, hasBase, playerId, workers } = state;
        if (selectedCells.length === 0) return;
        
        let currentRes = { ...resources };
        let builtCount = 0;
        let failReason = "";

        const newGrid = grid.map(row => row.map(c => ({...c})));
        const newWorkers = [...workers];
        
        let newHasBase = hasBase;

        for (const cellPos of selectedCells) {
            const currentCell = newGrid[cellPos.y][cellPos.x];

            // 1. Ownership check
            if (currentCell.ownerId !== playerId) {
                failReason = "权限不足 (未拥有)";
                continue;
            }

            // 2. Stamina Check
            if (currentRes.stamina < 5) {
                failReason = "体力耗尽";
                break;
            }

            // 3. Space Check
            if (currentCell.type !== CellType.EMPTY) continue;

            // 4. Base Check
            if (!hasBase && !newHasBase && type !== CellType.CAMP) {
                failReason = "需先建基地";
                break;
            }

            // 5. Tech/Terrain Check
            const buildCheck = BuildingSystem.canBuildOnCell(type, currentCell.terrain, unlockedTechs);
            if (!buildCheck.allowed) continue;

            // 6. Resource Check
            if (!BuildingSystem.canAffordBuilding(type, currentRes)) {
                failReason = "资源不足";
                break;
            }

            // 7. MANPOWER CHECK
            const idleWorkerIndex = newWorkers.findIndex(w => w.assignedCellId === null);
            
            const def = BuildingSystem.BUILDING_REGISTRY[type];
            
            // Execute Build Start (Foundation)
            currentRes = BuildingSystem.deductResourcesForBuilding(type, currentRes);
            currentRes.stamina -= 5;

            // Handle Workers
            let workerId = null;
            if (type !== CellType.CAMP && idleWorkerIndex !== -1) {
                const assignedWorker = newWorkers[idleWorkerIndex];
                newWorkers[idleWorkerIndex] = { ...assignedWorker, assignedCellId: currentCell.id };
                workerId = assignedWorker.id;
            } else {
                newHasBase = true; // Instant logic for base if needed, or delay it
            }

            // Set Construction Site
            const totalTime = def.buildTime || 1;
            
            if (totalTime > 0) {
                newGrid[cellPos.y][cellPos.x] = {
                    ...currentCell,
                    type: CellType.CONSTRUCTION,
                    soilState: SoilState.UNTILLED, 
                    ownerId: state.playerId,
                    workerId: workerId, // Can be null now
                    constructionData: {
                        targetBuildingType: type,
                        currentProgress: 0,
                        totalDuration: totalTime
                    }
                };
            } else {
                // Instant build
                newGrid[cellPos.y][cellPos.x] = {
                    ...currentCell,
                    type: type,
                    soilState: SoilState.UNTILLED, 
                    ownerId: state.playerId
                };
                // Instant effects
                if (def.storageBonus) currentRes.storageCapacity += def.storageBonus;
                if (def.type === CellType.HOUSE) currentRes.maxPopulation += 2;
                if (def.type === CellType.CAMP) currentRes.maxPopulation += 1;
            }
            
            builtCount++;
        }

        if (builtCount > 0) {
            setState(prev => ({ ...prev, resources: currentRes, grid: newGrid, hasBase: newHasBase, workers: newWorkers }));
            const idleCount = workers.filter(w => w.assignedCellId === null).length;
            const assignedCount = newWorkers.filter(w => w.assignedCellId !== null).length - (workers.length - idleCount);
            
            let logMsg = `开始建造 ${builtCount} 个 ${BuildingSystem.getBuildingName(type)} (工期: ${BuildingSystem.BUILDING_REGISTRY[type].buildTime}天)。`;
            if (assignedCount < builtCount) {
                logMsg += ` 注意：部分建筑未分配工人，需手动建造。`;
            }
            addLog(logMsg, 'system');
        } else {
            addLog(failReason || "建造失败。", 'system');
        }
    };

    const handleDemolish = () => {
        const { selectedCells, grid, workers } = state;
        if (selectedCells.length === 0) return;

        let goldRefund = 0;
        let woodRefund = 0;
        let count = 0;
        const newGrid = grid.map(row => row.map(c => ({...c})));
        let newWorkers = [...workers];

        selectedCells.forEach(c => {
            const cell = newGrid[c.y][c.x];
            // Ownership check
            if (cell.ownerId !== state.playerId) return;

            if (cell.type === CellType.EMPTY || cell.type === CellType.CAMP) return; 

            const def = BuildingSystem.BUILDING_REGISTRY[cell.type];
            // Handle refund for real buildings or construction sites
            const targetType = cell.type === CellType.CONSTRUCTION ? cell.constructionData?.targetBuildingType : cell.type;
            const refundDef = targetType ? BuildingSystem.BUILDING_REGISTRY[targetType] : null;

            if (refundDef) {
                goldRefund += Math.floor(refundDef.cost.gold * 0.5);
                woodRefund += Math.floor(refundDef.cost.wood * 0.5);
                
                // IMPORTANT: Reset any worker assigned to this cell
                if (cell.workerId) {
                    const wIndex = newWorkers.findIndex(w => w.id === cell.workerId);
                    if (wIndex !== -1) {
                        newWorkers[wIndex] = { ...newWorkers[wIndex], assignedCellId: null, consecutiveWorkDays: 0 };
                    }
                }

                newGrid[c.y][c.x] = {
                    ...cell,
                    type: CellType.EMPTY,
                    item: undefined,
                    growth: 0,
                    soilState: SoilState.UNTILLED,
                    mergeData: undefined, 
                    workerId: null,
                    constructionData: undefined
                };
                count++;
            }
        });

        if (count > 0) {
            setState(prev => ({
                ...prev,
                grid: newGrid,
                workers: newWorkers,
                resources: {
                    ...prev.resources,
                    gold: prev.resources.gold + goldRefund,
                    wood: prev.resources.wood + woodRefund
                }
            }));
            addLog(`拆除了 ${count} 个建筑，返还金币${goldRefund}，木材${woodRefund}。`, 'system');
        };
    };
    
    // Merge Logic (Needs Ownership Check)
    const handleMergeBuildings = () => {
        const { selectedCells, grid } = state;
        if (selectedCells.length < 2) return;

        // Check Ownership
        const allOwned = selectedCells.every(c => grid[c.y][c.x].ownerId === state.playerId);
        if (!allOwned) {
            addLog("合并失败：包含未拥有的土地。", 'system');
            return;
        }

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        const types = new Set<CellType>();
        
        selectedCells.forEach(c => {
            if (c.x < minX) minX = c.x;
            if (c.y < minY) minY = c.y;
            if (c.x > maxX) maxX = c.x;
            if (c.y > maxY) maxY = c.y;
            types.add(grid[c.y][c.x].type);
        });

        const width = maxX - minX + 1;
        const height = maxY - minY + 1;

        if (width * height !== selectedCells.length) {
            addLog("合并失败：所选区域必须是矩形。", 'system');
            return;
        }
        if (types.size > 1 || types.has(CellType.EMPTY)) {
            addLog("合并失败：必须是相同类型的建筑。", 'system');
            return;
        }

        const masterId = grid[minY][minX].id;
        
        setState(prev => {
            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            
            for (let y = minY; y <= maxY; y++) {
                for (let x = minX; x <= maxX; x++) {
                    const isMaster = x === minX && y === minY;
                    newGrid[y][x].mergeData = {
                        masterId,
                        isMaster,
                        width,
                        height,
                        memberCells: selectedCells.map(sc => grid[sc.y][sc.x].id)
                    };
                }
            }
            return { ...prev, grid: newGrid };
        });
        addLog(`成功合并了 ${width}x${height} 的建筑群。效率提升 ${(width * height * 2)}%。`, 'system');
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
                    [ItemType.HERB]: 10,
                    [ItemType.POTION]: 5
                },
                storageCapacity: 999999
            },
            unlockedTechs: Object.keys(TECHS)
        }));
        addLog("开发者模式已启用。", 'system');
    }, [addLog]);
    
    const onCreateZone = (name: string, color: string) => {}; 
    const handleUpdateZonePolicy = (id: string, policy: any) => {};

    const handlePlant = (item: ItemType) => {}; 
    const handleHarvest = () => selectTool(ToolType.HARVEST); 

    const handleSetPreferredSeed = useCallback((cellId: string, seed: ItemType | undefined) => {
        setState(prev => {
            const newGrid = prev.grid.map(row => row.map(c => {
                if (c.id === cellId) return { ...c, preferredSeed: seed };
                return c;
            }));
            return { ...prev, grid: newGrid };
        });
    }, [setState]);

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
        handleDevCheat,
        handleExplore,
        handleDemolish,
        handleCreateZone: onCreateZone,
        handleUpdateZonePolicy,
        handleMergeBuildings,
        handleBuyLand,
        handleSetPreferredSeed,
        handleToggleFoodPolicy,
        handleRenameWorker, 
        handleFireWorker, 
        handleManualFeed,
        handleHireWorker,
        handlePraiseWorker // New
    };
}
