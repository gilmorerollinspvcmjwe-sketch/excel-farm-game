
import React from 'react';
import { GameState, GamePhase, ToolType, VisibilityState, CellType, DiscoveryType, LogEntry, CellData, ResourceState, HazardType, SeasonalStats } from '../types';
import * as FarmingSystem from '../systems/farmingSystem';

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
        
        const isActionTool = selectedTool !== ToolType.CURSOR;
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
        
        // STRICT OWNERSHIP CHECK FOR "SHARED WORLD" MODE
        // Exception: Building a CAMP on unowned land (Claiming initial spot)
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

            for (const pos of targetCells) {
                const targetCell = currentGrid[pos.y][pos.x];
                
                // Double check ownership for batch operations (Exception applied for claiming)
                if (targetCell.ownerId !== playerId && !isClaimingBase) continue;

                // Determine target ID based on tool
                let targetId: string | null = null;
                if (selectedTool === ToolType.SEED) targetId = selectedSeed;
                if (selectedTool === ToolType.BUILD) targetId = selectedBuilding;

                const result = FarmingSystem.handleToolAction(targetCell, selectedTool, targetId, currentRes, { 
                    unlockedTechs,
                    hasBase, // Pass hasBase to control Camp limit
                    playerId // Pass player ID for claiming
                });
                
                if (result.success) {
                    if (currentGrid[pos.y] === grid[pos.y]) currentGrid[pos.y] = [...grid[pos.y]];
                    currentGrid[pos.y][pos.x] = result.newCell;
                    if (onSyncCell) onSyncCell(result.newCell);
                    currentRes = result.newResources;
                    if (result.effects) accumulatedEffects.push(...result.effects);
                    
                    // Merge Stats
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
                    
                    // --- FEATURE: AUTO CLAIM 3x3 FOR CAMP ---
                    if (isClaimingBase && result.newCell.type === CellType.CAMP) {
                        for (let dy = -1; dy <= 1; dy++) {
                            for (let dx = -1; dx <= 1; dx++) {
                                if (dx === 0 && dy === 0) continue; // Skip center (already handled)
                                const ny = pos.y + dy;
                                const nx = pos.x + dx;
                                
                                // Boundary Check
                                if (ny >= 0 && ny < currentGrid.length && nx >= 0 && nx < currentGrid[0].length) {
                                    // Make copy of row if needed
                                    if (currentGrid[ny] === grid[ny]) currentGrid[ny] = [...grid[ny]];
                                    
                                    const neighbor = currentGrid[ny][nx];
                                    // Claim Check: Must be unowned and no hazard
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

                    // If building started, don't continue batch to avoid over-spending
                    // Or if claiming base (only 1 allow)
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

                    return { 
                        ...prev, 
                        grid: currentGrid, 
                        resources: currentRes, 
                        activeEffects: accumulatedEffects,
                        currentSeasonStats: newStats
                    };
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
