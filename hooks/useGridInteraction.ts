
import React from 'react';
import { GameState, GamePhase, ToolType, VisibilityState, CellType, DiscoveryType, LogEntry, CellData, ResourceState } from '../types';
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
        const { grid, selectedTool, selectedSeed, selectedBuilding, resources, gamePhase, playerId, selectedCells, unlockedTechs } = state;
        
        const isActionTool = selectedTool !== ToolType.CURSOR;
        const clickedInSelection = selectedCells.some(c => c.x === x && c.y === y);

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

        const cell = grid[y][x];
        const isOwner = cell.ownerId === playerId;
        const isCollaborator = cell.collaborators?.includes(playerId);
        
        if (!isOwner && !isCollaborator) {
            addLog("权限拒绝：你不是该单元格的所有者或协作者。", 'system');
            return;
        }

        const isCoreAction = selectedTool === ToolType.DESTROY || selectedTool === ToolType.BUILD;
        if (isCollaborator && !isOwner && isCoreAction) {
            addLog("协作限制：协作者只能进行生产操作，无法改建。", 'system');
            return;
        }

        if (cell.visibility === VisibilityState.VISIBLE) {
            const targetCells = (clickedInSelection && selectedCells.length > 1) ? selectedCells : [{ x, y }];
            targetCells.sort((a, b) => (a.y - b.y) || (a.x - b.x));

            let currentGrid = [...grid]; 
            let currentRes = { ...resources };
            let accumulatedEffects = [...state.activeEffects];
            let successCount = 0;
            let lastLog = "";

            for (const pos of targetCells) {
                const targetCell = currentGrid[pos.y][pos.x];
                const canAct = targetCell.ownerId === playerId || targetCell.collaborators?.includes(playerId);
                if (!canAct) continue;

                // Determine target ID based on tool
                let targetId: string | null = null;
                if (selectedTool === ToolType.SEED) targetId = selectedSeed;
                if (selectedTool === ToolType.BUILD) targetId = selectedBuilding;

                const result = FarmingSystem.handleToolAction(targetCell, selectedTool, targetId, currentRes, { unlockedTechs });
                if (result.success) {
                    if (currentGrid[pos.y] === grid[pos.y]) currentGrid[pos.y] = [...grid[pos.y]];
                    currentGrid[pos.y][pos.x] = result.newCell;
                    if (onSyncCell) onSyncCell(result.newCell);
                    currentRes = result.newResources;
                    if (result.effects) accumulatedEffects.push(...result.effects);
                    lastLog = result.actionLog || "";
                    successCount++;
                    
                    // If building started, don't continue batch to avoid over-spending
                    if (selectedTool === ToolType.BUILD && targetCell.type === CellType.EMPTY) break;
                }
            }

            if (successCount > 0) {
                setState((prev: GameState) => ({ 
                    ...prev, 
                    grid: currentGrid, 
                    resources: currentRes, 
                    activeEffects: accumulatedEffects
                }));
                if (successCount > 1) addLog(`批量操作完成：处理了 ${successCount} 个单元格。`, 'system');
                else if (lastLog) addLog(lastLog, 'system');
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
