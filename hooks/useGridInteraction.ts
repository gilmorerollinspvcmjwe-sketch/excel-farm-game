
import React from 'react';
import { GameState, GamePhase, ToolType, VisibilityState, CellType, DiscoveryType, LogEntry, CellData, ResourceState, HazardType, SeasonalStats } from '../types';
import * as FarmingSystem from '../systems/farmingSystem';
import * as QuestSystem from '../systems/questSystem';

export function useGridInteraction(
    state: GameState,
    setState: (newState: GameState | ((prev: GameState) => GameState)) => void,
    addLog: (message: string, type?: LogEntry['type']) => void,
    onSyncCell?: (cell: CellData) => void 
) {
    const handleBoxSelect = (start: {x: number, y: number}, end: {x: number, y: number}) => {
        const minX = Math.min(start.x, end.x);
        const maxX = Math.max(start.x, end.x);
        const minY = Math.min(start.y, end.y);
        const maxY = Math.max(start.y, end.y);

        // If MERGE tool is active, try to merge immediately
        if (state.selectedTool === ToolType.MERGE) {
            const width = maxX - minX + 1;
            const height = maxY - minY + 1;
            
            if (width < 2 && height < 2) {
                if (width * height < 2) return;
            }

            setState((prev: GameState) => {
                const targetCell = prev.grid[minY][minX];
                const targetType = targetCell.type;
                const targetOwner = targetCell.ownerId;

                // Validation Loop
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
                        if (cell.mergeData) {
                            addLog("合并失败：包含已合并的建筑。", 'system');
                            return prev;
                        }
                    }
                }

                // Apply Merge
                const newGrid = prev.grid.map(row => row.map(c => ({...c})));
                const masterId = `${minX},${minY}`;
                const masterCellId = newGrid[minY][minX].id;
                
                const memberIds: string[] = [];
                for (let r = minY; r <= maxY; r++) {
                    for (let c = minX; c <= maxX; c++) {
                        memberIds.push(newGrid[r][c].id);
                    }
                }

                for (let r = minY; r <= maxY; r++) {
                    for (let c = minX; c <= maxX; c++) {
                        const isMaster = r === minY && c === minX;
                        newGrid[r][c].mergeData = {
                            isMaster,
                            masterId: isMaster ? null : masterCellId,
                            width: isMaster ? width : 0,
                            height: isMaster ? height : 0,
                            memberCells: isMaster ? memberIds : []
                        };
                        if (onSyncCell) onSyncCell(newGrid[r][c]);
                    }
                }

                addLog(`成功合并了 ${width}x${height} 的建筑群！效率提升。`, 'system');
                
                // Quest Check
                const nextState = QuestSystem.checkQuestProgress({ ...prev, grid: newGrid }, { type: 'ACTION', targetId: 'MERGE', amount: 1 });
                return nextState;
            });
            return;
        }

        // Standard Selection
        const newSelection: {x: number, y: number}[] = [];
        for (let r = minY; r <= maxY; r++) {
            for (let c = minX; c <= maxX; c++) {
                newSelection.push({x: c, y: r});
            }
        }
        setState((prev: GameState) => ({ ...prev, selectedCells: newSelection }));
    };

    const handleCellClick = (x: number, y: number, isMultiSelect: boolean) => {
        const { grid, selectedTool, selectedSeed, selectedBuilding, resources, gamePhase, playerId, selectedCells, unlockedTechs, hasBase } = state;
        
        const isActionTool = selectedTool !== ToolType.CURSOR && selectedTool !== ToolType.MERGE; 
        const clickedInSelection = selectedCells.some(c => c.x === x && c.y === y);

        // 1. Selection Logic (Always Allowed)
        if (!isActionTool || isMultiSelect || (!clickedInSelection && !isActionTool)) {
            let newSelection = isMultiSelect ? [...selectedCells] : [{ x, y }];
            if (isMultiSelect) {
                const idx = newSelection.findIndex(c => c.x === x && c.y === y);
                if (idx >= 0) newSelection.splice(idx, 1);
                else newSelection.push({ x, y });
            }
            if (gamePhase === GamePhase.SPAWN_SELECTION) {
                 handleSpawnSelect(x, y);
                 setState((prev: GameState) => ({ ...prev, selectedCells: newSelection }));
                 return;
            }
            setState((prev: GameState) => ({ ...prev, selectedCells: newSelection }));
            if (!isActionTool) return;
        }

        // 2. Interaction Logic (Tools)
        const cell = grid[y][x];
        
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
            const targetCells = (clickedInSelection && selectedCells.length > 1) ? selectedCells : [{ x, y }];
            targetCells.sort((a, b) => (a.y - b.y) || (a.x - b.x));

            let currentGrid = [...grid]; 
            let currentRes = { ...resources };
            let accumulatedEffects = [...state.activeEffects];
            let accumulatedStats: Partial<SeasonalStats> = { itemProduction: {} };
            let successCount = 0;
            let lastLog = "";
            let claimedCellsCount = 0;
            let collectedQuestEvents: any[] = [];

            for (const pos of targetCells) {
                const targetCell = currentGrid[pos.y][pos.x];
                
                if (targetCell.ownerId !== playerId && !isClaimingBase) continue;

                let targetId: string | null = null;
                if (selectedTool === ToolType.SEED) targetId = selectedSeed;
                if (selectedTool === ToolType.BUILD) targetId = selectedBuilding;

                const result = FarmingSystem.handleToolAction(targetCell, selectedTool, targetId, currentRes, { 
                    unlockedTechs,
                    hasBase, 
                    playerId 
                });
                
                if (result.success) {
                    if (currentGrid[pos.y] === grid[pos.y]) currentGrid[pos.y] = [...grid[pos.y]];
                    currentGrid[pos.y][pos.x] = result.newCell;
                    if (onSyncCell) onSyncCell(result.newCell);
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

                    lastLog = result.actionLog || "";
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
                                        currentGrid[ny][nx] = {
                                            ...neighbor,
                                            ownerId: playerId,
                                            visibility: VisibilityState.VISIBLE
                                        };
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
                    // Merge accumulatedStats into currentSeasonStats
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

                    // Process Quest Events
                    collectedQuestEvents.forEach(evt => {
                        nextState = QuestSystem.checkQuestProgress(nextState, evt);
                    });

                    // Build Trigger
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
        if (state.resources.stamina < EXPLORE_COST) {
            addLog("体力不足！", 'system');
            return;
        }
        setState((prev: GameState) => {
            const newGrid = [...prev.grid];
            newGrid[y][x] = { ...newGrid[y][x], visibility: VisibilityState.VISIBLE };
            return {
                ...prev,
                grid: newGrid,
                resources: { ...prev.resources, stamina: prev.resources.stamina - EXPLORE_COST }
            };
        });
        addLog(`探索了未知区域 (${x},${y})。`, 'system');
    };

    return { handleCellClick, handleSpawnSelect, handleExplore, handleBoxSelect };
}
