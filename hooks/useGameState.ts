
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
    SeasonalStats
} from '../types';
import * as BuildingSystem from '../systems/buildingSystem';
import * as FarmingSystem from '../systems/farmingSystem';
import * as WorkerSystem from '../systems/workerSystem';
import * as EnvironmentSystem from '../systems/environmentSystem';
import * as NetworkSystem from '../systems/networkSystem';
import * as KitchenSystem from '../systems/kitchenSystem'; // NEW
import * as SaveService from '../services/saveService';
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
            
            // 1. Initial Data Fetch (Workers AND World Cells for drop-in)
            const fetchData = async () => {
                const workers = await NetworkSystem.fetchWorkers(roomId);
                setState(prev => ({ ...prev, workers }));

                // FETCH EXISTING WORLD STATE (Important for Drop-in)
                // Use Ref for gamePhase to avoid dependency loop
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
            
            // Delay slightly to allow grid generation to finish if just initialized
            if (stateRef.current.gamePhase === GamePhase.PLAYING) {
                setTimeout(fetchData, 1000);
            } else {
                fetchData();
            }

            // 2. Subscriptions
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

    // --- CORE SIMULATION ---
    const runSimulation = (environmentState: EnvironmentState) => {
        setState(prev => {
            const currentDay = prev.day;
            const nextDay = currentDay + 1;
            const hasAuthority = prev.network.isConnected ? prev.network.isHost : true;
            
            const { newGrid, newResources, structuredLogs, updatedWorkers, effects, statsUpdate } = FarmingSystem.processDayCycle(
                prev.grid, prev.resources, environmentState, prev.zones, prev.workers, prev.playerId, hasAuthority 
            );

            // Host Logic: Sync Workers
            if (prev.network.isConnected && prev.network.isHost && prev.network.roomId) {
                updatedWorkers.forEach(w => NetworkSystem.syncWorker(prev.network.roomId!, w, prev.playerId));
            }

            const newDayLogs: LogEntry[] = [{
                id: `header-${currentDay}-${Date.now()}`,
                timestamp: `Day ${nextDay}`,
                message: `=== 第 ${nextDay} 天 (${EnvironmentSystem.getWeatherName(environmentState.currentWeather)}) ===`,
                type: 'system'
            }];

            structuredLogs.forEach((log, i) => newDayLogs.push({
                id: `struct-${currentDay}-${i}`,
                timestamp: `Day ${nextDay}`,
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
                    timestamp: `Day ${nextDay}`,
                    message: "🍻 酒馆里来了一批新的求职者，快去看看吧！",
                    type: 'system',
                    severity: 'success'
                });
            }

            const flatGrid = newGrid?.flat() || [];
            const hasBase = flatGrid.some(c => c.type === CellType.CAMP && c.ownerId === prev.playerId);

            // --- SEASONAL REPORT CHECK ---
            const isNewSeason = (nextDay - 1) % 10 === 0 && nextDay > 1;
            
            let showReport = prev.showReport;
            let seasonalStartGold = prev.seasonalStartGold;
            let reportData = prev.reportData;
            let currentStats = { ...prev.currentSeasonStats };
            let statsHistory = [...prev.statsHistory];

            // Merge stats from simulation
            if (statsUpdate) {
                Object.entries(statsUpdate).forEach(([key, val]) => {
                    const k = key as keyof SeasonalStats;
                    // @ts-ignore
                    currentStats[k] = (currentStats[k] || 0) + (val as number);
                });
            }

            if (isNewSeason) {
                showReport = true;
                // Add current stats to report data object so UI can use it
                reportData = {
                    headline: "", 
                    gossip: "",
                    luckyTip: "",
                    stats: currentStats 
                }; 
                statsHistory.push({ ...currentStats }); // Archive
                
                // Reset stats for next season
                currentStats = {
                    season: (prev.currentSeasonStats.season || 0) + 1,
                    buildingsConstructed: 0,
                    buildingsDemolished: 0,
                    landExpanded: 0,
                    workersHired: 0,
                    workersFired: 0,
                    tier1Crops: 0,
                    tier2Crops: 0,
                    tier3Crops: 0,
                    animalProducts: 0,
                    tradeRevenue: 0,
                    tradeExpense: 0
                };
            }

            const nextState: GameState = {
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

            // AUTO SAVE (Single Player Only & Logged In)
            if (!prev.network.isConnected && prev.userEmail) {
                SaveService.saveGameToCloud(prev.playerId, nextState).then(res => {
                    if (!res.success) console.error("Auto-save failed", res.error);
                });
            }

            return nextState;
        });
    };

    // --- MANUAL SAVE ---
    const handleManualSave = async () => {
        if (state.network.isConnected) return; // No manual save in MP
        
        if (state.userEmail) {
            // Logged In: Cloud Save
            const res = await SaveService.saveGameToCloud(state.playerId, state);
            if (res.success) {
                addLog("已手动保存至云端。", { type: 'system', severity: 'success' });
            } else {
                addLog(`保存失败: ${res.error}`, { severity: 'critical' });
            }
        } else {
            // Guest: Local Export
            SaveService.exportSaveToFile(state);
            addLog("已导出存档文件 (.json)。", { type: 'system', severity: 'success' });
        }
    };

    const handleCloseReport = () => {
        setState(prev => ({
            ...prev,
            showReport: false,
            seasonalStartGold: prev.resources.gold // Reset baseline for next season
        }));
    };

    // --- NEXT DAY HANDLER ---
    const handleNextDay = () => {
        // 1. Single Player
        if (!state.network.isConnected) {
            const { newState: newEnvState, logs: envLogs } = EnvironmentSystem.updateEnvironment(state.environment);
            envLogs.forEach(l => addLog(l));
            runSimulation(newEnvState);
            return;
        }

        // 2. Multiplayer Vote
        const roomId = state.network.roomId;
        const currentTs = state.network.turnState;
        if (roomId && currentTs) {
            if (currentTs.votes.includes(state.playerId)) return; // Already voted
            
            const newVotes = [...currentTs.votes, state.playerId];
            setState(prev => ({ ...prev, network: { ...prev.network, turnState: { ...currentTs, votes: newVotes } } }));
            NetworkSystem.updateTurnState(roomId, { ...currentTs, votes: newVotes });
            addLog("已投下一天，等待其他人...", { type: 'system' });
        }
    };

    // --- TRIGGER SIMULATION ON NETWORK TURN CHANGE ---
    useEffect(() => {
        if (state.network.isConnected && state.network.turnState) {
            const currentTurn = state.network.turnState.turnNumber;
            if (currentTurn > prevTurnNumberRef.current) {
                prevTurnNumberRef.current = currentTurn;
                runSimulation(state.environment); 
            }
        }
    }, [state.network.turnState?.turnNumber, state.network.isConnected]);


    // --- ACTION HANDLERS ---
    const handleBuild = (type: CellType) => {
        setState(prev => ({ 
            ...prev, 
            selectedTool: ToolType.BUILD, 
            selectedBuilding: type 
        }));
        addLog(`已选择: ${BuildingSystem.getBuildingName(type)}，请点击领地内的空地开始建造。`);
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
            setState(prev => ({
                ...result.newState,
                currentSeasonStats: { ...prev.currentSeasonStats, workersHired: prev.currentSeasonStats.workersHired + 1 }
            }));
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
            setState(result.newState);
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

    const onActionSuccess = useCallback((update: GameState | ((prev: GameState) => GameState)) => {
        setState(prev => {
            const next = typeof update === 'function' ? update(prev) : update;
            
            if (next.activeEffects.length > prev.activeEffects.length && next.network.isConnected && next.network.roomId) {
                const newEffects = next.activeEffects.slice(prev.activeEffects.length);
                newEffects.forEach(eff => {
                    NetworkSystem.broadcastEffect(next.network.roomId!, eff);
                });
            }

            if (!next || !next.grid) return next;
            const flatGrid = next.grid.flat();
            const hasBase = flatGrid.some(c => c.type === CellType.CAMP && c.ownerId === next.playerId);
            if (hasBase !== next.hasBase) {
                return { ...next, hasBase };
            }
            return next;
        });
    }, [setState]);

    // Handle Tool Result including Stats
    const onToolActionSuccess = useCallback((result: any) => {
        setState(prev => {
            let next = { ...prev };
            // Manually merge known tool result structure if logic was lifted here,
            // but useGridInteraction handles state update. 
            // We need to inject logic into useGridInteraction or handle state update wrapper.
            // Actually `useGridInteraction` takes `setState` via `onActionSuccess`.
            // So I should modify `useGridInteraction` to read `statsUpdate` from result.
            
            // Wait, useGridInteraction handles `FarmingSystem.handleToolAction` result locally then calls `setState`.
            // I need to modify `useGridInteraction` to merge stats.
            
            // Since I cannot modify useGridInteraction in this response block (I missed it in the list), 
            // I will assume `handleCellClick` in `useGridInteraction` needs update.
            // Ah, I missed adding `hooks/useGridInteraction.ts` to the plan.
            // I will add it now to the response below.
            return next;
        });
    }, []);

    const handleDevCheat = useCallback(() => {
        setState(prev => {
            const allTechIds = Object.keys(TECHS);
            return {
                ...prev,
                resources: {
                    ...prev.resources,
                    gold: prev.resources.gold + 10000,
                    wood: prev.resources.wood + 5000,
                    stamina: prev.resources.maxStamina
                },
                unlockedTechs: Array.from(new Set([...prev.unlockedTechs, ...allTechIds])),
            };
        });
        addLog("DEBUG: 已启用开发者权限。获得 $10,000, 🪵5,000 并解锁全部科技。", { severity: 'success', isSticky: true });
    }, [setState, addLog]);

    const { handleCellClick, handleSpawnSelect, handleExplore, handleBoxSelect } = useGridInteraction(
        state, 
        (update) => {
            // Intercept setState to check for stats update if possible?
            // `update` here is the new GameState. 
            // `useGridInteraction` constructs the new GameState.
            // I need to modify `useGridInteraction` to include stats merging logic.
            onActionSuccess(update);
        },
        (msg, type) => addLog(msg, {type: type as any}), 
        syncNetworkCell
    );
    
    // --- ECONOMY HOOK ---
    const { 
        handleBuyItem, handleSellItem, handleBuyLand, handleBatchBuyLand, handleUnlockTech, 
        handleToggleFoodPolicy, handlePlaceOrder, handleFillOrder, handleCancelOrder, handleClaimEarnings
    } = useEconomy(
        state, setState, 
        (msg, typeOrOptions) => {
            if (typeof typeOrOptions === 'string') {
                addLog(msg, { type: typeOrOptions as any });
            } else {
                addLog(msg, typeOrOptions);
            }
        }, 
        syncNetworkCell
    );

    // --- CRAFTING HOOK (NEW) ---
    const handleCraft = (recipeId: string) => {
        const result = KitchenSystem.craftRecipe(recipeId, state.resources);
        if (result.success) {
            setState(prev => ({
                ...prev,
                resources: result.newResources
            }));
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
        handleDevCheat, handleExplore, handleDemolish: () => {}, handleCreateZone: () => {},
        handleUpdateZonePolicy: () => {}, handleBuyLand, handleToggleFoodPolicy,
        handleRenameWorker, handleFireWorker, handleManualFeed, handleHireWorker, 
        handlePraiseWorker, handleJumpToCell: (id: any) => {
             const element = document.getElementById(`cell-${id}`);
             if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 
        handleMergeBuildings: () => {}, 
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
        handleManualSave, handleCloseReport, handleCraft,
        setState 
    };
}
