
import { useEffect, useCallback, useRef } from 'react';
import { GameState, MapConfig, WorkerData, CellData, TurnState, EnvironmentState, CellType, VisibilityState, GamePhase } from '../types';
import * as NetworkSystem from '../systems/networkSystem';

export function useNetworkSync(
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: any) => void,
    initializeGame: (config: MapConfig) => void
) {
    const afkTimer = useRef<any>(null);
    const stateRef = useRef(state); // Keep ref for event callbacks to avoid stale closures

    useEffect(() => { stateRef.current = state; }, [state]);

    // --- 1. SYNC ACTIONS (EXPOSED) ---
    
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

    // --- 2. EFFECT: AFK DETECTION ---
    useEffect(() => {
        if (!state.network.isConnected || !state.network.roomId) return;

        const updateActivity = () => {
            NetworkSystem.updateHeartbeat(state.network.roomId!);
        };

        const handleActivity = () => {
            if (afkTimer.current) clearTimeout(afkTimer.current);
            updateActivity();
            afkTimer.current = setTimeout(() => {
                addLog("您已长时间未操作 (AFK)。", { type: 'system', severity: 'warning' });
            }, 5 * 60 * 1000); 
        };

        window.addEventListener('mousemove', handleActivity);
        window.addEventListener('keydown', handleActivity);
        window.addEventListener('click', handleActivity);
        
        return () => {
            window.removeEventListener('mousemove', handleActivity);
            window.removeEventListener('keydown', handleActivity);
            window.removeEventListener('click', handleActivity);
            if (afkTimer.current) clearTimeout(afkTimer.current);
        };
    }, [state.network.isConnected, state.network.roomId]);

    // --- 3. EFFECT: SUBSCRIPTION & INITIAL FETCH ---
    useEffect(() => {
        const roomId = state.network.roomId;
        const isConnected = state.network.isConnected;

        if (isConnected && roomId) {
            // A. Initial Data Fetch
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
                                        // Specific merger logic for arrays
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
            
            // Delay fetch if in lobby to allow game init to complete first
            if (stateRef.current.gamePhase === GamePhase.PLAYING) {
                setTimeout(fetchData, 1000);
            } else {
                fetchData();
            }

            // B. Event Callbacks
            const onConfigUpdate = (config: MapConfig) => {
                if (stateRef.current.gamePhase === GamePhase.LOBBY && !stateRef.current.network.isHost) {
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

            // C. Subscribe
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
        
        return () => {
            // Cleanup handled by NetworkSystem implicitly or overwrite on next effect
        };
    }, [state.network.isConnected, state.network.roomId]);

    return { syncNetworkCell, syncNetworkWorker };
}
