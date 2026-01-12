
import { supabase } from '../services/supabaseClient';
import { NetworkState, OnlinePlayer, MapConfig, CellData, EnvironmentState, TurnState, MarketOrder } from '../types';

let roomChannel: any = null;
let gameSubscription: any = null;

export const initialNetworkState: NetworkState = {
    isConnected: false,
    roomId: null,
    isHost: false,
    activePlayers: [],
    lastSyncTime: null,
    turnState: { votes: [], forceTimerStart: null, strikes: {}, turnNumber: 1 }
};

// Generates a simple 6-char room code
const generateRoomCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
};

export const createRoom = async (hostId: string, password?: string): Promise<{ success: boolean, roomId?: string, error?: string }> => {
    const roomId = generateRoomCode();
    
    const { error } = await supabase.from('rooms').insert({
        room_code: roomId,
        host_id: hostId,
        password: password || null, 
        global_config: null, 
        environment_state: {},
        turn_state: { votes: [], forceTimerStart: null, strikes: {}, turnNumber: 1 } 
    });

    if (error) {
        console.error("Failed to create room:", error);
        return { success: false, error: error.message };
    }

    return { success: true, roomId };
};

export const checkRoomExists = async (roomId: string): Promise<boolean> => {
    const { count, error } = await supabase.from('rooms').select('*', { count: 'exact', head: true }).eq('room_code', roomId);
    return !error && count !== null && count > 0;
};

const verifyRoomPassword = async (roomId: string, inputPassword?: string): Promise<boolean> => {
    const { data, error } = await supabase.from('rooms').select('password').eq('room_code', roomId).single();
    if (error || !data) return false;
    if (!data.password) return true;
    return data.password === inputPassword;
};

// --- MARKET P2P LOGIC ---

export const fetchMarketOrders = async (roomId: string): Promise<MarketOrder[]> => {
    const { data, error } = await supabase
        .from('market_orders')
        .select('*')
        .eq('room_code', roomId)
        .eq('status', 'OPEN')
        .order('created_at', { ascending: false });

    if (error) return [];
    return data.map(d => ({
        id: d.id,
        room_code: d.room_code,
        seller_id: d.seller_id,
        seller_name: d.seller_name,
        item_type: d.item_type,
        amount: d.amount,
        price_per_unit: d.price_per_unit,
        status: d.status,
        created_at: d.created_at
    }));
};

export const createMarketOrder = async (order: Omit<MarketOrder, 'id' | 'status' | 'created_at'>) => {
    return await supabase.from('market_orders').insert({
        ...order,
        status: 'OPEN'
    });
};

export const fillMarketOrder = async (orderId: string, buyerId: string) => {
    // 简单的原子化更新模拟：将状态改为 COMPLETED
    // 在真实生产环境会使用 RPC (PostgreSQL Function) 来保证金币同步
    const { data, error } = await supabase
        .from('market_orders')
        .update({ status: 'COMPLETED' })
        .eq('id', orderId)
        .eq('status', 'OPEN')
        .select();

    return { success: !error && data && data.length > 0, order: data?.[0] };
};

export const cancelMarketOrder = async (orderId: string, sellerId: string) => {
    return await supabase
        .from('market_orders')
        .update({ status: 'CANCELLED' })
        .eq('id', orderId)
        .eq('seller_id', sellerId);
};

// --- PRESENCE & LOBBY ---

export const joinRoom = async (
    roomId: string, 
    player: { uid: string, nickname: string, avatarRef: number },
    onPresenceUpdate: (players: OnlinePlayer[]) => void,
    onGameEvent?: (event: any) => void,
    password?: string
): Promise<{ success: boolean, error?: string }> => {
    
    const exists = await checkRoomExists(roomId);
    if (!exists) return { success: false, error: "房间不存在" };

    const isAuth = await verifyRoomPassword(roomId, password);
    if (!isAuth) return { success: false, error: "密码错误" };

    const { error: playerError } = await supabase.from('players').upsert({
        uid: player.uid,
        room_code: roomId,
        nickname: player.nickname,
        avatar_ref: player.avatarRef,
        is_online: true,
        last_active: new Date().toISOString()
    });

    if (playerError) return { success: false, error: playerError.message };

    if (roomChannel) supabase.removeChannel(roomChannel);

    roomChannel = supabase.channel(`room:${roomId}`, {
        config: {
            presence: {
                key: player.uid,
            },
        },
    });

    roomChannel
        .on('presence', { event: 'sync' }, () => {
            const newState = roomChannel?.presenceState();
            if (newState) {
                const players: OnlinePlayer[] = [];
                Object.keys(newState).forEach(key => {
                    const presence = newState[key][0] as any; 
                    players.push({
                        uid: key,
                        nickname: presence.nickname || 'Unknown',
                        avatarRef: presence.avatarRef || 1,
                        isOnline: true,
                        lastActive: presence.lastActive || new Date().toISOString(),
                    });
                });
                onPresenceUpdate(players);
            }
        })
        .on('broadcast', { event: 'GAME_EVENT' }, (payload: any) => {
            if (onGameEvent) onGameEvent(payload.payload);
        })
        .on('broadcast', { event: 'CURSOR' }, (payload: any) => {
            if (onGameEvent) onGameEvent({ type: 'CURSOR', ...payload.payload });
        })
        .subscribe(async (status: string) => {
            if (status === 'SUBSCRIBED') {
                await roomChannel?.track({
                    nickname: player.nickname,
                    avatarRef: player.avatarRef,
                    lastActive: new Date().toISOString(),
                });
            }
        });

    return { success: true };
};

