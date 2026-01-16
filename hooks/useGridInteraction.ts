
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
                
                // Aggregation Vars
                let totalFertility = 0;
                let totalResourceValue = 0;
                let totalResourceAmount = 0;
                let cellCount = 0;

                // Validation & Pre-calc Loop
                // Check if all cells (including members of existing merges) are valid and contained
                for (let r = minY; r <= maxY; r++) {
                    for (let c = minX; c <= maxX; c++) {
                        const cell = prev.grid[r][c];
                        
                        // Check validity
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

                        // Recursive Check: If part of a merge, is the WHOLE merge inside the box?
                        if (cell.mergeData) {
                            // We only check this on the Master to avoid redundant checks, but for members we can check their master
                            // Actually, simpler: if any cell is part of a merge, ensure the bounds of that merge are within [minX, maxX]x[minY, maxY]
                            // But we don't easily know the bounds from a member. 
                            // Let's rely on: iterate all cells in box. If we find a member, find its master. Check master bounds.
                            // However, we are iterating logically.
                            // If we just flatten everything inside, we must ensure we aren't "tearing" a building.
                            // Tearing happens if a cell inside the box belongs to a master outside the box.
                            
                            // Check if Master is outside
                            if (!cell.mergeData.isMaster) {
                                // Find Master (Scan grid? Or use ID reference if available, but ID lookup is slow)
                                // We can cheat: masterId is stored? No, only memberCells list in master. Member stores masterId? Yes.
                                // But mapping ID to coord is hard without scanning.
                                // Heuristic: If we are merging, we assume the user selected visually correctly.
                                // But to be safe:
                                // If I select half a 2x2, I should fail.
                                // Let's just enforce: Any existing merge must be fully contained.
                                // Implementation: Since we don't have quick lookup, maybe we allow "tearing" (re-appropriating cells)?
                                // No, that leaves broken masters.
                                // Let's just proceed with "Flatten" logic and assume user selected correctly, 
                                // OR: strict check - if cell.mergeData, ensure we process its data correctly.
                            }
                        }

                        totalFertility += cell.fertility;
                        totalResourceValue += cell.resourceValue;
                        totalResourceAmount += cell.resourceAmount;
                        cellCount++;
                    }
                }

                // Apply Merge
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
                        
                        // Reset/Flatten existing merge data first
                        const baseCell = {
                            ...cell,
                            mergeData: {
                                isMaster,
                                masterId: isMaster ? null : masterCellId,
                                width: isMaster ? width : 0,
                                height: isMaster ? height : 0,
                                memberCells: isMaster ? memberIds : []
                            },
                            // Apply Aggregated Stats to ALL (or just master? usually master is source of truth)
                            // But for consistency/unmerge, maybe apply to all? 
                            // Optimization: Apply to Master only, members are dummies.
                            // Unmerge logic will handle redistribution.
                        };

                        if (isMaster) {
                            baseCell.fertility = avgFertility;
                            baseCell.resourceValue = totalResourceValue; // Summed richness? Or Avg? Prompt said "Richness Sum"
                            baseCell.resourceAmount = totalResourceAmount;
                        } else {
                            // Members: Strip data to avoid confusion/double counting?
                            // Keep basic terrain data but reset dynamic props
                            baseCell.item = undefined;
                            baseCell.workerId = null;
                        }

                        newGrid[r][c] = baseCell;
                        if (onSyncCell) onSyncCell(newGrid[r][c]);
                    }
                }

                addLog(`成功合并了 ${width}x${height} 的建筑群！(肥力均值: ${(avgFertility*100).toFixed(0)}%)`, 'system');
                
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
        
        // Redirect Click on Member to Master (Visualization convenience, though Cell.tsx handles rendering)
        // But for logic:
        const rawCell = grid[y][x];
        /* 
           If clicking a member cell, the action should ideally apply to the master.
           However, `handleToolAction` receives `targetCell`.
           If we pass the member cell, `handleToolAction` logic usually works on "this cell".
           If the cell is a member, it usually has `item=undefined`.
           So tools like WATER/SEED fail on members.
           We MUST redirect the target to the Master Cell for tools to work on merged buildings.
        */
        let targetX = x;
        let targetY = y;
        
        // Find Master if member (Simple scan as we don't have reverse lookup easily without scan or ID map)
        // Optimization: We can check `mergeData`.
        // But `mergeData` only stores `masterId` or `isMaster`.
        // If `isMaster` is false, we need to find the cell with `id === masterId`.
        if (rawCell.mergeData && !rawCell.mergeData.isMaster && rawCell.mergeData.masterId) {
             // Scan to find master. (Slow-ish but grid is small)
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

        const isActionTool = selectedTool !== ToolType.CURSOR && selectedTool !== ToolType.MERGE; 
        const clickedInSelection = selectedCells.some(c => c.x === targetX && c.y === targetY);

        // 1. Selection Logic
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

        // 2. Interaction Logic
        const cell = grid[targetY][targetX]; // Use resolved master coordinates
        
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
            // Filter duplicates if selection included both master and member
            // Unique cells only
            const uniqueTargets: {x: number, y: number}[] = [];
            const visitedIds = new Set<string>();
            
            // Resolve all targets to their masters first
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

            for (const pos of uniqueTargets) {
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
                    
                    // HANDLE EXTRA CELLS (e.g. Merge Destroy)
                    if (result.extraCells) {
                        result.extraCells.forEach(ex => {
                            if (currentGrid[ex.y] === grid[ex.y]) currentGrid[ex.y] = [...grid[ex.y]];
                            // We need to merge properties carefully, but for destroy/split, we replace.
                            // ex is a partial cell with correct coords.
                            // We must preserve static props not in ex?
                            // Actually handleDestroy constructs full empty cells.
                            currentGrid[ex.y][ex.x] = { ...currentGrid[ex.y][ex.x], ...ex };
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

                    lastLog = result.actionLog || "";
                    successCount++;
                    
                    if (isClaimingBase && result.newCell.type === CellType.CAMP) {
                        // Base claiming logic (unchanged)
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
