
import React from 'react';
import { GameState, GamePhase, ToolType, VisibilityState, CellType, DiscoveryType, LogEntry, CellData, ResourceState, HazardType, SeasonalStats, Merchant } from '../types';
import * as FarmingSystem from '../systems/farmingSystem';
import * as QuestSystem from '../systems/questSystem';
import * as BuildingSystem from '../systems/buildingSystem';
import { BUILDINGS } from '../data/gameData'; // Needed for build time lookup
import { generateMerchant } from '../systems/merchantSystem';

export function useGridInteraction(
    state: GameState,
    setState: (newState: GameState | ((prev: GameState) => GameState)) => void,
    addLog: (message: string, type?: LogEntry['type']) => void,
    onSyncCell?: (cell: CellData) => void 
) {
    const handleBoxSelect = (start: {x: number, y: number}, end: {x: number, y: number}) => {
        // ... (Merge logic remains unchanged, omitted for brevity but preserved in implementation) ...
        const minX = Math.min(start.x, end.x);
        const maxX = Math.max(start.x, end.x);
        const minY = Math.min(start.y, end.y);
        const maxY = Math.max(start.y, end.y);

        if (state.selectedTool === ToolType.MERGE) {
            const width = maxX - minX + 1;
            const height = maxY - minY + 1;
            
            if (width < 2 && height < 2) {
                if (width * height < 2) return;
            }

            setState((prev: GameState) => {
                const targetCell = prev.grid[minY][minX];
                const targetType = targetCell.type;
                
                let totalFertility = 0;
                let totalResourceValue = 0;
                let totalResourceAmount = 0;
                let cellCount = 0;

                for (let r = minY; r <= maxY; r++) {
                    for (let c = minX; c <= maxX; c++) {
                        const cell = prev.grid[r][c];
                        if (cell.type === CellType.EMPTY || cell.type === CellType.CAMP) {
                            addLog("合并失败：包含空地或基地。", 'system');
                            return prev;
                        }
                        if (cell.type !== targetType) {
                            addLog("合并失败：包含不同类型的建筑。", 'system');
                            return prev;
                        }
                        if (cell.ownerId !== prev.playerId) {
                            addLog("合并失败：包含他人的领地。", 'system');
                            return prev;
                        }
                        totalFertility += cell.fertility;
                        totalResourceValue += cell.resourceValue;
                        totalResourceAmount += cell.resourceAmount;
                        cellCount++;
                    }
                }

                const newGrid = prev.grid.map(row => row.map(c => ({...c})));
                const masterCellId = newGrid[minY][minX].id;
                const avgFertility = parseFloat((totalFertility / cellCount).toFixed(2));
                const memberIds: string[] = [];

                for (let r = minY; r <= maxY; r++) {
                    for (let c = minX; c <= maxX; c++) {
                        memberIds.push(newGrid[r][c].id);
                    }
                }

                for (let r = minY; r <= maxY; r++) {
                    for (let c = minX; c <= maxX; c++) {
                        const isMaster = r === minY && c === minX;
                        const cell = newGrid[r][c];
                        const baseCell = {
                            ...cell,
                            mergeData: {
                                isMaster,
                                masterId: isMaster ? null : masterCellId,
                                width: isMaster ? width : 0,
                                height: isMaster ? height : 0,
                                memberCells: isMaster ? memberIds : []
                            },
                        };

                        if (isMaster) {
                            baseCell.fertility = avgFertility;
                            baseCell.resourceValue = totalResourceValue; 
                            baseCell.resourceAmount = totalResourceAmount;
                        } else {
                            baseCell.item = undefined;
                            baseCell.workerId = null;
                        }

                        newGrid[r][c] = baseCell;
                        if (onSyncCell) onSyncCell(newGrid[r][c]);
                    }
                }

                addLog(`成功合并了 ${width}x${height} 的建筑群！(肥力均值: ${(avgFertility*100).toFixed(0)}%)`, 'system');
                const nextState = QuestSystem.checkQuestProgress({ ...prev, grid: newGrid }, { type: 'ACTION', targetId: 'MERGE', amount: 1 });
                return nextState;
            });
            return;
        }

        const newSelection: {x: number, y: number}[] = [];
        for (let r = minY; r <= maxY; r++) {
            for (let c = minX; c <= maxX; c++) {
                newSelection.push({x: c, y: r});
            }
        }
        setState((prev: GameState) => ({ ...prev, selectedCells: newSelection }));
    };

    const handleCellClick = (x: number, y: number, isMultiSelect: boolean) => {
        const { grid, selectedTool, selectedSeed, selectedBuilding, resources, gamePhase, playerId, selectedCells, unlockedTechs, hasBase, movingSourceId, cheatMode } = state;
        
        // --- RELOCATE LOGIC (Time-Based Update) ---
        if (selectedTool === ToolType.RELOCATE && movingSourceId) {
            const targetCell = grid[y][x];
            
            // 1. Validate Target
            if (targetCell.type !== CellType.EMPTY) {
                addLog("搬迁失败：目标地块不是空地。", 'system');
                return;
            }
            if (targetCell.ownerId !== playerId) {
                addLog("搬迁失败：必须在自己的领地上。", 'system');
                return;
            }
            if (targetCell.hazardType && targetCell.hazardType !== HazardType.NONE) {
                addLog("搬迁失败：目标地块存在危险。", 'system');
                return;
            }

            // 2. Find Source
            let sourceX = -1, sourceY = -1;
            let sourceCell: CellData | null = null;
            
            for(let r=0; r<grid.length; r++) {
                for(let c=0; c<grid[0].length; c++) {
                    if (grid[r][c].id === movingSourceId) {
                        sourceCell = grid[r][c];
                        sourceX = c; sourceY = r;
                        break;
                    }
                }
            }

            if (!sourceCell) {
                addLog("错误：源建筑丢失。", 'system');
                setState((prev: GameState) => ({ ...prev, selectedTool: ToolType.CURSOR, movingSourceId: null }));
                return;
            }

            // 3. Terrain Check
            const check = BuildingSystem.canBuildOnCell(sourceCell.type, targetCell, unlockedTechs);
            if (!check.allowed) {
                addLog(`搬迁失败：${check.reason}`, 'system');
                return;
            }

            // 4. Execute Move (Start Construction)
            const STAMINA_COST = 10;
            if (!cheatMode.infiniteStamina && resources.stamina < STAMINA_COST) {
                addLog("体力不足！搬迁需要 10 点体力。", 'system');
                return;
            }

            const def = BUILDINGS[sourceCell.type];
            // Duration = BuildTime / 2 (Round up)
            const relocateDuration = Math.ceil((def?.buildTime || 2) / 2);

            setState((prev: GameState) => {
                const newGrid = prev.grid.map(row => row.map(c => ({...c})));
                const newRes = { ...prev.resources, stamina: prev.cheatMode.infiniteStamina ? prev.resources.stamina : prev.resources.stamina - STAMINA_COST };
                
                // Copy properties to Target, but set as CONSTRUCTION
                const movedCell = {
                    ...newGrid[y][x],
                    // We retain the ID/Coords of target, but copy state props
                    type: CellType.CONSTRUCTION, // Set as construction
                    item: sourceCell!.item,
                    level: sourceCell!.level,
                    growth: sourceCell!.growth,
                    currentStage: sourceCell!.currentStage,
                    readyToHarvest: sourceCell!.readyToHarvest,
                    productReady: sourceCell!.productReady,
                    productCount: sourceCell!.productCount,
                    troughAmount: sourceCell!.troughAmount,
                    manureCount: sourceCell!.manureCount,
                    animalState: sourceCell!.animalState,
                    fishingData: sourceCell!.fishingData,
                    processingData: sourceCell!.processingData,
                    // Note: We copy constructionData if any (unlikely for active building) or create new
                    constructionData: {
                        targetBuildingType: sourceCell!.type,
                        currentProgress: 0,
                        totalDuration: relocateDuration,
                        mode: 'RELOCATE' as const
                    },
                    // References
                    workerId: sourceCell!.workerId,
                    workerIds: sourceCell!.workerIds,
                    residentIds: sourceCell!.residentIds
                };

                // Clear Source (Keep Source ID/Coords/Terrain, reset props)
                const clearedSource = {
                    ...newGrid[sourceY][sourceX],
                    type: CellType.EMPTY,
                    item: undefined,
                    workerId: null,
                    workerIds: [],
                    residentIds: [],
                    level: 1,
                    growth: 0,
                    currentStage: 0,
                    readyToHarvest: false,
                    productReady: false,
                    animalState: undefined,
                    fishingData: undefined,
                    processingData: undefined,
                    constructionData: undefined
                };

                newGrid[y][x] = movedCell;
                newGrid[sourceY][sourceX] = clearedSource;

                // 5. Update Worker/Resident References
                const newWorkers = prev.workers.map(w => {
                    let updated = { ...w };
                    if (w.assignedCellId === movingSourceId) {
                        updated.assignedCellId = targetCell.id;
                    }
                    if (w.homeCellId === movingSourceId) {
                        updated.homeCellId = targetCell.id;
                    }
                    return updated;
                });

                if (onSyncCell) {
                    onSyncCell(movedCell);
                    onSyncCell(clearedSource);
                }

                addLog(`开始搬迁！(预计需 ${relocateDuration} 周期)`, 'system');
                
                return {
                    ...prev,
                    grid: newGrid,
                    resources: newRes,
                    workers: newWorkers,
                    selectedTool: ToolType.CURSOR,
                    movingSourceId: null,
                    selectedCells: [{x, y}] // Select new loc
                };
            });
            return;
        }

        // ... (Rest of function for standard clicks remains unchanged) ...
        const rawCell = grid[y][x];
        let targetX = x;
        let targetY = y;
        
        if (rawCell.mergeData && !rawCell.mergeData.isMaster && rawCell.mergeData.masterId) {
             for(let r=0; r<grid.length; r++){
                 for(let c=0; c<grid[0].length; c++){
                     if (grid[r][c].id === rawCell.mergeData.masterId) {
                         targetX = c;
                         targetY = r;
                         break;
                     }
                 }
             }
        }

        const isActionTool = selectedTool !== ToolType.CURSOR && selectedTool !== ToolType.MERGE && selectedTool !== ToolType.RELOCATE; 
        const clickedInSelection = selectedCells.some(c => c.x === targetX && c.y === targetY);

        if (!isActionTool || isMultiSelect || (!clickedInSelection && !isActionTool)) {
            let newSelection = isMultiSelect ? [...selectedCells] : [{ x: targetX, y: targetY }];
            if (isMultiSelect) {
                const idx = newSelection.findIndex(c => c.x === targetX && c.y === targetY);
                if (idx >= 0) newSelection.splice(idx, 1);
                else newSelection.push({ x: targetX, y: targetY });
            }
            if (gamePhase === GamePhase.SPAWN_SELECTION) {
                 handleSpawnSelect(targetX, targetY);
                 setState((prev: GameState) => ({ ...prev, selectedCells: newSelection }));
                 return;
            }
            setState((prev: GameState) => ({ ...prev, selectedCells: newSelection }));
            if (!isActionTool) return;
        }

        const cell = grid[targetY][targetX]; 
        const isClaimingBase = selectedTool === ToolType.BUILD && selectedBuilding === CellType.CAMP && !hasBase;
        
        if (cell.ownerId !== playerId && !isClaimingBase) {
            if (cell.ownerId) {
                addLog("权限限制：这是其他玩家的领地，仅限查看。", 'system');
            } else {
                addLog("请先购买这块土地 (如果是建立首个基地，请直接点击空地)。", 'system');
            }
            return;
        }

        if (cell.visibility === VisibilityState.VISIBLE) {
            const targetCells = (clickedInSelection && selectedCells.length > 1) ? selectedCells : [{ x: targetX, y: targetY }];
            const uniqueTargets: {x: number, y: number}[] = [];
            const visitedIds = new Set<string>();
            
            targetCells.forEach(pos => {
                const c = grid[pos.y][pos.x];
                let tx = pos.x, ty = pos.y;
                if (c.mergeData && !c.mergeData.isMaster && c.mergeData.masterId) {
                     for(let r=0; r<grid.length; r++){
                         for(let cIter=0; cIter<grid[0].length; cIter++){
                             if (grid[r][cIter].id === c.mergeData.masterId) {
                                 tx = cIter; ty = r; break;
                             }
                         }
                     }
                }
                const resolvedId = grid[ty][tx].id;
                if (!visitedIds.has(resolvedId)) {
                    visitedIds.add(resolvedId);
                    uniqueTargets.push({x: tx, y: ty});
                }
            });

            uniqueTargets.sort((a, b) => (a.y - b.y) || (a.x - b.x));

            let currentGrid = [...grid]; 
            let currentRes = { ...resources };
            let accumulatedEffects = [...state.activeEffects];
            let accumulatedStats: Partial<SeasonalStats> = { itemProduction: {} };
            let successCount = 0;
            let lastLog = "";
            let claimedCellsCount = 0;
            let collectedQuestEvents: any[] = [];
            let newMerchant: Merchant | null = null; // Track if we spawn a merchant

            for (const pos of uniqueTargets) {
                const targetCell = currentGrid[pos.y][pos.x];
                if (targetCell.ownerId !== playerId && !isClaimingBase) continue;

                let targetId: string | null = null;
                if (selectedTool === ToolType.SEED) targetId = selectedSeed;
                if (selectedTool === ToolType.BUILD) targetId = selectedBuilding;
                if (selectedTool === ToolType.INTERACT) targetId = selectedSeed; // For stocking fish fry

                const result = FarmingSystem.handleToolAction(targetCell, selectedTool, targetId, currentRes, { 
                    unlockedTechs,
                    hasBase, 
                    playerId,
                    ignoreStamina: cheatMode.infiniteStamina // Pass infinite stamina flag
                });
                
                if (result.success) {
                    // Check for Merchant Spawn Logic (Market finished building)
                    if (result.newCell.type === CellType.MARKET && targetCell.type === CellType.CONSTRUCTION) {
                        newMerchant = generateMerchant(state.environment.currentSeason, state.day, 'SEED_TRADER');
                        lastLog = "集市建成！种子商闻讯赶来。";
                    }

                    if (currentGrid[pos.y] === grid[pos.y]) currentGrid[pos.y] = [...grid[pos.y]];
                    currentGrid[pos.y][pos.x] = result.newCell;
                    if (onSyncCell) onSyncCell(result.newCell);
                    
                    if (result.extraCells) {
                        result.extraCells.forEach(ex => {
                            if (currentGrid[ex.y] === grid[ex.y]) currentGrid[ex.y] = [...grid[ex.y]];
                            // FIX: Preserve original cell ID to avoid garbled IDs from temp updates
                            const originalId = currentGrid[ex.y][ex.x].id;
                            currentGrid[ex.y][ex.x] = { ...currentGrid[ex.y][ex.x], ...ex, id: originalId };
                            if (onSyncCell) onSyncCell(currentGrid[ex.y][ex.x]);
                        });
                    }

                    currentRes = result.newResources;
                    if (result.effects) accumulatedEffects.push(...result.effects);
                    if (result.questEvents) collectedQuestEvents.push(...result.questEvents);
                    
                    if (result.statsUpdate) {
                        Object.entries(result.statsUpdate).forEach(([key, val]) => {
                            if (key === 'itemProduction') {
                                const incoming = val as Record<string, number>;
                                const current = accumulatedStats.itemProduction || {};
                                Object.entries(incoming).forEach(([itemId, count]) => {
                                    current[itemId] = (current[itemId] || 0) + count;
                                });
                                accumulatedStats.itemProduction = current;
                            } else {
                                // @ts-ignore
                                accumulatedStats[key] = (accumulatedStats[key] || 0) + (val as number);
                            }
                        });
                    }

                    if (!newMerchant) lastLog = result.actionLog || ""; // Don't overwrite merchant log
                    successCount++;
                    
                    if (isClaimingBase && result.newCell.type === CellType.CAMP) {
                        for (let dy = -1; dy <= 1; dy++) {
                            for (let dx = -1; dx <= 1; dx++) {
                                if (dx === 0 && dy === 0) continue; 
                                const ny = pos.y + dy;
                                const nx = pos.x + dx;
                                if (ny >= 0 && ny < currentGrid.length && nx >= 0 && nx < currentGrid[0].length) {
                                    if (currentGrid[ny] === grid[ny]) currentGrid[ny] = [...grid[ny]];
                                    const neighbor = currentGrid[ny][nx];
                                    if (!neighbor.ownerId && neighbor.hazardType === HazardType.NONE && neighbor.type === CellType.EMPTY) {
                                        currentGrid[ny][nx] = { ...neighbor, ownerId: playerId, visibility: VisibilityState.VISIBLE };
                                        if (onSyncCell) onSyncCell(currentGrid[ny][nx]);
                                        claimedCellsCount++;
                                    }
                                }
                            }
                        }
                    }
                    if (selectedTool === ToolType.BUILD && (targetCell.type === CellType.EMPTY || isClaimingBase)) break;
                }
            }

            if (successCount > 0) {
                setState((prev: GameState) => {
                    const newStats = { ...prev.currentSeasonStats };
                    Object.entries(accumulatedStats).forEach(([key, val]) => {
                        if (key === 'itemProduction') {
                            const incoming = val as Record<string, number>;
                            const current = newStats.itemProduction || {};
                            Object.entries(incoming).forEach(([itemId, count]) => {
                                current[itemId] = (current[itemId] || 0) + count;
                            });
                            newStats.itemProduction = current;
                        } else {
                            // @ts-ignore
                            newStats[key] = (newStats[key] || 0) + (val as number);
                        }
                    });

                    let nextState = { 
                        ...prev, 
                        grid: currentGrid, 
                        resources: currentRes, 
                        activeEffects: accumulatedEffects,
                        currentSeasonStats: newStats
                    };
                    
                    // APPLY MERCHANT SPAWN
                    if (newMerchant) {
                        nextState.merchant = newMerchant;
                    }

                    collectedQuestEvents.forEach(evt => {
                        nextState = QuestSystem.checkQuestProgress(nextState, evt);
                    });

                    if (selectedTool === ToolType.BUILD && successCount > 0) {
                        nextState = QuestSystem.checkQuestProgress(nextState, { type: 'BUILD', targetId: selectedBuilding || 'UNKNOWN', amount: successCount });
                    }

                    return nextState;
                });
                
                if (claimedCellsCount > 0) {
                    addLog(`基地建立！已自动圈占周围 ${claimedCellsCount} 块安全土地。`, 'system');
                } else if (successCount > 1) {
                    addLog(`批量操作完成：处理了 ${successCount} 个单元格。`, 'system');
                } else if (lastLog) {
                    addLog(lastLog, 'system');
                }
            }
        }
    };

    const handleSpawnSelect = (x: number, y: number) => {
        setState((prev: GameState) => ({ ...prev, gamePhase: GamePhase.PLAYING }));
    };

    const handleExplore = async (x: number, y: number) => {
        const EXPLORE_COST = 10;
        if (!state.cheatMode.infiniteStamina && state.resources.stamina < EXPLORE_COST) {
            addLog("体力不足！", 'system');
            return;
        }
        setState((prev: GameState) => {
            const newGrid = [...prev.grid];
            newGrid[y][x] = { ...newGrid[y][x], visibility: VisibilityState.VISIBLE };
            return {
                ...prev,
                grid: newGrid,
                resources: { ...prev.resources, stamina: prev.cheatMode.infiniteStamina ? prev.resources.stamina : prev.resources.stamina - EXPLORE_COST }
            };
        });
        addLog(`探索了未知区域 (${x},${y})。`, 'system');
    };

    return { handleCellClick, handleSpawnSelect, handleExplore, handleBoxSelect };
}
