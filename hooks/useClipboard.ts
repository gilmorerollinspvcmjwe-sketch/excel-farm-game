
import React, { useEffect } from 'react';
import { GameState, GamePhase, CellType, SoilState, LogEntry } from '../types';
import * as BuildingSystem from '../systems/buildingSystem';

export function useClipboard(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, type?: LogEntry['type']) => void
) {
    // --- Key Listeners (Ctrl+C/V) ---
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (state.gamePhase !== GamePhase.PLAYING) return;
            
            // Ctrl + C (Copy)
            if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
                e.preventDefault();
                handleCopy();
            }

            // Ctrl + V (Paste)
            if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
                e.preventDefault();
                handlePaste();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [state.selectedCells, state.grid, state.gamePhase, state.clipboard, state.resources]);

    const handleCopy = () => {
        if (state.selectedCells.length === 0) return;
        
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        state.selectedCells.forEach(c => {
            if (c.x < minX) minX = c.x;
            if (c.y < minY) minY = c.y;
            if (c.x > maxX) maxX = c.x;
            if (c.y > maxY) maxY = c.y;
        });

        const cellsToCopy = state.selectedCells.map(c => {
            const cell = state.grid[c.y][c.x];
            return {
                dx: c.x - minX,
                dy: c.y - minY,
                type: cell.type
            };
        }).filter(c => c.type !== CellType.EMPTY); 

        if (cellsToCopy.length === 0) {
            addLog("未选中任何可复制的建筑。", 'system');
            return;
        }

        setState(prev => ({
            ...prev,
            clipboard: {
                width: maxX - minX + 1,
                height: maxY - minY + 1,
                cells: cellsToCopy
            }
        }));
        addLog(`已复制 ${cellsToCopy.length} 个建筑。`, 'system');
    };

    const handlePaste = () => {
        if (!state.clipboard) return;
        const anchor = state.selectedCells[state.selectedCells.length - 1];
        if (!anchor) return;

        let totalCostGold = 0;
        let totalCostWood = 0;
        const pasteOps: {x: number, y: number, type: CellType}[] = [];

        for (const clipCell of state.clipboard.cells) {
            const targetX = anchor.x + clipCell.dx;
            const targetY = anchor.y + clipCell.dy;
            
            if (targetY >= state.grid.length || targetX >= state.grid[0].length) continue;
            const targetCell = state.grid[targetY][targetX];
            
            // Ownership check
            if (targetCell.ownerId !== state.playerId) continue;

            if (targetCell.type !== CellType.EMPTY) continue;
            
            const def = BuildingSystem.BUILDING_REGISTRY[clipCell.type];
            if (!def) continue;

            const buildCheck = BuildingSystem.canBuildOnCell(clipCell.type, targetCell.terrain, state.unlockedTechs);
            if (!buildCheck.allowed) continue;

            totalCostGold += def.cost.gold;
            totalCostWood += def.cost.wood;
            pasteOps.push({ x: targetX, y: targetY, type: clipCell.type });
        }

        if (pasteOps.length === 0) {
            addLog("没有有效的粘贴位置 (需拥有土地且为空地)。", 'system');
            return;
        }

        if (state.resources.gold < totalCostGold || state.resources.wood < totalCostWood) {
            addLog(`粘贴失败：资源不足。需要 $${totalCostGold}, 🪵${totalCostWood}`, 'system');
            return;
        }

        setState(prev => {
            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            let newRes = { 
                ...prev.resources, 
                gold: prev.resources.gold - totalCostGold, 
                wood: prev.resources.wood - totalCostWood 
            };

            pasteOps.forEach(op => {
                const def = BuildingSystem.BUILDING_REGISTRY[op.type];
                newGrid[op.y][op.x] = {
                    ...newGrid[op.y][op.x],
                    type: op.type,
                    soilState: SoilState.UNTILLED,
                    ownerId: prev.playerId
                };
                
                if (def.storageBonus) newRes.storageCapacity += def.storageBonus;
                if (def.type === CellType.HOUSE) newRes.maxPopulation += 2;
                if (def.type === CellType.CAMP) newRes.maxPopulation += 1;
            });

            return { ...prev, grid: newGrid, resources: newRes };
        });
        addLog(`粘贴了 ${pasteOps.length} 个建筑。`, 'system');
    };

    return { handleCopy, handlePaste };
}
