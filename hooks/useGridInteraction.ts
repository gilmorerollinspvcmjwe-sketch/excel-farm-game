
import React from 'react';
import { GameState, GamePhase, ToolType, VisibilityState, CellType, DiscoveryType, LogEntry, CellData, ResourceState } from '../types';
import * as FarmingSystem from '../systems/farmingSystem';
import * as GeminiService from '../services/geminiService';
import * as WorkerSystem from '../systems/workerSystem';

export function useGridInteraction(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, type?: LogEntry['type']) => void
) {
    // New Helper: Handle Batch Selection Box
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
        setState(prev => ({ ...prev, selectedCells: newSelection }));
    };

    const handleCellClick = (x: number, y: number, isMultiSelect: boolean) => {
        const { grid, selectedTool, selectedSeed, resources, gamePhase, playerId, selectedCells } = state;
        
        // 1. Selection Logic (If Cursor Tool or Multi-select modifier)
        // If the tool is NOT Cursor, and we didn't hold Ctrl, we might be trying to ACT on existing selection.
        const isActionTool = selectedTool !== ToolType.CURSOR;
        const clickedInSelection = selectedCells.some(c => c.x === x && c.y === y);

        // Standard Selection Update (Non-Action)
        if (!isActionTool || isMultiSelect || (!clickedInSelection && !isActionTool)) {
            let newSelection = isMultiSelect ? [...selectedCells] : [{ x, y }];
            
            if (isMultiSelect) {
                const idx = newSelection.findIndex(c => c.x === x && c.y === y);
                if (idx >= 0) {
                    newSelection.splice(idx, 1);
                } else {
                    newSelection.push({ x, y });
                }
            }
            
            if (gamePhase === GamePhase.SPAWN_SELECTION) {
                 handleSpawnSelect(x, y);
                 setState(prev => ({ ...prev, selectedCells: newSelection }));
                 return;
            }
            
            // Just update selection
            setState(prev => ({ ...prev, selectedCells: newSelection }));
            if (!isActionTool) return; // If cursor, we are done. If tool, proceed to action check below.
        }

        const cell = grid[y][x];

        // Ownership Check
        if (cell.ownerId !== playerId) {
            addLog("你没有该地块的访问权限，无法操作。", 'system');
            return;
        }

        // --- SPECIAL INTERACTION: TAVERN REFRESH ---
        if (cell.type === CellType.TAVERN && cell.ownerId === playerId && selectedTool !== ToolType.DESTROY) {
             const lastRefresh = state.lastTavernRefreshDay;
             const currentDay = state.day;
             
             if (lastRefresh === 0 || currentDay >= lastRefresh + 7) {
                 const newCandidates = WorkerSystem.generateCandidates(3, currentDay);
                 setState(prev => ({
                     ...prev,
                     candidates: newCandidates,
                     lastTavernRefreshDay: currentDay,
                     selectedCells: [{x,y}],
                     logs: [
                         { id: Date.now().toString(), timestamp: `Day ${currentDay}`, message: `酒馆发布了 ${newCandidates.length} 条新的招聘信息！`, type: 'event' },
                         ...prev.logs
                     ]
                 }));
                 return;
             }
        }

        // --- BATCH ACTION LOGIC ---
        // If we are using a tool, and we clicked inside a multi-selection, apply to ALL selected cells.
        // Otherwise, apply only to the clicked cell.
        if (cell.visibility === VisibilityState.VISIBLE) {
            
            const targetCells = (clickedInSelection && selectedCells.length > 1) 
                ? selectedCells 
                : [{ x, y }];

            // Sort target cells to ensure consistent processing order (Top-Left to Bottom-Right)
            targetCells.sort((a, b) => (a.y - b.y) || (a.x - b.x));

            let currentGrid = [...grid]; // We will mutate row references if needed
            let currentRes = { ...resources };
            let currentWorkers = [...state.workers];
            let accumulatedEffects = [...state.activeEffects];
            let successCount = 0;
            let lastLog = "";

            // Loop through targets
            for (const pos of targetCells) {
                const targetCell = currentGrid[pos.y][pos.x];
                
                // Ownership check per cell
                if (targetCell.ownerId !== playerId) continue;

                // Pass UPDATED resources to next iteration to enforce costs
                const result = FarmingSystem.handleToolAction(targetCell, selectedTool, selectedSeed, currentRes);
                
                if (result.success) {
                    // Update Grid Snapshot
                    if (currentGrid[pos.y] === grid[pos.y]) {
                        currentGrid[pos.y] = [...grid[pos.y]]; // Copy row on write
                    }
                    currentGrid[pos.y][pos.x] = result.newCell;
                    
                    // Update Resources Snapshot
                    currentRes = result.newResources;

                    // Worker Cleanup
                    if (targetCell.workerId && result.newCell.type === CellType.EMPTY) {
                        const wIndex = currentWorkers.findIndex(w => w.id === targetCell.workerId);
                        if (wIndex !== -1) {
                            currentWorkers[wIndex] = { ...currentWorkers[wIndex], assignedCellId: null };
                        }
                    }

                    if (result.effects) accumulatedEffects.push(...result.effects);
                    lastLog = result.actionLog || "";
                    successCount++;
                }
            }

            if (successCount > 0) {
                setState(prev => ({ 
                    ...prev, 
                    grid: currentGrid, 
                    resources: currentRes, 
                    workers: currentWorkers,
                    activeEffects: accumulatedEffects
                }));
                
                if (successCount > 1) {
                    addLog(`批量操作：成功处理了 ${successCount} 个地块。`, 'system');
                } else {
                    if (lastLog) addLog(lastLog, 'system');
                }
            } else {
                // If it was a single click and failed, show the specific error
                if (targetCells.length === 1) {
                    // Re-run solely to get the failure message (inefficient but simple)
                    const result = FarmingSystem.handleToolAction(cell, selectedTool, selectedSeed, resources);
                    if (result.actionLog) addLog(result.actionLog, 'system');
                } else {
                    addLog("批量操作未能执行任何动作（条件不满足或资源不足）。", 'system');
                }
            }
        }
    };

    const handleSpawnSelect = (x: number, y: number) => {
        setState(prev => ({ ...prev, gamePhase: GamePhase.PLAYING }));
    };

    const handleExplore = async (x: number, y: number) => {
         const { resources, grid } = state;
        const EXPLORE_COST = 10;
        if (resources.stamina < EXPLORE_COST) {
            addLog("体力不足！", 'system');
            return;
        }
        
        setState(prev => {
            const newGrid = [...prev.grid];
            const cell = { ...newGrid[y][x], visibility: VisibilityState.VISIBLE };
            
            newGrid[y][x] = cell;

            return {
                ...prev,
                grid: newGrid,
                resources: { ...prev.resources, stamina: prev.resources.stamina - EXPLORE_COST }
            };
        });

        // Post-state update logic for AI
        const cell = grid[y][x]; 
        if (cell.discoveryType !== DiscoveryType.NONE && !cell.isDiscoveryRevealed) {
             // Pass AI Provider from state
             GeminiService.generateDiscoveryLore(cell.discoveryType, cell.biome, state.aiProvider).then(lore => {
                addLog(`[探索] 发现了 ${lore.name}: ${lore.desc}`, 'event');
                setState(curr => {
                    const g = [...curr.grid];
                    g[y][x] = { ...g[y][x], isDiscoveryRevealed: true };
                    return {
                        ...curr, 
                        grid: g,
                        resources: { ...curr.resources, gold: curr.resources.gold + 50 }
                    };
                });
            });
        } else {
            addLog(`探索了未知区域 (${x},${y})。`, 'system');
        }
    };

    return {
        handleCellClick,
        handleSpawnSelect,
        handleExplore,
        handleBoxSelect // Exported
    };
}
