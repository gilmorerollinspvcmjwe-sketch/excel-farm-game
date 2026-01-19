
import React, { useCallback } from 'react';
import { GameState, ZonePolicy, ToolType, LogEntry, CellData, CellType } from '../types';
import * as QuestSystem from '../systems/questSystem';

export function useZoneManager(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: Partial<LogEntry>) => void,
    syncNetworkCell: (cell: CellData) => void
) {
    const handleCreateZone = useCallback((name: string, color: string) => {
        setState(prev => {
            const selected = prev.selectedCells;
            if (selected.length === 0) return prev;

            const newZone = {
                id: `zone-${Date.now()}`,
                name: name || "新建区域",
                color: color || "#217346",
                policy: ZonePolicy.NONE,
                cells: selected.map(pos => prev.grid[pos.y][pos.x].id)
            };

            const newGrid = prev.grid.map(row => row.map(c => {
                if (selected.some(pos => pos.x === c.x && pos.y === c.y)) {
                    const updatedCell = { ...c, zoneId: newZone.id };
                    syncNetworkCell(updatedCell); 
                    return updatedCell;
                }
                return c;
            }));

            addLog(`创建了区域: ${newZone.name} (包含 ${selected.length} 个地块)`, { severity: 'success' });

            // QUEST TRIGGER
            const next = QuestSystem.checkQuestProgress({
                ...prev,
                zones: [...prev.zones, newZone],
                grid: newGrid,
                selectedTool: ToolType.CURSOR 
            }, { type: 'ACTION', targetId: 'ZONE', amount: 1 });

            return next;
        });
    }, [setState, addLog, syncNetworkCell]);

    const handleUpdateZonePolicy = useCallback((zoneId: string, policy: ZonePolicy) => {
        setState(prev => ({
            ...prev,
            zones: prev.zones.map(z => z.id === zoneId ? { ...z, policy } : z)
        }));
        addLog("已更新区域政策。", { type: 'system' });
    }, [setState, addLog]);

    const handleMergeBuildings = useCallback(() => {
        setState(prev => {
            const cells = prev.selectedCells;
            if (cells.length < 2) return prev;

            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            cells.forEach(c => {
                if (c.x < minX) minX = c.x;
                if (c.x > maxX) maxX = c.x;
                if (c.y < minY) minY = c.y;
                if (c.y > maxY) maxY = c.y;
            });

            const width = maxX - minX + 1;
            const height = maxY - minY + 1;

            if (cells.length !== width * height) {
                addLog("选区必须是完整的矩形。", { severity: 'warning' });
                return prev;
            }

            const firstCell = prev.grid[cells[0].y][cells[0].x];
            const targetType = firstCell.type;
            
            if (targetType === CellType.EMPTY || targetType === CellType.CAMP) {
                addLog("无法合并空地或主基地。", { severity: 'warning' });
                return prev;
            }

            for (const c of cells) {
                const cell = prev.grid[c.y][c.x];
                if (cell.type !== targetType || cell.ownerId !== prev.playerId || cell.mergeData) {
                    addLog("合并条件不满足(类型不同/非本人/已合并)。", { severity: 'warning' });
                    return prev;
                }
            }

            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            const masterCellId = newGrid[minY][minX].id;
            const memberIds = cells.map(c => newGrid[c.y][c.x].id);

            newGrid[minY][minX].mergeData = {
                isMaster: true,
                masterId: null,
                width,
                height,
                memberCells: memberIds
            };

            cells.forEach(c => {
                if (c.x === minX && c.y === minY) return; 
                newGrid[c.y][c.x].mergeData = {
                    isMaster: false,
                    masterId: masterCellId,
                    width: 0,
                    height: 0,
                    memberCells: []
                };
            });

            if (prev.network.isConnected) {
                cells.forEach(c => syncNetworkCell(newGrid[c.y][c.x]));
            }

            addLog(`成功合并了 ${width}x${height} 的建筑群！效率提升。`, { severity: 'success' });
            
            // QUEST TRIGGER
            const next = QuestSystem.checkQuestProgress({ ...prev, grid: newGrid }, { type: 'ACTION', targetId: 'MERGE', amount: 1 });
            return next;
        });
    }, [setState, addLog, syncNetworkCell]);

    const handleSplit = useCallback((cellId: string) => {
        setState(prev => {
            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            // Find the cell
            let targetCell = null;
            for(let r=0; r<newGrid.length; r++) {
                for(let c=0; c<newGrid[0].length; c++) {
                    if (newGrid[r][c].id === cellId) {
                        targetCell = newGrid[r][c];
                        break;
                    }
                }
            }

            if (!targetCell || !targetCell.mergeData || !targetCell.mergeData.isMaster) return prev;

            const { width, height } = targetCell.mergeData;
            const startX = targetCell.x;
            const startY = targetCell.y;

            // Propagate split to all members
            for (let dy = 0; dy < height; dy++) {
                for (let dx = 0; dx < width; dx++) {
                    const cell = newGrid[startY + dy][startX + dx];
                    newGrid[startY + dy][startX + dx] = {
                        ...cell,
                        mergeData: undefined,
                        // Retain type but reset dynamic props for fairness
                        item: undefined,
                        workerId: null
                    };
                    // Network Sync
                    if (prev.network.isConnected) {
                        syncNetworkCell(newGrid[startY + dy][startX + dx]);
                    }
                }
            }
            
            addLog("已解除建筑合并。", { severity: 'warning' });
            return { ...prev, grid: newGrid };
        });
    }, [setState, addLog, syncNetworkCell]);

    return {
        handleCreateZone,
        handleUpdateZonePolicy,
        handleMergeBuildings,
        handleSplit
    };
}
