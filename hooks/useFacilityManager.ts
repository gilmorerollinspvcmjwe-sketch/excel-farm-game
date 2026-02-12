
import React, { useMemo, useCallback } from 'react';
import { GameState, CellType, ItemType, ToolType, LogEntry, FacilityEntry, HazardType, WeatherType, ZonePolicy, BuildingCategory } from '../types';
import { BUILDINGS, ITEMS } from '../data/gameData';
import * as WorkerSystem from '../systems/workerSystem';
import { handleToolAction } from '../systems/actions/toolHandler';

export interface EnrichedFacilityEntry extends FacilityEntry {
    category: BuildingCategory;
    zoneName?: string;
    zoneColor?: string;
    workerCapacity: number; 
    mergeInfo?: { width: number, height: number, size: number };
    workerIds: string[]; // New field to support multi-worker
}

export function useFacilityManager(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: Partial<LogEntry>) => void
) {
    // --- 1. AGGREGATE FACILITIES ---
    const facilities = useMemo((): EnrichedFacilityEntry[] => {
        const list: EnrichedFacilityEntry[] = [];
        const { grid, playerId, environment, zones } = state;

        if (!grid) return [];

        grid.forEach(row => {
            row.forEach(cell => {
                // Filter: Owned & Not Empty
                if (cell.ownerId !== playerId) return;
                if (cell.type === CellType.EMPTY) return; 
                
                // Filter: Only Master Cells for merged buildings
                if (cell.mergeData && !cell.mergeData.isMaster) return;

                const def = BUILDINGS[cell.type];
                if (!def) return;

                // --- CALC STATUS ---
                let status: FacilityEntry['status'] = 'ACTIVE';
                let progress = 0;
                let config = '';
                let efficiency = 100; // Base

                // Calculate Capacity & Workers
                const mergeSize = cell.mergeData && cell.mergeData.isMaster 
                    ? (cell.mergeData.width * cell.mergeData.height) 
                    : 1;
                const workerCapacity = (def.workerCapacity || 0) * mergeSize;
                const workerIds = cell.workerIds || (cell.workerId ? [cell.workerId] : []);

                // Hazards override everything
                if (cell.hazardType && cell.hazardType !== HazardType.NONE) {
                    status = 'HAZARD';
                }
                // Construction
                else if (cell.type === CellType.CONSTRUCTION) {
                    status = 'CONSTRUCTION';
                    if (cell.constructionData) {
                        progress = Math.floor((cell.constructionData.currentProgress / cell.constructionData.totalDuration) * 100);
                        config = `目标: ${BUILDINGS[cell.constructionData.targetBuildingType]?.name || '未知'}`;
                    }
                }
                // Blocked (Output full)
                else if (cell.readyToHarvest || cell.productReady || cell.fishingData?.caughtItem) {
                    status = 'BLOCKED';
                    progress = 100;
                    config = '产出待收集';
                }
                // Idle (Needs worker but has none)
                else if (workerCapacity > 0 && workerIds.length === 0) {
                    status = 'IDLE';
                }
                // Active (For 0 capacity buildings, explicit ACTIVE)
                else if (workerCapacity === 0) {
                    status = 'ACTIVE';
                }

                // --- CALC PROGRESS & CONFIG ---
                if (cell.type === CellType.FARM && cell.item) {
                    config = ITEMS[cell.item]?.name || cell.item;
                    progress = Math.floor(cell.growth);
                } else if (cell.type === CellType.BARN && cell.item) {
                    config = ITEMS[cell.item]?.name || cell.item;
                    progress = Math.floor(cell.growth);
                } else if (cell.type === CellType.FISHING_HUT && cell.fishingData) {
                    config = cell.fishingData.activeBait ? ITEMS[cell.fishingData.activeBait]?.name : (cell.fishingData.isFishing ? '捕鱼中' : '无诱饵');
                    progress = cell.fishingData.isFishing ? 50 : 0; // Rough estimate
                } else if (cell.type === CellType.KITCHEN && cell.processingData) {
                    config = "烹饪中";
                    progress = Math.floor((cell.processingData.currentProgress / cell.processingData.maxProgress) * 100);
                } else if (cell.type === CellType.SMITHY && cell.processingData) {
                    config = "锻造中";
                    progress = Math.floor((cell.processingData.currentProgress / cell.processingData.maxProgress) * 100);
                } else if (cell.preferredSeed) {
                    config = `偏好: ${ITEMS[cell.preferredSeed]?.name || cell.preferredSeed}`;
                }

                // --- CALC EFFICIENCY (Simplified Estimate) ---
                // Base fertility
                efficiency = Math.floor(cell.fertility * 100);
                
                // Modifiers
                if (cell.fertilizerTurns && cell.fertilizerTurns > 0) efficiency += 80;
                
                // Weather
                if (environment) {
                    if (environment.currentWeather === WeatherType.RAIN) efficiency += 20;
                    if (environment.currentWeather === WeatherType.DROUGHT) efficiency -= 30;
                    if (environment.currentWeather === WeatherType.SNOW) efficiency -= 100; // Freeze
                }

                // Zone Policy & Info
                let zoneName = undefined;
                let zoneColor = undefined;
                if (cell.zoneId && zones) {
                    const zone = zones.find(z => z.id === cell.zoneId);
                    if (zone) {
                        zoneName = zone.name;
                        zoneColor = zone.color;
                        if (zone.policy === ZonePolicy.AGRICULTURE_SUPPORT && def.category === 'FOOD') efficiency += 20;
                    }
                }
                
                // Merge Bonus
                let mergeInfo = undefined;
                if (cell.mergeData && cell.mergeData.isMaster) {
                    efficiency += (mergeSize * 5);
                    mergeInfo = { width: cell.mergeData.width, height: cell.mergeData.height, size: mergeSize };
                }

                list.push({
                    id: cell.id,
                    type: cell.type,
                    name: def.name,
                    category: def.category,
                    coordinates: { x: cell.x, y: cell.y },
                    zoneId: cell.zoneId,
                    zoneName,
                    zoneColor,
                    workerId: cell.workerId, // Legacy for compat
                    workerIds, // Multi-worker support
                    workerCapacity, 
                    status,
                    efficiency,
                    progress,
                    config,
                    item: cell.item,
                    mergeInfo
                });
            });
        });

        return list;
    }, [state.grid, state.workers, state.playerId, state.environment, state.zones]);

    // --- 2. ACTIONS ---

    const removeWorker = useCallback((workerId: string) => {
        setState(prev => {
            const res = WorkerSystem.removeWorkerFromCell(prev, workerId);
            if (res.success) {
                addLog(res.message, { severity: 'normal' });
                return res.newState;
            }
            return prev;
        });
    }, [setState, addLog]);

    // --- 3. BATCH OPERATIONS ---

    const batchAssignWorkers = useCallback((facilityIds: string[]) => {
        if (facilityIds.length === 0) return;

        setState(prev => {
            let currentState = { ...prev };
            let successCount = 0;
            let availableWorkers = currentState.workers.filter(w => !w.assignedCellId && w.status === 'ACTIVE');

            facilityIds.forEach(id => {
                if (availableWorkers.length === 0) return;

                // 1. Find facility
                let cellData = null;
                for(let r=0; r<currentState.grid.length; r++) {
                    for(let c=0; c<currentState.grid[0].length; c++) {
                        if (currentState.grid[r][c].id === id) {
                            cellData = currentState.grid[r][c];
                            break;
                        }
                    }
                    if (cellData) break;
                }

                if (!cellData) return;

                // 2. Check Capacity logic
                const def = BUILDINGS[cellData.type];
                if (!def) return;
                const mergeSize = cellData.mergeData ? (cellData.mergeData.width * cellData.mergeData.height) : 1;
                const capacity = def.workerCapacity * mergeSize;
                const currentCount = (cellData.workerIds || []).length;

                // 3. Try Assign if room available
                if (currentCount < capacity) {
                    const worker = availableWorkers[0];
                    const res = WorkerSystem.assignWorkerToCell(currentState, id, worker.id);
                    if (res.success) {
                        currentState = res.newState;
                        successCount++;
                        // Refresh available list from new state
                        availableWorkers = currentState.workers.filter(w => !w.assignedCellId && w.status === 'ACTIVE');
                    }
                }
            });

            if (successCount > 0) {
                addLog(`批量分配了 ${successCount} 名员工。`, { severity: 'success' });
                return currentState;
            }
            addLog("没有可用员工或选中的设施已满员。", { severity: 'warning' });
            return prev;
        });
    }, [setState, addLog]);

    const batchDismissWorkers = useCallback((facilityIds: string[]) => {
        if (facilityIds.length === 0) return;

        setState(prev => {
            let currentState = { ...prev };
            let successCount = 0;

            facilityIds.forEach(id => {
                // Find facility
                let cellData = null;
                for(let r=0; r<currentState.grid.length; r++) {
                    for(let c=0; c<currentState.grid[0].length; c++) {
                        if (currentState.grid[r][c].id === id) {
                            cellData = currentState.grid[r][c];
                            break;
                        }
                    }
                    if (cellData) break;
                }

                if (cellData && cellData.workerIds && cellData.workerIds.length > 0) {
                    // Make a copy of IDs to iterate because removeWorker modifies the list
                    const workersToRemove = [...cellData.workerIds];
                    workersToRemove.forEach(wid => {
                        const res = WorkerSystem.removeWorkerFromCell(currentState, wid);
                        if (res.success) {
                            currentState = res.newState;
                            successCount++;
                        }
                    });
                }
            });

            if (successCount > 0) {
                addLog(`批量撤回了 ${successCount} 名员工。`, { severity: 'success' });
                return currentState;
            }
            return prev;
        });
    }, [setState, addLog]);

    const batchSetConfig = useCallback((facilityIds: string[], seed: ItemType | undefined) => {
        if (facilityIds.length === 0) return;

        setState(prev => {
            const newGrid = prev.grid.map(row => row.map(cell => {
                if (facilityIds.includes(cell.id)) {
                    return { ...cell, preferredSeed: seed };
                }
                return cell;
            }));
            
            const seedName = seed ? ITEMS[seed]?.name : "自动托管";
            addLog(`已将 ${facilityIds.length} 个设施的生产偏好设置为: ${seedName}`, { severity: 'success' });
            return { ...prev, grid: newGrid };
        });
    }, [setState, addLog]);

    const batchDemolish = useCallback((facilityIds: string[]) => {
        if (facilityIds.length === 0) return;

        setState(prev => {
            // Need to clone grid deeply enough or rely on immutability pattern
            let currentGrid = prev.grid.map(row => row.map(c => ({...c}))); 
            let currentRes = { ...prev.resources };
            let successCount = 0;
            let updatedWorkers = [...prev.workers];
            let workersChanged = false;

            // 1. Resolve Targets (Coordinates)
            const targets: {x: number, y: number}[] = [];
            currentGrid.forEach(row => row.forEach(c => {
                if (facilityIds.includes(c.id)) {
                    targets.push({x: c.x, y: c.y});
                }
            }));

            // 2. Iterate and Destroy
            targets.forEach(({x, y}) => {
                const cell = currentGrid[y][x];
                
                if (cell.type === CellType.EMPTY && cell.resourceAmount === 0 && !cell.mergeData) {
                    return;
                }

                if (cell.ownerId !== prev.playerId) return;

                // Handle worker removal (Multi-worker support)
                if (cell.workerIds && cell.workerIds.length > 0) {
                    cell.workerIds.forEach(wid => {
                        const wIdx = updatedWorkers.findIndex(w => w.id === wid);
                        if (wIdx !== -1) {
                            updatedWorkers[wIdx] = { ...updatedWorkers[wIdx], assignedCellId: null };
                            workersChanged = true;
                        }
                    });
                } else if (cell.workerId) { // Fallback
                    const wIdx = updatedWorkers.findIndex(w => w.id === cell.workerId);
                    if (wIdx !== -1) {
                        updatedWorkers[wIdx] = { ...updatedWorkers[wIdx], assignedCellId: null };
                        workersChanged = true;
                    }
                }

                // Execute Demolish
                const res = handleToolAction(cell, ToolType.DESTROY, null, currentRes, { 
                    ignoreStamina: true, 
                    playerId: prev.playerId,
                    hasBase: prev.hasBase 
                });
                
                if (res.success) {
                    currentGrid[y][x] = res.newCell;
                    currentRes = res.newResources;
                    
                    if (res.extraCells) {
                        res.extraCells.forEach(ex => {
                            if (currentGrid[ex.y] && currentGrid[ex.y][ex.x]) {
                                // Clear workers from neighbors (merged)
                                const memberCell = currentGrid[ex.y][ex.x];
                                const memberWorkerIds = memberCell.workerIds || (memberCell.workerId ? [memberCell.workerId] : []);
                                memberWorkerIds.forEach(wid => {
                                    const wIdx = updatedWorkers.findIndex(w => w.id === wid);
                                    if (wIdx !== -1) {
                                        updatedWorkers[wIdx] = { ...updatedWorkers[wIdx], assignedCellId: null };
                                        workersChanged = true;
                                    }
                                });
                                currentGrid[ex.y][ex.x] = { ...currentGrid[ex.y][ex.x], ...ex };
                            }
                        });
                    }
                    successCount++;
                }
            });

            if (successCount > 0) {
                addLog(`批量拆除了 ${successCount} 个建筑。`, { severity: 'success' });
                return { 
                    ...prev, 
                    grid: currentGrid, 
                    resources: currentRes,
                    workers: workersChanged ? updatedWorkers : prev.workers
                };
            }
            return prev;
        });
    }, [setState, addLog]);

    return {
        facilities,
        batchAssignWorkers,
        batchDismissWorkers,
        batchSetConfig,
        batchDemolish,
        removeWorker // Export
    };
}
