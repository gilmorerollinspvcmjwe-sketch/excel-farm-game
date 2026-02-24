
import React, { useCallback } from 'react';
import { GameState, ZonePolicy, ToolType, LogEntry, CellData, CellType } from '../types';
import * as QuestSystem from '../systems/questSystem';

export function useZoneManager(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: Partial<LogEntry>) => void,
    syncNetworkCell: (cell: CellData) => void
) {
    const handleCreateZone = useCallback((name: string, color: string, zoneType: ZonePolicy = ZonePolicy.NONE) => {
        setState(prev => {
            const selected = prev.selectedCells;
            if (selected.length === 0) return prev;

            const newZone = {
                id: `zone-${Date.now()}`,
                name: name || "新建区域",
                color: color || "#217346",
                zoneType: zoneType,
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

    const handleUpdateZonePolicy = useCallback((zoneId: string, zoneType: ZonePolicy) => {
        setState(prev => ({
            ...prev,
            zones: prev.zones.map(z => z.id === zoneId ? { ...z, zoneType } : z)
        }));
        addLog("已更新区域类型。", { type: 'system' });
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
            // Resolve actual target type. If first cell is member of merge, get type from master (though usually type is consistent)
            const targetType = firstCell.type;
            
            if (targetType === CellType.EMPTY || targetType === CellType.CAMP) {
                addLog("无法合并空地或主基地。", { severity: 'warning' });
                return prev;
            }

            // VALIDATION: Check integrity of existing merges
            for (const c of cells) {
                const cell = prev.grid[c.y][c.x];
                // Basic checks
                if (cell.type !== targetType || cell.ownerId !== prev.playerId) {
                     addLog("合并条件不满足(类型不同/非本人)。", { severity: 'warning' });
                     return prev;
                }
                
                // Integrity Check
                if (cell.mergeData) {
                    // Find master
                    let masterCell = cell;
                    if (!cell.mergeData.isMaster && cell.mergeData.masterId) {
                         const flat = prev.grid.flat();
                         masterCell = flat.find(m => m.id === cell.mergeData!.masterId)!;
                    }
                    
                    if (masterCell && masterCell.mergeData) {
                        const members = masterCell.mergeData.memberCells || [];
                        // Check if ALL members are in `cells` (the selection)
                        const allInSelection = members.every(mid => cells.some(sel => prev.grid[sel.y][sel.x].id === mid));
                        const masterInSelection = cells.some(sel => prev.grid[sel.y][sel.x].id === masterCell.id);
                        
                        if (!allInSelection || !masterInSelection) {
                            addLog("无法合并：选区必须包含完整的已有建筑。", { severity: 'warning' });
                            return prev;
                        }
                    }
                }
            }

            // AGGREGATION
            let aggregatedWorkers: string[] = [];
            
            // Determine state source (New Master)
            // Default to top-left cell of new selection
            let stateSourceCell = prev.grid[minY][minX]; 
            
            // If top-left is a "member" (empty) or just empty, find a better source (an existing Master in selection)
            // Ideally pick the one with an Item or highest level to preserve progress
            const candidates = cells.map(c => prev.grid[c.y][c.x]).filter(c => !c.mergeData || c.mergeData.isMaster);
            // Sort candidates by importance: Has Item > Level
            candidates.sort((a, b) => {
                const aVal = (a.item ? 10 : 0) + (a.level || 0);
                const bVal = (b.item ? 10 : 0) + (b.level || 0);
                return bVal - aVal;
            });
            
            if (candidates.length > 0) {
                stateSourceCell = candidates[0];
            }

            // Collect workers from ALL cells involved
            cells.forEach(c => {
                const cell = prev.grid[c.y][c.x];
                if (cell.workerIds) aggregatedWorkers.push(...cell.workerIds);
                else if (cell.workerId) aggregatedWorkers.push(cell.workerId);
            });
            aggregatedWorkers = [...new Set(aggregatedWorkers)]; // Dedupe

            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            const masterCellId = newGrid[minY][minX].id;
            const memberIds = cells.map(c => newGrid[c.y][c.x].id);

            // Construct new Master Data
            const baseMasterData = {
                // Inherit from source
                level: stateSourceCell.level,
                item: stateSourceCell.item,
                growth: stateSourceCell.growth,
                currentStage: stateSourceCell.currentStage,
                soilState: stateSourceCell.soilState,
                isWatered: stateSourceCell.isWatered,
                fertilizerTurns: stateSourceCell.fertilizerTurns,
                readyToHarvest: stateSourceCell.readyToHarvest,
                productReady: stateSourceCell.productReady,
                productCount: stateSourceCell.productCount,
                troughAmount: stateSourceCell.troughAmount,
                manureCount: stateSourceCell.manureCount,
                animalState: stateSourceCell.animalState,
                fishingData: stateSourceCell.fishingData,
                processingData: stateSourceCell.processingData,
                preferredSeed: stateSourceCell.preferredSeed,
                
                // Inherit Workers
                workerId: aggregatedWorkers.length > 0 ? aggregatedWorkers[0] : null,
                workerIds: aggregatedWorkers,
                
                // Merge Struct
                mergeData: {
                    isMaster: true,
                    masterId: null,
                    width,
                    height,
                    memberCells: memberIds
                }
            };

            // FIX: Update Workers' Assigned ID to point to the new Master Cell
            // This prevents workers from getting stuck on "Member" cells that no longer have logic
            const updatedWorkers = prev.workers.map(w => {
                if (aggregatedWorkers.includes(w.id)) {
                    return { ...w, assignedCellId: masterCellId };
                }
                return w;
            });

            // Apply to Grid
            cells.forEach(c => {
                const isMaster = c.x === minX && c.y === minY;
                const cell = newGrid[c.y][c.x];

                if (isMaster) {
                    newGrid[c.y][c.x] = {
                        ...cell,
                        ...baseMasterData,
                        type: targetType // Ensure type is consistent
                    };
                } else {
                    // Member cells are cleared of logic but keep type
                    newGrid[c.y][c.x] = {
                        ...cell,
                        type: targetType,
                        mergeData: {
                            isMaster: false,
                            masterId: masterCellId,
                            width: 0,
                            height: 0,
                            memberCells: []
                        },
                        // Reset dynamic props
                        item: undefined,
                        workerId: null,
                        workerIds: [],
                        residentIds: [],
                        level: 1, // Visual only
                        growth: 0,
                        fishingData: undefined,
                        processingData: undefined,
                        animalState: undefined
                    };
                }
            });

            if (prev.network.isConnected) {
                cells.forEach(c => syncNetworkCell(newGrid[c.y][c.x]));
            }

            addLog(`成功合并了 ${width}x${height} 的建筑群！效率提升。`, { severity: 'success' });
            
            // QUEST TRIGGER
            const next = QuestSystem.checkQuestProgress({ 
                ...prev, 
                grid: newGrid,
                workers: updatedWorkers // Include updated workers
            }, { type: 'ACTION', targetId: 'MERGE', amount: 1 });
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

            // Preserve master state to distribute? 
            // For split, we usually reset everything to avoid duplication exploits or complexity.
            // But we should keep the master cell alive as a single building.
            // Workers: Keep on master? Or scatter? Let's keep on master (now single).
            
            // Propagate split to all members
            for (let dy = 0; dy < height; dy++) {
                for (let dx = 0; dx < width; dx++) {
                    const cell = newGrid[startY + dy][startX + dx];
                    
                    if (dx === 0 && dy === 0) {
                        // Master becomes Single
                        newGrid[startY + dy][startX + dx] = {
                            ...cell,
                            mergeData: undefined,
                            // Keep stats
                        };
                    } else {
                        // Members become empty single buildings
                        newGrid[startY + dy][startX + dx] = {
                            ...cell,
                            mergeData: undefined,
                            item: undefined,
                            workerId: null,
                            workerIds: [],
                            fishingData: undefined,
                            processingData: undefined,
                            animalState: undefined,
                            level: 1
                        };
                    }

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
