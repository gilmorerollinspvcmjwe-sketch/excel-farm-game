
import React from 'react';
import { GameState, GamePhase, ToolType, VisibilityState, CellType, DiscoveryType, LogEntry } from '../types';
import * as FarmingSystem from '../systems/farmingSystem';
import * as GeminiService from '../services/geminiService';
import * as WorkerSystem from '../systems/workerSystem';

export function useGridInteraction(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, type?: LogEntry['type']) => void
) {
    const handleCellClick = (x: number, y: number, isMultiSelect: boolean) => {
        const { grid, selectedTool, selectedSeed, resources, gamePhase, playerId } = state;
        
        let newSelection = isMultiSelect ? [...state.selectedCells] : [{ x, y }];
        
        if (isMultiSelect) {
            const idx = newSelection.findIndex(c => c.x === x && c.y === y);
            if (idx >= 0) {
                newSelection.splice(idx, 1);
            } else {
                newSelection.push({ x, y });
            }
        }
        
        // Update selection immediately
        if (gamePhase === GamePhase.SPAWN_SELECTION) {
             handleSpawnSelect(x, y);
             setState(prev => ({ ...prev, selectedCells: newSelection }));
             return;
        }

        const cell = grid[y][x];

        // Ownership Check for Tool usage (except Cursor)
        if (cell.ownerId !== playerId && selectedTool !== ToolType.CURSOR) {
            addLog("你没有该地块的访问权限，无法操作。", 'system');
            setState(prev => ({ ...prev, selectedCells: newSelection }));
            return;
        }

        // --- SPECIAL INTERACTION: TAVERN REFRESH ---
        // Logic: Trigger if clicking a Tavern, owned by player, and tool is NOT destroy.
        // This ensures inspection works even if Build/Hoe tool is active.
        if (cell.type === CellType.TAVERN && cell.ownerId === playerId && selectedTool !== ToolType.DESTROY) {
             const lastRefresh = state.lastTavernRefreshDay;
             const currentDay = state.day;
             
             // Check Refresh Condition:
             // 1. Never refreshed (0) -> Immediate (Built just now or first visit)
             // 2. 7 Days passed since last refresh
             if (lastRefresh === 0 || currentDay >= lastRefresh + 7) {
                 const newCandidates = WorkerSystem.generateCandidates(3, currentDay);
                 
                 // ATOMIC UPDATE: Merge state and log to prevent batching issues
                 setState(prev => ({
                     ...prev,
                     candidates: newCandidates,
                     lastTavernRefreshDay: currentDay,
                     selectedCells: newSelection, // Force selection update here
                     logs: [
                         {
                             id: Date.now().toString(),
                             timestamp: `Day ${currentDay}`,
                             message: `酒馆发布了 ${newCandidates.length} 条新的招聘信息！`,
                             type: 'event'
                         },
                         ...prev.logs
                     ]
                 }));
                 return; // Stop here, we handled the interaction
             }
        }

        // --- STANDARD TOOL ACTION ---
        if (cell.visibility === VisibilityState.VISIBLE && selectedTool !== ToolType.CURSOR) {
            const result = FarmingSystem.handleToolAction(cell, selectedTool, selectedSeed, resources);
            if (result.success) {
                setState(prev => {
                    const newGrid = [...prev.grid];
                    newGrid[y][x] = result.newCell;
                    
                    // Cleanup worker if cell changed significantly (handled in handleToolAction mostly, but safe check here)
                    let newWorkers = [...prev.workers];
                    if (cell.workerId && result.newCell.type !== CellType.CONSTRUCTION && result.newCell.type === CellType.EMPTY) {
                        const wIndex = newWorkers.findIndex(w => w.id === cell.workerId);
                        if (wIndex !== -1) {
                            newWorkers[wIndex] = { ...newWorkers[wIndex], assignedCellId: null };
                        }
                    }

                    const newEffects = result.effects || [];

                    return { 
                        ...prev, 
                        grid: newGrid, 
                        resources: result.newResources, 
                        workers: newWorkers,
                        selectedCells: newSelection,
                        activeEffects: [...prev.activeEffects, ...newEffects] 
                    };
                });
                if (result.actionLog) addLog(result.actionLog, 'system');
            } else {
                // Action failed (e.g. invalid target), but still select the cell
                if (result.actionLog) addLog(result.actionLog, 'system');
                setState(prev => ({ ...prev, selectedCells: newSelection }));
            }
        } else {
            // Just selection update (Inspection)
            setState(prev => ({ ...prev, selectedCells: newSelection }));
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
             GeminiService.generateDiscoveryLore(cell.discoveryType, cell.biome).then(lore => {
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
        handleExplore
    };
}
