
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
    GameState
} from '../types';
import * as BuildingSystem from '../systems/buildingSystem';
import * as FarmingSystem from '../systems/farmingSystem';
import * as WorkerSystem from '../systems/workerSystem';
import * as EnvironmentSystem from '../systems/environmentSystem';
import * as NetworkSystem from '../systems/networkSystem';
import { TECHS } from '../data/gameData';
import { useGameInit } from './useGameInit';
import { useGridInteraction } from './useGridInteraction';
import { useEconomy } from './useEconomy';
import { useMultiplayer } from './useMultiplayer'; 

export function useGameState() {
    const { state, setState, initializeGame, setGamePhase, setAIProvider } = useGameInit();
    const afkTimer = useRef<any>(null);
    const prevTurnNumberRef = useRef<number>(1);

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

    // --- AFK & EXIT PERSISTENCE ---
    useEffect(() => {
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
                // Attempt a last-second save. Note: async calls in beforeunload are unreliable.
                // Using navigator.sendBeacon would be better but requires an API endpoint, not Supabase client directly easily.
                // We rely on the regular syncing here, but we trigger a final update promise without awaiting.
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
        if (state.network.isConnected && state.network.roomId) {
            const onConfigUpdate = (config: MapConfig) => {
                if (state.gamePhase === GamePhase.LOBBY && !state.network.isHost) {
                    initializeGame(config);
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
                // Visual feedback handled in useMultiplayer logic via claimHost logging, 
                // but we can log here too if it changed remotely
                if (newHostId === state.playerId && !state.network.isHost) {
                    addLog("你已接管房间主机权限。", { severity: 'success' });
                }
            };

            NetworkSystem.subscribeToGame(
                state.network.roomId, 
                onConfigUpdate, 
                onCellUpdate, 
                onTurnStateUpdate,
                onEnvironmentUpdate,
                onHostUpdate
            );
        }
    }, [state.network.isConnected, state.network.roomId, state.gamePhase, initializeGame, setState]);

    // --- CORE SIMULATION ---
    const runSimulation = (environmentState: EnvironmentState) => {
        setState(prev => {
            const currentDay = prev.day;
            const nextDay = currentDay + 1;
            const hasAuthority = prev.network.isConnected ? prev.network.isHost : true;
            
            const { newGrid, newResources, structuredLogs, updatedWorkers, effects } = FarmingSystem.processDayCycle(
                prev.grid, prev.resources, environmentState, prev.zones, prev.workers, prev.playerId, hasAuthority 
            );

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
            const hasBase = flatGrid.some(c => c.type === CellType.CAMP);

            return {
                ...prev,
                grid: newGrid,
                resources: { ...newResources, stamina: newResources.maxStamina },
                workers: updatedWorkers,
                candidates: newCandidates,
                lastTavernRefreshDay: newLastRefreshDay,
                day: nextDay,
                environment: environmentState,
                logs: [...newDayLogs, ...prev.logs].slice(0, 100),
                resourceHistory: [...prev.resourceHistory, { tick: currentDay, gold: newResources.gold, wood: newResources.wood, pop: updatedWorkers.length }].slice(-50),
                activeEffects: [...prev.activeEffects, ...effects],
                hasBase: hasBase
            };
        });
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
            // Optimistic update
            setState(prev => ({ ...prev, network: { ...prev.network, turnState: { ...currentTs, votes: newVotes } } }));
            
            // Send to DB
            NetworkSystem.updateTurnState(roomId, { ...currentTs, votes: newVotes });
            addLog("已投下一天，等待其他人...", { type: 'system' });
        }
    };

    // --- TRIGGER SIMULATION ON NETWORK TURN CHANGE ---
    useEffect(() => {
        if (state.network.isConnected && state.network.turnState) {
            const currentTurn = state.network.turnState.turnNumber;
            // If turn number increased, it means Host executed the turn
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
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    };

    const handleRecruitWorker = () => {
        // Feature: Spend Gold to refresh Tavern immediately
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
            setState(result.newState);
            addLog(result.message, { severity: 'success' });
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    };

    const handleManualFeed = (workerId: string, foodType: ItemType) => {
        const result = WorkerSystem.manualFeedWorker(state, workerId, foodType);
        if (result.success) {
            setState(result.newState);
            addLog(result.message, { severity: 'success' });
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    };

    const handlePraiseWorker = (workerId: string) => {
        const result = WorkerSystem.praiseWorker(state, workerId);
        if (result.success) {
            setState(result.newState);
            addLog(result.message, { severity: 'success' });
        } else {
            addLog(result.message, { severity: 'warning' });
        }
    };

    const onActionSuccess = useCallback((update: GameState | ((prev: GameState) => GameState)) => {
        setState(prev => {
            const next = typeof update === 'function' ? update(prev) : update;
            if (!next || !next.grid) return next;
            const flatGrid = next.grid.flat();
            const hasBase = flatGrid.some(c => c.type === CellType.CAMP);
            if (hasBase !== next.hasBase) {
                return { ...next, hasBase };
            }
            return next;
        });
    }, [setState]);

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
                hasBase: true 
            };
        });
        addLog("DEBUG: 已启用开发者权限。获得 $10,000, 🪵5,000 并解锁全部科技。", { severity: 'success', isSticky: true });
    }, [setState, addLog]);

    const { handleCellClick, handleSpawnSelect, handleExplore, handleBoxSelect } = useGridInteraction(
        state, onActionSuccess, (msg, type) => addLog(msg, {type: type as any}), syncNetworkCell
    );
    
    // --- ECONOMY HOOK ---
    const { 
        handleBuyItem, handleSellItem, handleBuyLand, handleBatchBuyLand, handleUnlockTech, 
        handleToggleFoodPolicy, handlePlaceOrder, handleFillOrder, handleCancelOrder
    } = useEconomy(
        state, onActionSuccess, 
        (msg, typeOrOptions) => {
            if (typeof typeOrOptions === 'string') {
                addLog(msg, { type: typeOrOptions as any });
            } else {
                addLog(msg, typeOrOptions);
            }
        }, 
        syncNetworkCell
    );

    return {
        state, initializeGame, setGamePhase, handleCellClick, handleBuild, 
        handlePlant: () => setState(prev => ({ ...prev, selectedTool: ToolType.SEED })),
        handleHarvest: () => setState(prev => ({ ...prev, selectedTool: ToolType.HARVEST })),
        handleUnlockTech, handleAssignWorker, handleRecruitWorker, handleNextDay,
        handleSpawnSelect, handleBuyItem, handleSellItem, selectTool: (t: any) => setState(prev => ({ ...prev, selectedTool: t })), 
        selectSeed: (s: any) => setState(prev => ({ ...prev, selectedSeed: s })),
        handleDevCheat, handleExplore, handleDemolish: () => {}, handleCreateZone: () => {},
        handleUpdateZonePolicy: () => {}, handleBuyLand, handleToggleFoodPolicy,
        handleRenameWorker: (id: any, n: any) => setState(prev => WorkerSystem.renameWorker(prev, id, n).newState),
        handleFireWorker: (id: any) => {
            const res = WorkerSystem.dismissWorker(state, id);
            setState(res.newState);
            addLog(res.message);
        }, 
        handleManualFeed, handleHireWorker, 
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
            const camp = flatGrid.find(c => c.type === CellType.CAMP);
            if (camp) {
                const element = document.getElementById(`cell-${camp.id}`);
                if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 
        setAIProvider, handleCreateRoom, handleJoinRoom, handleLeaveRoom, 
        handleHoverCell, fetchRooms, publicRooms, lastSession,
        handleUpdateCollaborators: (id: any, c: any) => {
            setState(prev => {
                const newGrid = prev.grid.map(r => r.map(cell => cell.id === id ? { ...cell, collaborators: c } : cell));
                const flatGrid = newGrid.flat();
                const cell = flatGrid.find(cl => cl.id === id);
                if (cell) syncNetworkCell(cell);
                return { ...prev, grid: newGrid };
            });
        },
        // Market Functions are now connected
        handlePlaceOrder, handleFillOrder, handleCancelOrder,
        setState // Exposed for direct state manipulation
    };
}