export const leaveRoom = async (roomId: string, playerId: string) => {
    if (roomChannel) {
        await roomChannel.unsubscribe();
        roomChannel = null;
    }
    if (gameSubscription) {
        await gameSubscription.unsubscribe();
        gameSubscription = null;
    }
    
    await supabase.from('players').update({ is_online: false }).eq('uid', playerId);
};

export const fetchInitialPlayers = async (roomId: string): Promise<OnlinePlayer[]> => {
    const { data } = await supabase.from('players').select('*').eq('room_code', roomId);
    if (!data) return [];
    
    return data.map((row: any) => ({
        uid: row.uid,
        nickname: row.nickname,
        avatarRef: row.avatar_ref,
        isOnline: row.is_online,
        lastActive: row.last_active
    }));
};

export const updateHeartbeat = async (roomId: string) => {
    if (roomChannel) {
        await roomChannel.track({
            ...roomChannel.presenceState()[Object.keys(roomChannel.presenceState())[0]]?.[0], 
            lastActive: new Date().toISOString()
        });
    }
};

export const broadcastCursor = async (roomId: string, x: number, y: number, uid: string) => {
    if (roomChannel) {
        await roomChannel.send({
            type: 'broadcast',
            event: 'CURSOR',
            payload: { uid, x, y }
        });
    }
};

export const uploadRoomConfig = async (roomId: string, config: MapConfig) => {
    await supabase.from('rooms').update({ global_config: config }).eq('room_code', roomId);
};

export const uploadEnvironment = async (roomId: string, env: EnvironmentState) => {
    await supabase.from('rooms').update({ environment_state: env }).eq('room_code', roomId);
};

export const broadcastGameEvent = async (roomId: string, type: string, payload: any) => {
    if (roomChannel) {
        await roomChannel.send({
            type: 'broadcast',
            event: 'GAME_EVENT',
            payload: { type, ...payload }
        });
    }
};

export const updateTurnState = async (roomId: string, turnState: TurnState) => {
    await supabase.from('rooms').update({ turn_state: turnState }).eq('room_code', roomId);
};

export const subscribeToGame = (
    roomId: string,
    onConfigUpdate: (config: MapConfig) => void,
    onCellUpdate: (cellData: any) => void,
    onTurnStateUpdate?: (turnState: TurnState) => void,
    onEnvironmentUpdate?: (env: EnvironmentState) => void
) => {
    if (gameSubscription) supabase.removeChannel(gameSubscription);

    gameSubscription = supabase.channel(`game_sync:${roomId}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `room_code=eq.${roomId}` }, (payload) => {
            if (payload.new.global_config) {
                onConfigUpdate(payload.new.global_config);
            }
            if (payload.new.turn_state && onTurnStateUpdate) {
                onTurnStateUpdate(payload.new.turn_state);
            }
            if (payload.new.environment_state && onEnvironmentUpdate) {
                onEnvironmentUpdate(payload.new.environment_state);
            }
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'world_cells', filter: `room_code=eq.${roomId}` }, (payload) => {
            if (payload.eventType !== 'DELETE') {
                onCellUpdate(payload.new);
            }
        })
        .subscribe();
};

const serializeCell = (cell: CellData) => {
    return {
        item: cell.item,
        growth: parseFloat(cell.growth.toFixed(2)),
        currentStage: cell.currentStage,
        soilState: cell.soilState,
        isWatered: cell.isWatered,
        readyToHarvest: cell.readyToHarvest,
        workerId: cell.workerId,
        constructionData: cell.constructionData,
        productReady: cell.productReady,
        fishingData: cell.fishingData,
        zoneId: cell.zoneId,
        collaborators: cell.collaborators || [], 
    };
};

export const syncCell = async (roomId: string, cell: CellData) => {
    const dbId = `${roomId}_${cell.x}_${cell.y}`;
    const { error } = await supabase.from('world_cells').upsert({
        id: dbId,
        room_code: roomId,
        x: cell.x,
        y: cell.y,
        type: cell.type,
        owner_id: cell.ownerId,
        data: serializeCell(cell),
        updated_at: new Date().toISOString()
    });

    if (error) console.error("Sync Cell Error:", error);
};
