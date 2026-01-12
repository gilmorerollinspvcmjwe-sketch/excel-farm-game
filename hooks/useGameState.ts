
import { useCallback, useEffect } from 'react';
import { 
    CellType, 
    ItemType,
    LogEntry,
    ToolType,
    SoilState,
    EffectEvent,
    ZonePolicy,
    VisibilityState
} from '../types';
import * as BuildingSystem from '../systems/buildingSystem';
import * as FarmingSystem from '../systems/farmingSystem';
import * as WorkerSystem from '../systems/workerSystem';
import * as EnvironmentSystem from '../systems/environmentSystem';
import * as GeminiService from '../services/geminiService';
import { TECHS } from '../data/gameData';
import { useGameInit } from './useGameInit';
import { useClipboard } from './useClipboard';
import { useGridInteraction } from './useGridInteraction';
import { useEconomy } from './useEconomy';

export function useGameState() {
    const { state, setState, initializeGame, setGamePhase, setAIProvider } = useGameInit();

    // 通用手动日志添加
    const addLog = useCallback((message: string, options: Partial<LogEntry> = {}) => {
        const type = options.type || 'system';
        setState(prev => {
            const newLog: LogEntry = {
                id: Date.now().toString() + Math.random().toString().slice(2, 6),
                timestamp: `Day ${prev.day}`,
                message,
                type,
                severity: options.severity || 'normal',
                cellId: options.cellId,
                workerId: options.workerId,
                isSticky: options.isSticky
            };
            return {
                ...prev,
                logs: [newLog, ...prev.logs].slice(0, 100)
            };
        });
    }, [setState]);

    const handleJumpToCell = useCallback((cellId: string) => {
        setState(prev => {
            const grid = prev.grid;
            for(let r=0; r<grid.length; r++){
                for(let c=0; c<grid[0].length; c++){
                    if(grid[r][c].id === cellId){
                        return { ...prev, selectedCells: [{x: c, y: r}] };
                    }
                }
            }
            return prev;
        });
        // Allow a render frame for selection update, then scroll
        setTimeout(() => {
            const el = document.getElementById(`cell-${cellId}`);
            if(el) el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        }, 50);
    }, [setState]);

    const handleJumpToCamp = useCallback(() => {
        const grid = state.grid;
        let targetCell = null;
        for(let r=0; r<grid.length; r++){
            for(let c=0; c<grid[0].length; c++){
                if(grid[r][c].type === CellType.CAMP && grid[r][c].ownerId === state.playerId){
                    targetCell = grid[r][c];
                    break;
                }
            }
            if (targetCell) break;
        }

        if (targetCell) {
            const cellId = targetCell.id;
            setState(prev => ({ ...prev, selectedCells: [{x: targetCell.x, y: targetCell.y}] }));
            setTimeout(() => {
                const el = document.getElementById(`cell-${cellId}`);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
                }
            }, 50);
        } else {
            addLog("未找到主基地。", {severity: 'warning'});
        }
    }, [state.grid, state.playerId, setState, addLog]);

    // 自动为员工分配头像索引
    useEffect(() => {
        setState(prev => {
            let changed = false;
            const newWorkers = prev.workers.map(w => {
                if (!w.avatarRef) {
                    changed = true;
                    return { ...w, avatarRef: Math.floor(Math.random() * 39) + 1 };
                }
                return w;
            });
            return changed ? { ...prev, workers: newWorkers } : prev;
        });
    }, [state.workers.length]); 

    // 清理过期动效
    useEffect(() => {
        const interval = setInterval(() => {
            setState(prev => {
                if (prev.activeEffects.length === 0) return prev;
                const now = Date.now();
                const filtered = prev.activeEffects.filter(e => now - e.createdAt < 5000);
                return filtered.length === prev.activeEffects.length ? prev : { ...prev, activeEffects: filtered };
            });
        }, 500);
        return () => clearInterval(interval);
    }, [setState]);

    const { handleCopy, handlePaste } = useClipboard(state, setState, (msg) => addLog(msg));
    const { handleCellClick, handleSpawnSelect, handleExplore, handleBoxSelect } = useGridInteraction(state, setState, (msg, type) => addLog(msg, {type: type as any}));
    const { handleBuyItem, handleSellItem, handleBuyLand, handleBatchBuyLand, handleUnlockTech, handleToggleFoodPolicy } = useEconomy(state, setState, (msg) => addLog(msg));

    // 核心修复：单次状态更新处理所有逻辑，防止日志因 React 调度冲突而丢失
    const handleNextDay = () => {
        setState(prev => {
            const currentDay = prev.day;
            const timestamp = `Day ${currentDay + 1}`;
            
            // 1. 环境系统更新
            const { newState: newEnvState, logs: envLogs } = EnvironmentSystem.updateEnvironment(prev.environment);
            
            // 2. 灾害检测
            const { newGrid: gridWithDisasters, logs: disasterLogs } = EnvironmentSystem.checkDisasters(prev.grid, newEnvState.currentWeather);

            // 3. 生产循环
            const { newGrid, newResources, structuredLogs, updatedWorkers, effects } = FarmingSystem.processDayCycle(
                gridWithDisasters, 
                prev.resources, 
                newEnvState,
                prev.zones, 
                prev.workers 
            );

            // 4. 汇总当天的所有日志消息
            const newDayLogs: LogEntry[] = [];

            // 头部日志
            newDayLogs.push({
                id: `header-${currentDay}-${Date.now()}`,
                timestamp,
                message: `=== 第 ${currentDay + 1} 天 (${EnvironmentSystem.getWeatherName(newEnvState.currentWeather)}) ===`,
                type: 'system',
                severity: 'normal',
                isSticky: false
            });

            // 灾害日志
            disasterLogs.forEach((msg, i) => newDayLogs.push({
                id: `dis-${currentDay}-${i}`,
                timestamp,
                message: msg,
                type: 'system',
                severity: 'critical'
            }));

            // 生产与模拟日志（结构化数据）
            if (structuredLogs) {
                structuredLogs.forEach((log, i) => newDayLogs.push({
                    id: `struct-${currentDay}-${i}`,
                    timestamp,
                    message: log.message,
                    type: 'system',
                    severity: log.severity,
                    workerId: log.workerId,
                    cellId: log.cellId
                }));
            }

            // 环境描述日志
            envLogs.forEach((msg, i) => newDayLogs.push({
                id: `env-${currentDay}-${i}`,
                timestamp,
                message: msg,
                type: 'system',
                severity: 'normal'
            }));

            // 5. 返回合并后的新状态
            return {
                ...prev,
                grid: newGrid,
                resources: {
                    ...newResources,
                    stamina: newResources.maxStamina 
                },
                workers: updatedWorkers,
                day: currentDay + 1,
                environment: newEnvState,
                // 将新日志插入列表最前端，并保持总长度限制
                logs: [...newDayLogs, ...prev.logs].slice(0, 100),
                resourceHistory: [...prev.resourceHistory, { 
                    tick: currentDay, 
                    gold: newResources.gold, 
                    wood: newResources.wood, 
                    pop: updatedWorkers.length 
                }].slice(-50),
                activeEffects: [...prev.activeEffects, ...effects] 
            };
        });
    };

    const handleRenameWorker = (workerId: string, newName: string) => {
        const res = WorkerSystem.renameWorker(state, workerId, newName);
        if (res.success) setState(res.newState);
    };
    const handleFireWorker = (workerId: string) => {
        const res = WorkerSystem.dismissWorker(state, workerId);
        if (res.success) { setState(res.newState); addLog(res.message, {severity: 'warning'}); } else { addLog(res.message); }
    };
    const handleManualFeed = (workerId: string, foodType: ItemType) => {
        const res = WorkerSystem.manualFeedWorker(state, workerId, foodType);
        if (res.success) { setState(res.newState); addLog(res.message, {severity: 'success', workerId}); } else { addLog(res.message); }
    };
    const handlePraiseWorker = (workerId: string) => {
        const res = WorkerSystem.praiseWorker(state, workerId);
        if (res.success) { setState(res.newState); addLog(res.message, {workerId}); } else { addLog(res.message); }
    };
    const handleHireWorker = (candidateId: string) => {
        const res = WorkerSystem.hireWorker(state, candidateId);
        if (res.success) { setState(res.newState); addLog(res.message, {type: 'event', severity: 'success'}); } else { addLog(res.message); }
    };
    const handleAssignWorker = (cellId: string) => {
        const res = WorkerSystem.toggleWorkerAssignment(state, cellId);
        if (res.success) { setState(res.newState); addLog(res.message, {cellId}); } else { addLog(res.message); }
    };
    const handleRecruitWorker = () => {
        const res = WorkerSystem.recruitWorker(state);
        if (res.success) { setState(res.newState); addLog(res.message); } else { addLog(res.message); }
    };

    const handleSetHotbarSlot = (index: number, itemId: string | null) => {
        setState(prev => {
            const newHotbar = [...prev.hotbar];
            newHotbar[index] = itemId;
            return { ...prev, hotbar: newHotbar };
        });
    };

    const handleSetPreferredSeed = (cellId: string, seed: ItemType | undefined) => {
        setState(prev => {
            const newGrid = prev.grid.map(row => row.map(cell => {
                if (cell.id === cellId) return { ...cell, preferredSeed: seed };
                return cell;
            }));
            return { ...prev, grid: newGrid };
        });
    };

    const handleMergeBuildings = () => {
        addLog("正在分析地块协同潜力：联合经营计划审批中...", { severity: 'warning' });
    };

    const handleBuild = async (type: CellType) => {
        const { selectedCells, resources, grid, unlockedTechs, hasBase, playerId, workers } = state;
        if (selectedCells.length === 0) return;
        
        // 1. Camp Constraints
        if (type === CellType.CAMP) {
            if (hasBase) {
                addLog("你已经拥有了农场主小屋（基地），不可重复建造。", {severity: 'warning'});
                return;
            }
            if (selectedCells.length > 1) {
                addLog("农场主小屋（基地）只能建造一个，不能批量建造。", {severity: 'warning'});
                return;
            }
        }

        let currentRes = { ...resources };
        let builtCount = 0;
        let failReason = "";
        const newGrid = grid.map(row => row.map(c => ({...c})));
        const newWorkers = [...workers];
        let newHasBase = hasBase;

        for (const cellPos of selectedCells) {
            const currentCell = newGrid[cellPos.y][cellPos.x];
            
            // Ownership & Empty check
            if (currentCell.ownerId !== playerId) continue;
            
            // Prevent overwriting existing buildings
            if (currentCell.type !== CellType.EMPTY && currentCell.type !== CellType.CONSTRUCTION) {
                // If it's single selection, show specific error
                if (selectedCells.length === 1) failReason = "该地块已有建筑，请先拆除。";
                continue; 
            }

            const buildCheck = BuildingSystem.canBuildOnCell(type, currentCell, unlockedTechs);
            if (!buildCheck.allowed) {
                if (selectedCells.length === 1) failReason = buildCheck.reason || "条件不满足";
                continue;
            }
            
            if (!BuildingSystem.canAffordBuilding(type, currentRes)) { 
                failReason = "资源不足"; 
                break; 
            }

            const idleWorkerIndex = newWorkers.findIndex(w => w.assignedCellId === null);
            const def = BuildingSystem.BUILDING_REGISTRY[type];
            currentRes = BuildingSystem.deductResourcesForBuilding(type, currentRes);
            
            let workerId = null;
            if (type !== CellType.CAMP && idleWorkerIndex !== -1) {
                const assignedWorker = newWorkers[idleWorkerIndex];
                newWorkers[idleWorkerIndex] = { ...assignedWorker, assignedCellId: currentCell.id };
                workerId = assignedWorker.id;
            } else { 
                if (type === CellType.CAMP) newHasBase = true; 
            }

            newGrid[cellPos.y][cellPos.x] = {
                ...currentCell,
                type: CellType.CONSTRUCTION,
                workerId: workerId,
                constructionData: { targetBuildingType: type, currentProgress: 0, totalDuration: def.buildTime || 1 }
            };
            builtCount++;
        }

        if (builtCount > 0) {
            setState(prev => ({ ...prev, resources: currentRes, grid: newGrid, hasBase: newHasBase, workers: newWorkers }));
            addLog(`开始建造 ${builtCount} 个项目。`, {severity: 'success'});
        } else {
            addLog(failReason || "建造失败：无有效空地或条件不满足。", {severity: 'warning'});
        }
    };

    const handleDemolish = () => {
        const { selectedCells, grid, workers } = state;
        if (selectedCells.length === 0) return;
        const newGrid = grid.map(row => row.map(c => ({...c})));
        let newWorkers = [...workers];
        let failCount = 0;

        selectedCells.forEach(c => {
            const cell = newGrid[c.y][c.x];
            if (cell.ownerId !== state.playerId) return;
            
            // Prevent demolishing Camp
            if (cell.type === CellType.CAMP) {
                failCount++;
                return;
            }

            if (cell.workerId) {
                const wIndex = newWorkers.findIndex(w => w.id === cell.workerId);
                if (wIndex !== -1) newWorkers[wIndex] = { ...newWorkers[wIndex], assignedCellId: null };
            }
            newGrid[c.y][c.x] = { ...cell, type: CellType.EMPTY, workerId: null, constructionData: undefined };
        });

        if (failCount > 0) {
            addLog("农场主小屋不可拆除！", {severity: 'warning'});
        }

        setState(prev => ({ ...prev, grid: newGrid, workers: newWorkers }));
    };
    
    const selectTool = (tool: ToolType) => setState(prev => ({ ...prev, selectedTool: tool }));
    const selectSeed = (item: ItemType) => setState(prev => ({ ...prev, selectedSeed: item }));

    const handleCreateZone = (name: string, color: string) => {
        setState(prev => {
            const newZone = {
                id: `zone-${Date.now()}`,
                name, color,
                policy: ZonePolicy.NONE,
                cells: prev.selectedCells.map(c => prev.grid[c.y][c.x].id)
            };
            const newGrid = prev.grid.map(row => row.map(cell => {
                if (prev.selectedCells.some(sc => sc.x === cell.x && sc.y === cell.y)) return { ...cell, zoneId: newZone.id };
                return cell;
            }));
            return { ...prev, grid: newGrid, zones: [...prev.zones, newZone] };
        });
    };

    const handleUpdateZonePolicy = (zoneId: string, policy: any) => {
        setState(prev => ({ ...prev, zones: prev.zones.map(z => z.id === zoneId ? { ...z, policy } : z) }));
    };

    const handleDevCheat = useCallback(() => {
        setState(prev => {
            const newGrid = prev.grid.map(row => row.map(cell => ({ ...cell, visibility: VisibilityState.VISIBLE })));
            const cheatInventory = { ...prev.resources.inventory };
            [ItemType.WHEAT_SEED, ItemType.FERTILIZER, ItemType.WOOD, ItemType.FEED].forEach(i => cheatInventory[i] = (cheatInventory[i] || 0) + 99);
            return {
                ...prev,
                grid: newGrid,
                resources: { 
                    ...prev.resources, 
                    gold: prev.resources.gold + 10000, 
                    wood: prev.resources.wood + 5000, 
                    inventory: cheatInventory, 
                    storageUsed: Object.values(cheatInventory).reduce((a,b)=> (a||0)+(b||0), 0) as number,
                    storageCapacity: Math.max(prev.resources.storageCapacity, 5000)
                },
                unlockedTechs: Object.keys(TECHS)
            };
        });
        addLog("开发者作弊已激活：视野全开，资源补给。日志系统已重启。", { severity: 'success', isSticky: true });
    }, [setState, addLog]);

    return {
        state, initializeGame, setGamePhase, handleCellClick, handleBuild,
        handlePlant: () => selectTool(ToolType.SEED),
        handleHarvest: () => selectTool(ToolType.HARVEST),
        handleUnlockTech, handleAssignWorker, handleRecruitWorker, handleNextDay,
        handleSpawnSelect, handleBuyItem, handleSellItem, selectTool, selectSeed,
        handleDevCheat, handleExplore, handleDemolish, handleCreateZone,
        handleUpdateZonePolicy, handleBuyLand, handleToggleFoodPolicy,
        handleRenameWorker, handleFireWorker, handleManualFeed, handleHireWorker,
        handlePraiseWorker, handleJumpToCell, 
        handleMergeBuildings, handleSetPreferredSeed, handleSetHotbarSlot,
        handleBoxSelect, handleBatchBuyLand, handleJumpToCamp, 
        setAIProvider // Exported
    };
}
