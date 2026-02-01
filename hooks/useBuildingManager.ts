
import { useCallback } from 'react';
import { 
    GameState, 
    LogEntry, 
    CellData, 
    WorkerData, 
    CellType, 
    ToolType, 
    SeasonalStats
} from '../types';
import { BUILDINGS } from '../data/gameData';
import * as FarmingSystem from '../systems/farmingSystem';
import * as InteractionActions from '../systems/actions/interactionActions'; // Import
import * as NetworkSystem from '../systems/networkSystem';

export function useBuildingManager(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: Partial<LogEntry>) => void,
    syncNetworkCell: (cell: CellData) => void,
    syncNetworkWorker: (worker: WorkerData) => void
) {
    // --- DEMOLISH HANDLER (Time-Based) ---
    const handleDemolish = useCallback(() => {
        setState(prev => {
            const selected = prev.selectedCells;
            if (selected.length === 0) return prev;

            let currentGrid = prev.grid.map(row => row.map(c => ({...c})));
            let currentRes = { ...prev.resources };
            const extraLog: LogEntry[] = [];
            let updatedWorkers = [...prev.workers];
            let workersChanged = false;
            let successCount = 0;
            const statsUpdate: Partial<SeasonalStats> = {};

            for (const pos of selected) {
                const cell = currentGrid[pos.y][pos.x];
                
                if (cell.ownerId !== prev.playerId) {
                    extraLog.push({ id: `err-${Date.now()}`, timestamp: `第 ${prev.day} 天`, message: "无法拆除别人的建筑", type: 'system', severity: 'warning' });
                    continue;
                }

                // If already under construction/demolish, skip
                if (cell.constructionData) continue;

                // Handle Workers Unassignment
                if (cell.workerId) {
                    const wIdx = updatedWorkers.findIndex(w => w.id === cell.workerId);
                    if (wIdx !== -1) {
                        updatedWorkers[wIdx] = { ...updatedWorkers[wIdx], assignedCellId: null };
                        workersChanged = true;
                    }
                }

                const result = FarmingSystem.handleToolAction(cell, ToolType.DESTROY, null, currentRes, { 
                    unlockedTechs: prev.unlockedTechs, 
                    hasBase: prev.hasBase, 
                    playerId: prev.playerId 
                });

                if (result.success) {
                    currentGrid[pos.y][pos.x] = result.newCell;
                    currentRes = result.newResources;
                    
                    // Restore: Level Reset for Instant Destroy (Empty)
                    if (result.newCell.type === CellType.EMPTY) {
                        result.newCell.level = 1;
                    }

                    // Handle Merged Buildings Demolition (Explode into construction sites or just master update)
                    if (result.extraCells) {
                        result.extraCells.forEach(ex => {
                            if (currentGrid[ex.y] && currentGrid[ex.y][ex.x]) {
                                // Clear workers from members too
                                const memberCell = currentGrid[ex.y][ex.x];
                                if (memberCell.workerId) {
                                    const wIdx = updatedWorkers.findIndex(w => w.id === memberCell.workerId);
                                    if (wIdx !== -1) {
                                        updatedWorkers[wIdx] = { ...updatedWorkers[wIdx], assignedCellId: null };
                                        workersChanged = true;
                                    }
                                }
                                // FIX: Preserve ID when applying extraCells updates
                                const originalId = currentGrid[ex.y][ex.x].id;
                                currentGrid[ex.y][ex.x] = { ...currentGrid[ex.y][ex.x], ...ex, id: originalId };
                                if (prev.network.isConnected && prev.network.roomId) {
                                    NetworkSystem.syncCell(prev.network.roomId, currentGrid[ex.y][ex.x]);
                                }
                            }
                        });
                    }
                    
                    if (result.statsUpdate) {
                        Object.entries(result.statsUpdate).forEach(([k, v]) => {
                            // @ts-ignore
                            statsUpdate[k] = (statsUpdate[k] || 0) + v;
                        });
                    }

                    if (prev.network.isConnected && prev.network.roomId) {
                        NetworkSystem.syncCell(prev.network.roomId, currentGrid[pos.y][pos.x]);
                    }
                    successCount++;
                } else {
                    if (result.actionLog) extraLog.push({ id: `err-${Date.now()}`, timestamp: `第 ${prev.day} 天`, message: result.actionLog, type: 'system', severity: 'warning' });
                }
            }

            if (successCount === 0) return prev;

            addLog(successCount > 1 ? `开始拆除 ${successCount} 个建筑。` : (extraLog.length ? "" : "开始拆除工程..."), { severity: 'normal' });
            extraLog.forEach(l => addLog(l.message, { severity: l.severity }));

            if (workersChanged && prev.network.isConnected && prev.network.roomId) {
                updatedWorkers.forEach(w => {
                    if (prev.workers.find(pw => pw.id === w.id)?.assignedCellId !== w.assignedCellId) {
                        syncNetworkWorker(w);
                    }
                });
            }

            const newStats = { ...prev.currentSeasonStats };
            Object.entries(statsUpdate).forEach(([k, v]) => {
                // @ts-ignore
                newStats[k] = (newStats[k] || 0) + v;
            });

            return {
                ...prev,
                grid: currentGrid,
                resources: currentRes,
                workers: workersChanged ? updatedWorkers : prev.workers,
                currentSeasonStats: newStats
            };
        });
    }, [setState, addLog, syncNetworkWorker]);

    // --- RELOCATE START HANDLER ---
    const handleRelocateStart = useCallback((cellId: string) => {
        setState(prev => ({
            ...prev,
            selectedTool: ToolType.RELOCATE,
            movingSourceId: cellId,
            selectedCells: [] // Clear selection to prepare for target pick
        }));
        addLog("请点击目标空地进行搬迁 (需消耗 10 体力，并花费时间重建)。", { type: 'system', isSticky: true });
    }, [setState, addLog]);

    // --- UPGRADE HANDLER (Time-Based) ---
    const handleUpgrade = useCallback((cellId: string) => {
        setState(prev => {
            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            
            // Find Cell
            let cellX = -1, cellY = -1;
            let targetCell = null;
            for(let r=0; r<newGrid.length; r++) {
                for(let c=0; c<newGrid[0].length; c++) {
                    if (newGrid[r][c].id === cellId) {
                        targetCell = newGrid[r][c];
                        cellX = c; cellY = r;
                        break;
                    }
                }
            }

            if (!targetCell) return prev;

            const def = BUILDINGS[targetCell.type];
            if (!def) return prev;

            const currentLevel = targetCell.level || 1;
            if (currentLevel >= 3) {
                addLog("该建筑已达最高等级 (Lv.3)。", { severity: 'warning' });
                return prev;
            }

            const mergeSize = targetCell.mergeData && targetCell.mergeData.isMaster 
                ? (targetCell.mergeData.width * targetCell.mergeData.height) 
                : 1;

            // Calculate Cost
            let costGold = 0;
            let costWood = 0;

            if (def.upgradeCosts && def.upgradeCosts[currentLevel - 1]) {
                const specificCost = def.upgradeCosts[currentLevel - 1];
                costGold = specificCost.gold;
                costWood = specificCost.wood;
            } else {
                costGold = def.cost.gold * (currentLevel + 1);
                costWood = def.cost.wood * (currentLevel + 1);
            }

            // Scale cost by merge size
            costGold *= mergeSize;
            costWood *= mergeSize;

            if (prev.resources.gold < costGold || prev.resources.wood < costWood) {
                addLog(`升级失败：资源不足。需要 $${costGold}, 🪵${costWood}`, { severity: 'warning' });
                return prev;
            }

            // Apply Cost
            let newResources = {
                ...prev.resources,
                gold: prev.resources.gold - costGold,
                wood: prev.resources.wood - costWood
            };

            // Calculate Duration: 2x for Lv2, 3x for Lv3
            const durationMultiplier = currentLevel + 1;
            const upgradeTime = (def.buildTime || 1) * durationMultiplier * mergeSize;
            
            newGrid[cellY][cellX] = {
                ...targetCell,
                type: CellType.CONSTRUCTION, // Set as construction site to trigger progress logic
                constructionData: {
                    targetBuildingType: targetCell.type, // Same type
                    currentProgress: 0,
                    totalDuration: upgradeTime,
                    mode: 'UPGRADE'
                },
                isPaused: true // Pause production while upgrading
            };

            syncNetworkCell(newGrid[cellY][cellX]);

            addLog(`${def.name} 开始升级改造 (预计 ${upgradeTime} 周期)...`, { severity: 'success' });
            return { ...prev, grid: newGrid, resources: newResources };
        });
    }, [setState, addLog, syncNetworkCell]);

    // --- ASSIST HANDLER (Speed Up) ---
    const handleAssist = useCallback((cellId: string) => {
        setState(prev => {
            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            
            // Find Cell
            let cellX = -1, cellY = -1;
            let targetCell = null;
            for(let r=0; r<newGrid.length; r++) {
                for(let c=0; c<newGrid[0].length; c++) {
                    if (newGrid[r][c].id === cellId) {
                        targetCell = newGrid[r][c];
                        cellX = c; cellY = r;
                        break;
                    }
                }
            }

            if (!targetCell) return prev;

            const res = InteractionActions.handleAssist(targetCell, prev.resources);
            
            if (res.success) {
                newGrid[cellY][cellX] = res.newCell;
                syncNetworkCell(res.newCell);
                
                // If we need to broadcast effects
                let newEffects = prev.activeEffects;
                if (res.effects) {
                    newEffects = [...prev.activeEffects, ...res.effects];
                }

                addLog(res.actionLog || "加速成功。", { severity: 'success' });
                
                return {
                    ...prev,
                    grid: newGrid,
                    resources: res.newResources,
                    activeEffects: newEffects
                };
            } else {
                addLog(res.actionLog || "无法协助。", { severity: 'warning' });
                return prev;
            }
        });
    }, [setState, addLog, syncNetworkCell]);

    return {
        handleDemolish,
        handleRelocateStart,
        handleUpgrade,
        handleAssist // Exported
    };
}
