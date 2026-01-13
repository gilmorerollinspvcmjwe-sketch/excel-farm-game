
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameState, NetworkState, LogEntry, TurnState, GamePhase, RoomListing } from '../types';
import * as NetworkSystem from '../systems/networkSystem';
import * as EnvironmentSystem from '../systems/environmentSystem';

export const useMultiplayer = (
    state: GameState,
    setState: React.Dispatch<React.SetStateAction<GameState>>,
    addLog: (message: string, options?: Partial<LogEntry>) => void,
    initializeGame: (config: any, mods: any[]) => void
) => {
    const lastCursorBroadcast = useRef<number>(0);
    const votingCheckInterval = useRef<any>(null);
    const [publicRooms, setPublicRooms] = useState<RoomListing[]>([]);
    const [lastSession, setLastSession] = useState<{roomId: string, roomName: string} | null>(null);

    // --- AUTO-DETECT PREVIOUS SESSION ---
    useEffect(() => {
        const savedRoom = localStorage.getItem('EXCEL_FARM_LAST_ROOM');
        const savedName = localStorage.getItem('EXCEL_FARM_LAST_ROOM_NAME');
        if (savedRoom) {
            setLastSession({ roomId: savedRoom, roomName: savedName || savedRoom });
        }
    }, []);

    // --- HOST MIGRATION LOGIC ---
    useEffect(() => {
        if (!state.network.isConnected || !state.network.roomId) return;

        const checkHostStatus = async () => {
            const currentHostId = state.network.hostId;
            const activePlayers = state.network.activePlayers;
            const myId = state.playerId;

            if (!activePlayers || activePlayers.length === 0) return;

            // Check if current host is online
            const isHostOnline = activePlayers.some(p => p.uid === currentHostId);

            if (!isHostOnline && currentHostId) {
                // Host Migration Needed
                // Deterministic Algorithm: Sort active players by UID string
                const sortedPlayers = [...activePlayers].sort((a, b) => a.uid.localeCompare(b.uid));
                const candidate = sortedPlayers[0];

                if (candidate && candidate.uid === myId) {
                    addLog("检测到房主离线。正在接管主机权限...", { severity: 'warning', isSticky: true });
                    const res = await NetworkSystem.claimHost(state.network.roomId!, myId);
                    if (res.success) {
                        addLog("主机迁移成功！你现在是房主。", { severity: 'success' });
                    } else {
                        addLog("主机接管失败，请重试。", { severity: 'critical' });
                    }
                }
            }
        };

        // Run check whenever player list updates
        checkHostStatus();

    }, [state.network.activePlayers, state.network.hostId, state.network.isConnected, state.network.roomId, state.playerId]);

    // Helper: Deterministic Avatar based on UUID (1-15)
    const getAvatarRef = (uid: string): number => {
        let hash = 0;
        for (let i = 0; i < uid.length; i++) {
            hash = uid.charCodeAt(i) + ((hash << 5) - hash);
        }
        return (Math.abs(hash) % 15) + 1;
    };

    // --- 1. ROOM MANAGEMENT ---

    const fetchRooms = async () => {
        const rooms = await NetworkSystem.fetchPublicRooms();
        setPublicRooms(rooms);
    };

    const handleCreateRoom = async (nickname: string, roomName: string, password?: string): Promise<{ success: boolean, message?: string }> => {
        addLog("正在创建房间...", { type: 'system' });
        const playerAvatar = getAvatarRef(state.playerId);
        
        try {
            const res = await NetworkSystem.createRoom(state.playerId, roomName, password);

            if (res.success && res.roomId) {
                const joinRes = await NetworkSystem.joinRoom(
                    res.roomId, 
                    { uid: state.playerId, nickname, avatarRef: playerAvatar },
                    (players) => setState(prev => ({ ...prev, network: { ...prev.network, activePlayers: players } })),
                    (event) => {
                        if (event.opCode === 'CURSOR') {
                            const { uid, x, y } = event.data;
                            setState(prev => {
                                const updatedPlayers = prev.network.activePlayers.map(p => 
                                    p.uid === uid ? { ...p, cursorX: x, cursorY: y } : p
                                );
                                return { ...prev, network: { ...prev.network, activePlayers: updatedPlayers } };
                            });
                        }
                        if (event.opCode === 'EFFECT') {
                            setState(prev => ({
                                ...prev,
                                activeEffects: [...prev.activeEffects, event.data]
                            }));
                        }
                    },
                    password
                );

                if (joinRes.success) {
                    setState(prev => ({
                        ...prev,
                        gamePhase: GamePhase.GAME_SETUP, // Host goes to setup
                        network: {
                            ...prev.network,
                            isConnected: true,
                            roomId: res.roomId || null,
                            roomName: roomName,
                            hostId: state.playerId, // I am host initially
                            isHost: true,
                            activePlayers: [{ uid: state.playerId, nickname, avatarRef: playerAvatar, isOnline: true, lastActive: new Date().toISOString() }]
                        }
                    }));
                    localStorage.setItem('EXCEL_FARM_LAST_ROOM', res.roomId!);
                    localStorage.setItem('EXCEL_FARM_LAST_ROOM_NAME', roomName);
                    addLog(`房间 ${roomName} 创建成功！`, { severity: 'success' });
                    return { success: true };
                } else {
                    const msg = joinRes.error || "创建后加入失败";
                    addLog(`加入房间失败: ${msg}`, { severity: 'warning' });
                    return { success: false, message: msg };
                }
            } else {
                const msg = res.error || "创建请求被拒绝";
                addLog(`创建失败: ${msg}`, { severity: 'warning' });
                return { success: false, message: msg };
            }
        } catch (e: any) {
            addLog(`系统错误: ${e.message}`, { severity: 'critical' });
            return { success: false, message: `异常: ${e.message}` };
        }
    };

    const handleJoinRoom = async (roomId: string, nickname: string, password?: string): Promise<{ success: boolean, message?: string }> => {
        addLog(`正在加入房间 ${roomId}...`, { type: 'system' });
        const playerAvatar = getAvatarRef(state.playerId);
        
        try {
            const res = await NetworkSystem.joinRoom(
                roomId, 
                { uid: state.playerId, nickname, avatarRef: playerAvatar },
                (players) => setState(prev => ({ ...prev, network: { ...prev.network, activePlayers: players } })),
                (event) => {
                    if (event.opCode === 'CURSOR') {
                        const { uid, x, y } = event.data;
                        setState(prev => {
                            const updatedPlayers = prev.network.activePlayers.map(p => 
                                p.uid === uid ? { ...p, cursorX: x, cursorY: y } : p
                            );
                            return { ...prev, network: { ...prev.network, activePlayers: updatedPlayers } };
                        });
                    }
                    if (event.opCode === 'EFFECT') {
                        setState(prev => ({
                            ...prev,
                            activeEffects: [...prev.activeEffects, event.data]
                        }));
                    }
                },
                password
            );

            if (res.success) {
                const initialPlayers = await NetworkSystem.fetchInitialPlayers(roomId);
                const roomName = res.roomName || roomId;
                const dbHostId = res.hostId;

                // CHECK FOR EXISTING GAME CONFIG (DROP-IN)
                const existingConfig = await NetworkSystem.fetchRoomConfig(roomId);

                setState(prev => ({
                    ...prev,
                    gamePhase: existingConfig ? GamePhase.PLAYING : GamePhase.LOBBY, // Jump to game if config exists
                    network: {
                        ...prev.network,
                        isConnected: true,
                        roomId,
                        roomName,
                        hostId: dbHostId || null,
                        isHost: dbHostId === state.playerId,
                        activePlayers: initialPlayers
                    }
                }));

                if (existingConfig) {
                    addLog("检测到游戏正在进行中，正在同步世界状态...", { type: 'system' });
                    // Initialize with config. The useEffect in useGameState will fetch WorldCells next.
                    initializeGame(existingConfig, []); 
                } else {
                    addLog(`成功加入 ${roomName}。`, { severity: 'success' });
                }

                localStorage.setItem('EXCEL_FARM_LAST_ROOM', roomId);
                localStorage.setItem('EXCEL_FARM_LAST_ROOM_NAME', roomName);
                return { success: true };
            } else {
                const msg = res.error || "房间不存在或密码错误";
                addLog(`加入失败: ${msg}`, { severity: 'warning' });
                return { success: false, message: msg };
            }
        } catch (e: any) {
            addLog(`加入错误: ${e.message}`, { severity: 'critical' });
            return { success: false, message: `异常: ${e.message}` };
        }
    };

    const handleLeaveRoom = () => {
        localStorage.removeItem('EXCEL_FARM_LAST_ROOM');
        localStorage.removeItem('EXCEL_FARM_LAST_ROOM_NAME');
        
        // Force sync before leaving if Host
        if (state.network.isHost && state.network.roomId) {
             NetworkSystem.uploadEnvironment(state.network.roomId, state.environment).catch(console.error);
        }

        if (state.network.roomId) {
            NetworkSystem.leaveRoom(state.network.roomId, state.playerId);
        }
        setState(prev => ({ ...prev, gamePhase: GamePhase.MAIN_MENU, network: { ...prev.network, isConnected: false, roomId: null } }));
    };

    // --- 2. SOCIAL PRESENCE ---

    const handleHoverCell = useCallback((x: number, y: number) => {
        if (!state.network.isConnected || !state.network.roomId) return;
        const now = Date.now();
        if (now - lastCursorBroadcast.current > 100) { // 100ms throttle
            NetworkSystem.broadcastCursor(state.network.roomId, x, y, state.playerId);
            lastCursorBroadcast.current = now;
        }
    }, [state.network.isConnected, state.network.roomId, state.playerId]);

    // --- 3. HOST AUTHORITY LOOP (Voting & Time) ---

    // Function specifically for Host to calculate and broadcast next day
    const executeNextDayForNetwork = useCallback(async () => {
        if (!state.network.roomId) return;
        
        addLog("正在结算本回合...", { type: 'system' });
        
        // 1. Update Environment
        const { newState: nextEnv } = EnvironmentSystem.updateEnvironment(state.environment);
        await NetworkSystem.uploadEnvironment(state.network.roomId, nextEnv);

        // 2. Reset Turn State
        const nextTurn = (state.network.turnState?.turnNumber || 1) + 1;
        
        // Calculate strikes (Simplified: assume anyone who didn't vote gets a strike)
        const votes = state.network.turnState?.votes || [];
        const currentStrikes = { ...state.network.turnState?.strikes };
        state.network.activePlayers.forEach(p => {
            if (!votes.includes(p.uid) && p.isOnline) {
                currentStrikes[p.uid] = (currentStrikes[p.uid] || 0) + 1;
            } else {
                currentStrikes[p.uid] = 0;
            }
        });

        await NetworkSystem.updateTurnState(state.network.roomId, {
            votes: [],
            forceTimerStart: null,
            strikes: currentStrikes,
            turnNumber: nextTurn
        });

        // 3. Local simulation trigger is handled by useEffect on turnNumber change in useGameState
    }, [state.network.roomId, state.environment, state.network.turnState, state.network.activePlayers, addLog]);

    // Voting Monitor
    useEffect(() => {
        if (!state.network.isConnected || !state.network.isHost || !state.network.roomId) {
            if (votingCheckInterval.current) {
                clearInterval(votingCheckInterval.current);
                votingCheckInterval.current = null;
            }
            return;
        }

        if (!votingCheckInterval.current) {
            votingCheckInterval.current = setInterval(() => {
                const ts = state.network.turnState;
                if (!ts) return;

                const activeCount = state.network.activePlayers.filter(p => p.isOnline).length || 1;
                const voteCount = ts.votes.length;
                const percent = activeCount > 0 ? voteCount / activeCount : 0;

                // Rule: If 100% voted, Execute IMMEDIATELY
                if (percent >= 1.0) {
                    executeNextDayForNetwork();
                    // We don't clear interval, but turnState will update soon
                }
                // Rule: If > 75% voted and timer not started, start 60s timer
                else if (percent >= 0.75 && !ts.forceTimerStart) {
                    NetworkSystem.updateTurnState(state.network.roomId!, {
                        ...ts,
                        forceTimerStart: new Date().toISOString()
                    });
                    addLog("共识达成 > 75%。60秒后将强制进入下一天。", { severity: 'warning' });
                }

                // Rule: If timer expired, force execute
                if (ts.forceTimerStart) {
                    const deadline = new Date(ts.forceTimerStart).getTime() + 60000;
                    if (Date.now() > deadline) {
                        executeNextDayForNetwork();
                    }
                }
            }, 1000);
        }

        return () => {
            if (votingCheckInterval.current) {
                clearInterval(votingCheckInterval.current);
                votingCheckInterval.current = null;
            }
        };
    }, [state.network.isConnected, state.network.isHost, state.network.roomId, state.network.turnState, state.network.activePlayers, executeNextDayForNetwork, addLog]);

    return {
        handleCreateRoom,
        handleJoinRoom,
        handleHoverCell,
        publicRooms,
        fetchRooms,
        lastSession,
        handleLeaveRoom
    };
};
