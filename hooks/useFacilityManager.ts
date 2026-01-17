
import React, { useMemo, useCallback } from 'react';
import { GameState, CellType, ItemType, ToolType, LogEntry, FacilityEntry, HazardType, WeatherType, ZonePolicy, BuildingCategory } from '../types';
import { BUILDINGS, ITEMS } from '../data/gameData';
import * as WorkerSystem from '../systems/workerSystem';
import { handleToolAction } from '../systems/actions/toolHandler';

// Extend interface locally or assume it's updated in types
export interface EnrichedFacilityEntry extends FacilityEntry {
    category: BuildingCategory;
    zoneName?: string;
    zoneColor?: string;
    workerCapacity: number; // New field
    mergeInfo?: { width: number, height: number, size: number }; // New field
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
                else if (def.workerCapacity > 0 && !cell.workerId) {
                    status = 'IDLE';
                }
                // Active (For 0 capacity buildings, explicit ACTIVE)
                else if (def.workerCapacity === 0) {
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
                    const size = cell.mergeData.width * cell.mergeData.height;
                    efficiency += (size * 5);
                    mergeInfo = { width: cell.mergeData.width, height: cell.mergeData.height, size };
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
                    workerId: cell.workerId,
                    workerCapacity: def.workerCapacity, // Pass capacity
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

    // --- 2. BATCH OPERATIONS ---

    const batchAssignWorkers = useCallback((facilityIds: string[]) => {
        if (facilityIds.length === 0) return;

        setState(prev => {
            let currentState = { ...prev };
            let successCount = 0;

            // Iterate through requested IDs
            facilityIds.forEach(id => {
                // Find facility in current state snapshot
                let cellExists = false;
                let cellData = null;
                
                // Need to find the cell (ID lookup not efficient in 2D array but necessary)
                for(let r=0; r<currentState.grid.length; r++) {
                    for(let c=0; c<currentState.grid[0].length; c++) {
                        if (currentState.grid[r][c].id === id) {
                            cellData = currentState.grid[r][c];
                            cellExists = true;
                            break;
                        }
                    }
                    if (cellExists) break;
                }

                if (!cellExists || !cellData) return;
                
                // Only try to assign if currently empty
                if (!cellData.workerId) {
                    // Reuse existing single-assign logic which finds first idle worker
                    const res = WorkerSystem.toggleWorkerAssignment(currentState, id);
                    if (res.success) {
                        currentState = res.newState;
                        successCount++;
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
                // Check if cell has worker
                let hasWorker = false;
                let cellData = null;
                for(let r=0; r<currentState.grid.length; r++) {
                    for(let c=0; c<currentState.grid[0].length; c++) {
                        if (currentState.grid[r][c].id === id) {
                            cellData = currentState.grid[r][c];
                            if (cellData.workerId) hasWorker = true;
                            break;
                        }
                    }
                    if (hasWorker) break;
                }

                if (hasWorker) {
                    // Use toggle to unassign
                    const res = WorkerSystem.toggleWorkerAssignment(currentState, id);
                    if (res.success) {
                        currentState = res.newState;
                        successCount++;
                    }
                }
            });

            if (successCount > 0) {
                addLog(`批量撤回了 ${successCount} 个岗位的员工。`, { severity: 'success' });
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
            // Note: Since we are modifying currentGrid, we must check if target is still valid (not already destroyed via merge cleanup)
            targets.forEach(({x, y}) => {
                const cell = currentGrid[y][x];
                
                // If it was already turned to empty (by merge cleanup), skip
                if (cell.type === CellType.EMPTY && cell.resourceAmount === 0 && !cell.mergeData) {
                    return;
                }

                // Check permissions (should be handled by list filter but safe to double check)
                if (cell.ownerId !== prev.playerId) return;

                // Handle worker removal BEFORE destroy logic to update worker state list
                if (cell.workerId) {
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
                    
                    // Handle Merged Members clearing (Extra cells return from destroy logic)
                    if (res.extraCells) {
                        res.extraCells.forEach(ex => {
                            if (currentGrid[ex.y] && currentGrid[ex.y][ex.x]) {
                                // Also free workers from members if any (unlikely but safe)
                                const memberCell = currentGrid[ex.y][ex.x];
                                if (memberCell.workerId) {
                                    const wIdx = updatedWorkers.findIndex(w => w.id === memberCell.workerId);
                                    if (wIdx !== -1) {
                                        updatedWorkers[wIdx] = { ...updatedWorkers[wIdx], assignedCellId: null };
                                        workersChanged = true;
                                    }
                                }
                                
                                // Merge properties properly (keep ID/Owner/Vis, reset others)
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
        batchDemolish
    };
}
