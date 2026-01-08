
import { GameState, GamePhase, ToolType, VisibilityState, CellType, DiscoveryType, LogEntry } from '../../types';
import * as FarmingSystem from '../../systems/farmingSystem';
import * as GeminiService from '../../services/geminiService';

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
        // Note: We use functional update in setState inside main hook, but here we construct the partial update
        // We need to be careful not to overwrite state if we do async operations, but here it's sync usually.
        // However, handleCellClick also modifies grid/resources below.
        
        if (gamePhase === GamePhase.SPAWN_SELECTION) {
             handleSpawnSelect(x, y);
             // Also update selection visual
             setState(prev => ({ ...prev, selectedCells: newSelection }));
             return;
        }

        const cell = grid[y][x];

        // Ownership Check for Tool usage
        if (cell.ownerId !== playerId && selectedTool !== ToolType.CURSOR) {
            addLog("你没有该地块的访问权限，无法操作。", 'system');
            // Still update selection
            setState(prev => ({ ...prev, selectedCells: newSelection }));
            return;
        }

        if (cell.visibility === VisibilityState.VISIBLE && selectedTool !== ToolType.CURSOR) {
            // Special handling for BUILD tool on construction sites handled in farmingSystem, 
            // but we need to ensure the click happens.
            const result = FarmingSystem.handleToolAction(cell, selectedTool, selectedSeed, resources);
            if (result.success) {
                setState(prev => {
                    const newGrid = [...prev.grid];
                    newGrid[y][x] = result.newCell;
                    
                    // If manually completed, update worker state locally in case one was assigned
                    let newWorkers = [...prev.workers];
                    if (cell.workerId && result.newCell.type !== CellType.CONSTRUCTION) {
                        const wIndex = newWorkers.findIndex(w => w.id === cell.workerId);
                        if (wIndex !== -1) {
                            newWorkers[wIndex] = { ...newWorkers[wIndex], assignedCellId: null };
                        }
                    }

                    return { 
                        ...prev, 
                        grid: newGrid, 
                        resources: result.newResources, 
                        workers: newWorkers,
                        selectedCells: newSelection 
                    };
                });
                if (result.actionLog) addLog(result.actionLog, 'system');
            } else {
                if (result.actionLog) addLog(result.actionLog, 'system');
                setState(prev => ({ ...prev, selectedCells: newSelection }));
            }
        } else {
            // Just selection update if no tool used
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
            
            // Async lore generation inside the setState callback is tricky for logs, 
            // but we can trigger the async part after state update or separate it.
            // Here we do the state update first.
            
            // To handle async AI log, we define it outside or use a promise chain that calls addLog later.
            // But we need to update state inside the promise for the reward.
            
            // Let's keep it simple: Update grid first, then AI.
            newGrid[y][x] = cell;

            return {
                ...prev,
                grid: newGrid,
                resources: { ...prev.resources, stamina: prev.resources.stamina - EXPLORE_COST }
            };
        });

        // Post-state update logic for AI
        const cell = grid[y][x]; // Use original cell data for biome info
        if (cell.discoveryType !== DiscoveryType.NONE && !cell.isDiscoveryRevealed) {
             // We need to mark it revealed in a second pass or handle it in the first pass above.
             // Let's do a second pass to update 'isDiscoveryRevealed' and add rewards.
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
