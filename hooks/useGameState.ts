
import { useCallback, useEffect, useRef } from 'react';
import { 
    CellType, 
    ItemType,
    LogEntry,
    ToolType,
    VisibilityState,
    GamePhase,
    MapConfig,
    EnvironmentState,
    TurnState,
    GameState,
    WorkerData,
    EffectEvent,
    SeasonType,
    SeasonalStats,
    MapOverlay,
    ZonePolicy,
    SoilState
} from '../types';
import * as BuildingSystem from '../systems/buildingSystem';
import * as FarmingSystem from '../systems/farmingSystem';
import * as WorkerSystem from '../systems/workerSystem';
import * as EnvironmentSystem from '../systems/environmentSystem';
import * as NetworkSystem from '../systems/networkSystem';
import * as KitchenSystem from '../systems/kitchenSystem'; 
import * as QuestSystem from '../systems/questSystem'; // Import Quest System
import * as SaveService from '../services/saveService';
import { generateWorkerDialogue } from '../services/geminiService'; 
import { TECHS } from '../data/gameData';
import { useGameInit } from './useGameInit';
import { useGridInteraction } from './useGridInteraction';
import { useEconomy } from './useEconomy';
import { useMultiplayer } from './useMultiplayer'; 

export function useGameState() {
    const { state, setState, initializeGame, hydrateGame, setGamePhase, setAIProvider } = useGameInit();
    const afkTimer = useRef<any>(null);
    const prevTurnNumberRef = useRef<number>(1);

    // Refs to break dependency cycles in useEffect
    const stateRef = useRef(state);
    const initializeGameRef = useRef(initializeGame);

    useEffect(() => { stateRef.current = state; }, [state]);
    useEffect(() => { initializeGameRef.current = initializeGame; }, [initializeGame]);

    const addLog = useCallback((message: string, options: Partial<LogEntry> = {}) => {
        const type = options.type || 'system';
        setState(prev => {
            const newLog: LogEntry = {
                id: Date.now().toString() + Math.random().toString().slice(2, 6),
                timestamp: `第 ${prev.day} 天`,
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

    // --- INTEGRATE MULTIPLAYER HOOK ---
    const { handleCreateRoom, handleJoinRoom, handleHoverCell, handleLeaveRoom, fetchRooms, publicRooms, lastSession } = useMultiplayer(
        state,
        setState,
        addLog,
        initializeGame
    );

    const syncNetworkCell = useCallback((cell: any) => {
        if (state.network.isConnected && state.network.roomId) {
            NetworkSystem.syncCell(state.network.roomId, cell);
        }
    }, [state.network.isConnected, state.network.roomId]);

    const syncNetworkWorker = useCallback((worker: WorkerData) => {
        if (state.network.isConnected && state.network.roomId) {
            NetworkSystem.syncWorker(state.network.roomId, worker, state.playerId);
        }
    }, [state.network.isConnected, state.network.roomId, state.playerId]);

    // --- AFK & EXIT PERSISTENCE ---
    useEffect(() => {
        // Disable AFK Logic for Single Player
        if (!state.network.isConnected) return;

        if (state.gamePhase !== GamePhase.PLAYING && state.gamePhase !== GamePhase.LOBBY) return;

        const resetAFK = () => {
            if (afkTimer.current) clearTimeout(afkTimer.current);
            if (state.network.isConnected && state.network.roomId) {
                NetworkSystem.updateHeartbeat(state.network.roomId);
            }
            afkTimer.current = setTimeout(() => {
                addLog("您已长时间未操作 (AFK)。", { type: 'system', severity: 'warning' });
            }, 5 * 60 * 1000); 
        };

        const handleBeforeUnload = () => {
            if (state.network.isHost && state.network.roomId) {
                NetworkSystem.uploadEnvironment(state.network.roomId, state.environment);
            }
        };

        window.addEventListener('mousemove', resetAFK);
        window.addEventListener('keydown', resetAFK);
        window.addEventListener('click', resetAFK);
        window.addEventListener('beforeunload', handleBeforeUnload);
        resetAFK(); 

        return () => {
            window.removeEventListener('mousemove', resetAFK);
            window.removeEventListener('keydown', resetAFK);
            window.removeEventListener('click', resetAFK);
            window.removeEventListener('beforeunload', handleBeforeUnload);
            if (afkTimer.current) clearTimeout(afkTimer.current);
        };
    }, [state.gamePhase, state.network.isConnected, state.network.isHost, state.environment, addLog]);

    // --- NETWORK: SYNC ---
    useEffect(() => {
        const roomId = state.network.roomId;
        const isConnected = state.network.isConnected;

        if (isConnected && roomId) {
            const fetchData = async () => {
                const workers = await NetworkSystem.fetchWorkers(roomId);
                setState(prev => ({ ...prev, workers }));

                if (stateRef.current.gamePhase === GamePhase.PLAYING) {
                    const worldCells = await NetworkSystem.fetchWorldCells(roomId);
                    if (worldCells.length > 0) {
                        setState(prev => {
                            if (!prev.grid || prev.grid.length === 0) return prev;
                            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
                            
                            worldCells.forEach(remoteCell => {
                                if (newGrid[remoteCell.y] && newGrid[remoteCell.y][remoteCell.x]) {
                                    const dynamicData = remoteCell.data || {};
                                    newGrid[remoteCell.y][remoteCell.x] = {
                                        ...newGrid[remoteCell.y][remoteCell.x],
                                        type: remoteCell.type,
                                        ownerId: remoteCell.owner_id,
                                        ...dynamicData,
                                        collaborators: dynamicData.collaborators || [],
                                        visibility: (remoteCell.type !== CellType.EMPTY || remoteCell.owner_id) ? VisibilityState.VISIBLE : newGrid[remoteCell.y][remoteCell.x].visibility
                                    };
                                }
                            });
                            return { ...prev, grid: newGrid };
                        });
                    }
                }
            };
            
            if (stateRef.current.gamePhase === GamePhase.PLAYING) {
                setTimeout(fetchData, 1000);
            } else {
                fetchData();
            }

            const onConfigUpdate = (config: MapConfig) => {
                if (stateRef.current.gamePhase === GamePhase.LOBBY && !stateRef.current.network.isHost) {
                    initializeGameRef.current(config);
                }
            };
            const onCellUpdate = (dbCell: any) => {
                setState(prev => {
                    if (!prev.grid || prev.grid.length === 0) return prev;
                    const grid = [...prev.grid];
                    if (grid[dbCell.y]) {
                        grid[dbCell.y] = [...grid[dbCell.y]];
                        const localCell = grid[dbCell.y][dbCell.x];
                        const dynamicData = dbCell.data || {};
                        grid[dbCell.y][dbCell.x] = {
                            ...localCell,
                            type: dbCell.type,
                            ownerId: dbCell.owner_id,
                            ...dynamicData,
                            collaborators: dynamicData.collaborators || [], 
                            visibility: (dbCell.type !== CellType.EMPTY || dbCell.owner_id) ? VisibilityState.VISIBLE : localCell.visibility
                        };
                        return { ...prev, grid };
                    }
                    return prev;
                });
            };
            const onWorkerUpdate = (worker: WorkerData) => {
                setState(prev => {
                    const idx = prev.workers.findIndex(w => w.id === worker.id);
                    if (idx >= 0) {
                        const newWorkers = [...prev.workers];
                        newWorkers[idx] = worker;
                        return { ...prev, workers: newWorkers };
                    }
                    return { ...prev, workers: [...prev.workers, worker] };
                });
            };
            const onWorkerDelete = (workerId: string) => {
                setState(prev => ({
                    ...prev,
                    workers: prev.workers.filter(w => w.id !== workerId)
                }));
            };
            const onTurnStateUpdate = (turnState: TurnState) => {
                setState(prev => ({ ...prev, network: { ...prev.network, turnState } }));
            };
            const onEnvironmentUpdate = (env: EnvironmentState) => {
                setState(prev => ({ ...prev, environment: env }));
            };
            const onHostUpdate = (newHostId: string) => {
                setState(prev => ({ 
                    ...prev, 
                    network: { 
                        ...prev.network, 
                        hostId: newHostId, 
                        isHost: newHostId === prev.playerId 
                    } 
                }));
                if (newHostId === stateRef.current.playerId && !stateRef.current.network.isHost) {
                    addLog("你已接管房间主机权限。", { severity: 'success' });
                }
            };

            NetworkSystem.subscribeToGame(
                roomId, 
                onConfigUpdate, 
                onCellUpdate, 
                onTurnStateUpdate,
                onEnvironmentUpdate,
                onHostUpdate,
                onWorkerUpdate,
                onWorkerDelete
            );
        }
    }, [state.network.isConnected, state.network.roomId, setState, addLog]); 

    // --- AI BUBBLE TRIGGER ---
    useEffect(() => {
        if (state.day > 1 && state.day % 8 === 0 && state.workers.length > 0) {
            const randomWorker = state.workers[Math.floor(Math.random() * state.workers.length)];
            generateWorkerDialogue(randomWorker.name, randomWorker.personality, randomWorker.assignedCellId ? "正在工作" : "休息中", state.aiProvider)
                .then(text => {
                    setState(prev => {
                        const bubbleEffect: EffectEvent = {
                            id: `chat-${Date.now()}`,
                            cellId: randomWorker.assignedCellId || 'camp',
                            type: 'CHAT',
                            content: text,
                            createdAt: Date.now()
                        };
                        const updatedWorkers = prev.workers.map(w => {
                            if (w.id === randomWorker.id) {
                                return {
                                    ...w,
                                    diaryHistory: [{ day: prev.day, content: `"${text}"` }, ...w.diaryHistory].slice(0, 10)
                                };
                            }
                            return w;
                        });
                        const newLog: LogEntry = {
                            id: `chat-log-${Date.now()}`,
                            timestamp: `第 ${prev.day} 天`,
                            message: `${randomWorker.name}: ${text}`,
                            type: 'ai',
                            workerId: randomWorker.id
                        };
                        return {
                            ...prev,
                            activeEffects: [...prev.activeEffects, bubbleEffect],
                            workers: updatedWorkers,
                            logs: [newLog, ...prev.logs].slice(0, 100)
                        };
                    });
                });
        }
    }, [state.day]);

    // --- CORE SIMULATION ---
    const runSimulation = (environmentState: EnvironmentState) => {
        setState(prev => {
            const currentDay = prev.day;
            const nextDay = currentDay + 1;
            const hasAuthority = prev.network.isConnected ? prev.network.isHost : true;
            
            const { newGrid, newResources, structuredLogs, updatedWorkers, effects, statsUpdate } = FarmingSystem.processDayCycle(
                prev.grid, prev.resources, environmentState, prev.zones, prev.workers, prev.playerId, hasAuthority 
            );

            if (prev.network.isConnected && prev.network.isHost && prev.network.roomId) {
                updatedWorkers.forEach(w => NetworkSystem.syncWorker(prev.network.roomId!, w, prev.playerId));
            }

            const newDayLogs: LogEntry[] = [{
                id: `header-${currentDay}-${Date.now()}`,
                timestamp: `第 ${nextDay} 天`,
                message: `=== 第 ${nextDay} 天 (${EnvironmentSystem.getWeatherName(environmentState.currentWeather)}) ===`,
                type: 'system'
            }];

            structuredLogs.forEach((log, i) => newDayLogs.push({
                id: `struct-${currentDay}-${i}`,
                timestamp: `第 ${nextDay} 天`,
                message: log.message,
                type: 'system',
                severity: log.severity,
                workerId: log.workerId,
                cellId: log.cellId
            }));
            
            let newCandidates = prev.candidates;
            let newLastRefreshDay = prev.lastTavernRefreshDay;
            const hasTavern = newGrid?.flat().some(c => c.type === CellType.TAVERN);

            if (hasTavern && (nextDay - newLastRefreshDay >= 7 || newLastRefreshDay === 0)) {
                newCandidates = WorkerSystem.generateCandidates(3, nextDay);
                newLastRefreshDay = nextDay;
                newDayLogs.push({
                    id: `tavern-refresh-${nextDay}`,
                    timestamp: `第 ${nextDay} 天`,
                    message: "🍻 酒馆里来了一批新的求职者，快去看看吧！",
                    type: 'system',
                    severity: 'success'
                });
            }

            const flatGrid = newGrid?.flat() || [];
            const hasBase = flatGrid.some(c => 
                (c.type === CellType.CAMP && c.ownerId === prev.playerId) ||
                (c.type === CellType.CONSTRUCTION && c.constructionData?.targetBuildingType === CellType.CAMP && c.ownerId === prev.playerId)
            );

            const isNewSeason = (nextDay - 1) % 10 === 0 && nextDay > 1;
            
            let showReport = prev.showReport;
            let seasonalStartGold = prev.seasonalStartGold;
            let reportData = prev.reportData;
            let currentStats = { ...prev.currentSeasonStats };
            let statsHistory = [...prev.statsHistory];

            if (statsUpdate) {
                Object.entries(statsUpdate).forEach(([key, val]) => {
                    if (key === 'itemProduction') {
                        const incoming = val as Record<string, number>;
                        const current = currentStats.itemProduction || {};
                        Object.entries(incoming).forEach(([itemId, count]) => {
                            current[itemId] = (current[itemId] || 0) + count;
                        });
                        currentStats.itemProduction = current;
                    } else {
                        const k = key as keyof SeasonalStats;
                        // @ts-ignore
                        currentStats[k] = (currentStats[k] || 0) + (val as number);
                    }
                });
            }

            if (isNewSeason) {
                showReport = true;
                reportData = {
                    headline: "", 
                    gossip: "",
                    luckyTip: "",
                    stats: currentStats 
                }; 
                statsHistory.push({ ...currentStats }); 
                currentStats = {
                    season: (prev.currentSeasonStats.season || 0) + 1,
                    buildingsConstructed: 0,
                    buildingsDemolished: 0,
                    landExpanded: 0,
                    workersHired: 0,
                    workersFired: 0,
                    agricultureYield: 0,
                    husbandryYield: 0,
                    fishingYield: 0,
                    miningYield: 0,
                    tier1Crops: 0,
                    tier2Crops: 0,
                    tier3Crops: 0,
                    tradeRevenue: 0,
                    tradeExpense: 0,
                    itemProduction: {}
                };
            }

            let nextState: GameState = {
                ...prev,
                grid: newGrid,
                resources: { ...newResources, stamina: newResources.maxStamina },
                workers: (prev.network.isConnected && !prev.network.isHost) ? prev.workers : updatedWorkers,
                candidates: newCandidates,
                lastTavernRefreshDay: newLastRefreshDay,
                day: nextDay,
                environment: environmentState,
                logs: [...newDayLogs, ...prev.logs].slice(0, 100),
                resourceHistory: [...prev.resourceHistory, { tick: currentDay, gold: newResources.gold, wood: newResources.wood, pop: prev.workers.length }].slice(-50),
                activeEffects: [...prev.activeEffects, ...effects],
                hasBase: hasBase,
                showReport: showReport,
                seasonalStartGold: seasonalStartGold,
                reportData: reportData,
                currentSeasonStats: currentStats,
                statsHistory: statsHistory
            };

            // CHECK QUEST PROGRESS ON DAY CHANGE
            const ownedLand = flatGrid.filter(c => c.ownerId === prev.playerId).length;
            const tilledLand = flatGrid.filter(c => c.ownerId === prev.playerId && c.type === CellType.FARM && c.soilState === SoilState.TILLED).length;
            const hasWater = newResources.inventory[ItemType.WATER] || 0;

            nextState = QuestSystem.checkQuestProgress(nextState, { type: 'HAVE', targetId: 'LAND_COUNT', amount: ownedLand });
            nextState = QuestSystem.checkQuestProgress(nextState, { type: 'HAVE', targetId: 'WATER', amount: hasWater });
            // Add custom check for tilled soil
            nextState = QuestSystem.checkQuestProgress(nextState, { type: 'HAVE_TILLED_SOIL' as any, targetId: 'FARM', amount: tilledLand });

            if (!prev.network.isConnected && prev.userEmail) {
                SaveService.saveGameToCloud(prev.playerId, nextState).then(res => {
                    if (!res.success) console.error("Auto-save failed", res.error);
                });
            }

            return nextState;
        });
    };

    const handleManualSave = async () => {
        if (state.network.isConnected) return; 
        if (state.userEmail) {
            const res = await SaveService.saveGameToCloud(state.playerId, state);
            if (res.success) {
                addLog("已手动保存至云端。", { type: 'system', severity: 'success' });
            } else {
                addLog(`保存失败: ${res.error}`, { severity: 'critical' });
            }
        } else {
            SaveService.exportSaveToFile(state);
            addLog("已导出存档文件 (.json)。", { type: 'system', severity: 'success' });
        }
    };

    const handleCloseReport = () => {
        setState(prev => ({
            ...prev,
            showReport: false,
            seasonalStartGold: prev.resources.gold 
        }));
    };

    const handleNextDay = () => {
        if (!state.network.isConnected) {
            const { newState: newEnvState, logs: envLogs } = EnvironmentSystem.updateEnvironment(state.environment);
            envLogs.forEach(l => addLog(l));
            runSimulation(newEnvState);
            return;
        }
        const roomId = state.network.roomId;
        const currentTs = state.network.turnState;
        if (roomId && currentTs) {
            if (currentTs.votes.includes(state.playerId)) return;
            const newVotes = [...currentTs.votes, state.playerId];
            setState(prev => ({ ...prev, network: { ...prev.network, turnState: { ...currentTs, votes: newVotes } } }));
            NetworkSystem.updateTurnState(roomId, { ...currentTs, votes: newVotes });
            addLog("已投下一天，等待其他人...", { type: 'system' });
        }
    };

    useEffect(() => {
        if (state.network.isConnected && state.network.turnState) {
            const currentTurn = state.network.turnState.turnNumber;
            if (currentTurn > prevTurnNumberRef.current) {
                prevTurnNumberRef.current = currentTurn;
                runSimulation(state.environment); 
            }
        }
    }, [state.network.turnState?.turnNumber, state.network.isConnected]);


    const handleClaimQuest = (questUid: string) => {
        const res = QuestSystem.claimQuestReward(state, questUid);
        if (res.success) {
            setState(res.newState);
            addLog(`任务奖励领取成功：${res.rewards.join(', ')}`, { severity: 'success' });
        } else {
            addLog("领取失败。", { severity: 'warning' });
        }
    };

    const handleBuild = (type: CellType) => {
        setState(prev => ({ 
            ...prev, 
            selectedTool: ToolType.BUILD, 
            selectedBuilding: type 
        }));
        addLog(`已选择: ${BuildingSystem.getBuildingName(type)}，请点击领地内的空地开始建造。`);
    };

    const handleCreateZone = (name: string, color: string) => {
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
    };

    // NEW: Handle Update Zone Policy
    const handleUpdateZonePolicy = (zoneId: string, policy: ZonePolicy) => {
        setState(prev => ({
            ...prev,
            zones: prev.zones.map(z => z.id === zoneId ? { ...z, policy } : z)
        }));
        addLog("已更新区域政策。", { type: 'system' });
    };

    const handleSetHotbarSlot = (index: number, itemId: string | null) => {
        setState(prev => {
            const newHotbar = [...prev.hotbar];
            newHotbar[index] = itemId;
            return { ...prev, hotbar: newHotbar };
        });
    };

    const handleAssignWorker = (cellId: string) => {
        const result = WorkerSystem.toggleWorkerAssignment(state, cellId);
        if (result.success) {
            setState(result.newState);
            addLog(result.message, { severity: 'success' });
            
            const allCells = result.newState.grid?.flat() || [];
            const cellX = allCells.find(c => c.id === cellId);
            if (cellX) syncNetworkCell(cellX);
            
            const worker = result.newState.workers.find(w => w.assignedCellId === cellId || (state.workers.find(oldW => oldW.assignedCellId === cellId)?.id === w.id));
            if (worker) syncNetworkWorker(worker);
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    };

    const handleRecruitWorker = () => {
        const REFRESH_COST = 50;
        if (state.resources.gold >= REFRESH_COST) {
            const newCandidates = WorkerSystem.generateCandidates(3, state.day);
            setState(prev => ({
                ...prev,
                resources: { ...prev.resources, gold: prev.resources.gold - REFRESH_COST },
                candidates: newCandidates
            }));
            addLog(`花费 $${REFRESH_COST} 刷新了猎头酒馆的候选人名单。`, { severity: 'success' });
        } else {
            addLog(`资金不足，刷新酒馆需要 $${REFRESH_COST}。`, { severity: 'warning' });
        }
    };

    const handleHireWorker = (id: string) => {
        const result = WorkerSystem.hireWorker(state, id);
        if (result.success) {
            setState(prev => {
                const next = QuestSystem.checkQuestProgress(result.newState, { type: 'HIRE', targetId: 'ANY', amount: 1 });
                return {
                    ...next,
                    currentSeasonStats: { ...prev.currentSeasonStats, workersHired: prev.currentSeasonStats.workersHired + 1 }
                };
            });
            addLog(result.message, { severity: 'success' });
            const newWorker = result.newState.workers[result.newState.workers.length - 1];
            syncNetworkWorker(newWorker);
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    };

    const handleManualFeed = (workerId: string, foodType: ItemType) => {
        const result = WorkerSystem.manualFeedWorker(state, workerId, foodType);
        if (result.success) {
            setState(prev => {
                let next = QuestSystem.checkQuestProgress(result.newState, { type: 'INTERACT', targetId: 'ANY', amount: 1 });
                next = QuestSystem.checkQuestProgress(next, { type: 'ACTION', targetId: 'FEED', amount: 1 });
                return next;
            });
            addLog(result.message, { severity: 'success' });
            const worker = result.newState.workers.find(w => w.id === workerId);
            if (worker) syncNetworkWorker(worker);
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    };

    const handlePraiseWorker = (workerId: string) => {
        const result = WorkerSystem.praiseWorker(state, workerId);
        if (result.success) {
            setState(result.newState);
            addLog(result.message, { severity: 'success' });
            const worker = result.newState.workers.find(w => w.id === workerId);
            if (worker) syncNetworkWorker(worker);
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    };

    const handleRenameWorker = (id: string, name: string) => {
        const res = WorkerSystem.renameWorker(state, id, name);
        if(res.success) {
            setState(res.newState);
            const worker = res.newState.workers.find(w => w.id === id);
            if (worker) syncNetworkWorker(worker);
        }
    }

    const handleFireWorker = (id: string) => {
        const res = WorkerSystem.dismissWorker(state, id);
        setState(prev => ({
            ...res.newState,
            currentSeasonStats: { ...prev.currentSeasonStats, workersFired: prev.currentSeasonStats.workersFired + 1 }
        }));
        addLog(res.message);
        if (state.network.isConnected && state.network.roomId) {
            NetworkSystem.deleteWorker(state.network.roomId, id);
        }
    }

    const handleDemolish = useCallback(() => {
        setState(prev => {
            const selected = prev.selectedCells;
            if (selected.length === 0) return prev;

            let currentGrid = prev.grid.map(row => row.map(c => ({...c})));
            let currentRes = { ...prev.resources };
            const extraLog: LogEntry[] = [];
            let statsUpdate: Partial<SeasonalStats> = {};
            let updatedWorkers = [...prev.workers];
            let workersChanged = false;

            let successCount = 0;

            for (const pos of selected) {
                const cell = currentGrid[pos.y][pos.x];
                
                // Permission check
                if (cell.ownerId !== prev.playerId) {
                    extraLog.push({ id: `err-${Date.now()}`, timestamp: `第 ${prev.day} 天`, message: "无法拆除别人的建筑", type: 'system', severity: 'warning' });
                    continue;
                }

                // Check and unassign worker before destroy
                if (cell.workerId) {
                    const wIdx = updatedWorkers.findIndex(w => w.id === cell.workerId);
                    if (wIdx !== -1) {
                        updatedWorkers[wIdx] = { ...updatedWorkers[wIdx], assignedCellId: null };
                        workersChanged = true;
                    }
                }

                // Call the destroy logic
                const result = FarmingSystem.handleToolAction(cell, ToolType.DESTROY, null, currentRes, { 
                    unlockedTechs: prev.unlockedTechs, 
                    hasBase: prev.hasBase, 
                    playerId: prev.playerId 
                });

                if (result.success) {
                    currentGrid[pos.y][pos.x] = result.newCell;
                    currentRes = result.newResources;
                    
                    // Handle Merged Members clearing (extraCells)
                    if (result.extraCells) {
                        result.extraCells.forEach(ex => {
                            if (currentGrid[ex.y] && currentGrid[ex.y][ex.x]) {
                                // Clear worker on members too if present (unlikely for members but safe to check)
                                const memberCell = currentGrid[ex.y][ex.x];
                                if (memberCell.workerId) {
                                    const wIdx = updatedWorkers.findIndex(w => w.id === memberCell.workerId);
                                    if (wIdx !== -1) {
                                        updatedWorkers[wIdx] = { ...updatedWorkers[wIdx], assignedCellId: null };
                                        workersChanged = true;
                                    }
                                }

                                currentGrid[ex.y][ex.x] = { ...currentGrid[ex.y][ex.x], ...ex };
                                if (prev.network.isConnected && prev.network.roomId) {
                                    NetworkSystem.syncCell(prev.network.roomId, currentGrid[ex.y][ex.x]);
                                }
                            }
                        });
                    }
                    
                    if (prev.network.isConnected && prev.network.roomId) {
                        NetworkSystem.syncCell(prev.network.roomId, currentGrid[pos.y][pos.x]);
                    }

                    if (result.statsUpdate) {
                        // Merge stats
                        Object.entries(result.statsUpdate).forEach(([k, v]) => {
                             // @ts-ignore
                             statsUpdate[k] = (statsUpdate[k] || 0) + v;
                        });
                    }
                    successCount++;
                } else {
                    if (result.actionLog) extraLog.push({ id: `err-${Date.now()}`, timestamp: `第 ${prev.day} 天`, message: result.actionLog, type: 'system', severity: 'warning' });
                }
            }

            if (successCount === 0) return prev;

            addLog(successCount > 1 ? `批量拆除了 ${successCount} 个建筑。` : "建筑已拆除。", { severity: 'success' });
            extraLog.forEach(l => addLog(l.message, { severity: l.severity }));

            if (workersChanged && prev.network.isConnected && prev.network.roomId) {
                updatedWorkers.forEach(w => {
                    // Sync only changed workers (optimization possible but sync all safe)
                    if (prev.workers.find(pw => pw.id === w.id)?.assignedCellId !== w.assignedCellId) {
                        NetworkSystem.syncWorker(prev.network.roomId!, w, prev.playerId);
                    }
                });
            }

            // Update stats
            const newStats = { ...prev.currentSeasonStats };
            Object.entries(statsUpdate).forEach(([k, v]) => {
                 // @ts-ignore
                 newStats[k] = (newStats[k] || 0) + v;
            });

            return {
                ...prev,
                grid: currentGrid,
                resources: currentRes,
                currentSeasonStats: newStats,
                workers: workersChanged ? updatedWorkers : prev.workers
            };
        });
    }, [setState, addLog]);

    const handleMergeBuildings = useCallback(() => {
        // ... (Merged into useGridInteraction, just stub logic here to be safe or remove if unused, but App uses it. 
        // Wait, handleMergeBuildings is actually used in Toolbar/Sidebar logic, but useGridInteraction handles the "Box Select" merge. 
        // Sidebar button logic is handled in `useGridInteraction` box select? No, Sidebar button is just a trigger?
        // Actually, SidebarMultiSelect calls `onMergeBuildings` which calls this `handleMergeBuildings`. 
        // We should trigger Quest here too.
        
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
                    addLog("合并条件不满足。", { severity: 'warning' });
                    return prev;
                }
            }

            const newGrid = prev.grid.map(row => row.map(c => ({...c})));
            const masterId = `${minX},${minY}`; 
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
    }, [state.selectedCells, state.grid, state.playerId]);

    const onActionSuccess = useCallback((update: GameState | ((prev: GameState) => GameState)) => {
        setState(prev => {
            let next = typeof update === 'function' ? update(prev) : update;
            
            if (next.activeEffects.length > prev.activeEffects.length && next.network.isConnected && next.network.roomId) {
                const newEffects = next.activeEffects.slice(prev.activeEffects.length);
                newEffects.forEach(eff => {
                    NetworkSystem.broadcastEffect(next.network.roomId!, eff);
                });
            }

            if (!next || !next.grid) return next;
            const flatGrid = next.grid.flat();
            const hasBase = flatGrid.some(c => 
                (c.type === CellType.CAMP && c.ownerId === next.playerId) ||
                (c.type === CellType.CONSTRUCTION && c.constructionData?.targetBuildingType === CellType.CAMP && c.ownerId === next.playerId)
            );
            
            if (hasBase !== next.hasBase) {
                next = { ...next, hasBase };
            }
            
            // Check Land Count Quest on any grid change
            const ownedLand = flatGrid.filter(c => c.ownerId === next.playerId).length;
            next = QuestSystem.checkQuestProgress(next, { type: 'HAVE', targetId: 'LAND_COUNT', amount: ownedLand });

            // NEW: Check Tilled Land Quest instantly
            const tilledLand = flatGrid.filter(c => c.ownerId === next.playerId && c.type === CellType.FARM && c.soilState === SoilState.TILLED).length;
            next = QuestSystem.checkQuestProgress(next, { type: 'HAVE_TILLED_SOIL' as any, targetId: 'FARM', amount: tilledLand });

            return next;
        });
    }, [setState]);

    const handleDevCheat = useCallback(() => {
        setState(prev => {
            const allTechIds = Object.keys(TECHS);
            const newGrid = prev.grid.map(row => row.map(c => ({...c, visibility: VisibilityState.VISIBLE})));
            return {
                ...prev,
                grid: newGrid,
                resources: {
                    ...prev.resources,
                    gold: 99999, 
                    wood: prev.resources.wood + 5000,
                    stamina: prev.resources.maxStamina
                },
                unlockedTechs: Array.from(new Set([...prev.unlockedTechs, ...allTechIds])),
            };
        });
        addLog("DEBUG: 已启用开发者权限。", { severity: 'success', isSticky: true });
    }, [setState, addLog]);

    const { handleCellClick, handleSpawnSelect, handleExplore, handleBoxSelect } = useGridInteraction(
        state, 
        (update) => {
            onActionSuccess(update);
        },
        (msg, type) => addLog(msg, {type: type as any}), 
        syncNetworkCell
    );
    
    const { 
        handleBuyItem, handleSellItem, handleBuyLand, handleBatchBuyLand, handleUnlockTech, 
        handleToggleFoodPolicy, handlePlaceOrder, handleFillOrder, handleCancelOrder, handleClaimEarnings
    } = useEconomy(
        state, (update) => onActionSuccess(update), // Wrap with quest checker
        (msg, typeOrOptions) => {
            if (typeof typeOrOptions === 'string') {
                addLog(msg, { type: typeOrOptions as any });
            } else {
                addLog(msg, typeOrOptions);
            }
        }, 
        syncNetworkCell
    );

    const handleCraft = (recipeId: string) => {
        const result = KitchenSystem.craftRecipe(recipeId, state.resources);
        if (result.success) {
            setState(prev => {
                let next = {
                    ...prev,
                    resources: result.newResources
                };
                next = QuestSystem.checkQuestProgress(next, { type: 'CRAFT', targetId: recipeId, amount: 1 });
                return next;
            });
            addLog(result.message, { severity: 'success' });
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    };

    return {
        state, initializeGame, hydrateGame, setGamePhase, handleCellClick, handleBuild, 
        handlePlant: () => setState(prev => ({ ...prev, selectedTool: ToolType.SEED })),
        handleHarvest: () => setState(prev => ({ ...prev, selectedTool: ToolType.HARVEST })),
        handleUnlockTech, handleAssignWorker, handleRecruitWorker, handleNextDay,
        handleSpawnSelect, handleBuyItem, handleSellItem, selectTool: (t: any) => setState(prev => ({ ...prev, selectedTool: t })), 
        selectSeed: (s: any) => setState(prev => ({ ...prev, selectedSeed: s })),
        handleDevCheat, handleExplore, handleDemolish, handleCreateZone, handleUpdateZonePolicy, handleBuyLand, handleToggleFoodPolicy,
        handleRenameWorker, handleFireWorker, handleManualFeed, handleHireWorker, 
        handlePraiseWorker, handleJumpToCell: (id: any) => {
             const element = document.getElementById(`cell-${id}`);
             if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 
        handleMergeBuildings, 
        handleSetPreferredSeed: (id: any, s: any) => {
            setState(prev => {
                const newGrid = prev.grid.map(r => r.map(c => c.id === id ? { ...c, preferredSeed: s } : c));
                const cell = newGrid.flat().find(c => c.id === id);
                if (cell) syncNetworkCell(cell);
                return { ...prev, grid: newGrid };
            });
        }, 
        handleSetHotbarSlot, handleBoxSelect, handleBatchBuyLand, handleJumpToCamp: () => {
            const flatGrid = state.grid?.flat() || [];
            const camp = flatGrid.find(c => c.type === CellType.CAMP && c.ownerId === state.playerId);
            if (camp) {
                const element = document.getElementById(`cell-${camp.id}`);
                if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 
        setAIProvider, handleCreateRoom, handleJoinRoom, handleLeaveRoom, 
        handleHoverCell, fetchRooms, publicRooms, lastSession,
        handlePlaceOrder, handleFillOrder, handleCancelOrder, handleClaimEarnings,
        handleManualSave, handleCloseReport, handleCraft, handleClaimQuest,
        setOverlayMode: (mode: MapOverlay) => setState(prev => ({ ...prev, overlayMode: mode })),
        addLog, // Expose addLog for FacilityManager
        setState 
    };
}
