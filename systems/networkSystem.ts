
import { supabase } from '../services/supabaseClient';
import { NetworkState, OnlinePlayer, MapConfig, CellData, EnvironmentState, TurnState, MarketOrder, RoomListing, WorkerData, EffectEvent } from '../types';

let roomChannel: any = null;
let isChannelReady = false; 
let gameSubscription: any = null;
let marketSubscription: any = null;

export const initialNetworkState: NetworkState = {
    isConnected: false,
    roomId: null,
    roomName: null,
    hostId: null,
    isHost: false,
    activePlayers: [],
    lastSyncTime: null,
    turnState: { votes: [], forceTimerStart: null, strikes: {}, turnNumber: 1 }
};

const generateRoomCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
};

export const createRoom = async (hostId: string, name: string, password?: string): Promise<{ success: boolean, roomId?: string, error?: string }> => {
    const roomId = generateRoomCode();
    
    const { error } = await supabase.from('rooms').insert({
        room_code: roomId,
        room_name: name || "未命名房间", 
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

export const fetchPublicRooms = async (page: number = 0, limit: number = 20): Promise<RoomListing[]> => {
    const from = page * limit;
    const to = from + limit - 1;
    
    const { data, error } = await supabase
        .from('rooms')
        .select('room_code, room_name, host_id, created_at')
        .order('created_at', { ascending: false })
        .range(from, to);

    if (error) return [];
    
    return data.map((r: any) => ({
        room_code: r.room_code,
        room_name: r.room_name || `Room ${r.room_code}`,
        host_id: r.host_id,
        created_at: r.created_at
    }));
};

export const fetchHostedRooms = async (userId: string): Promise<RoomListing[]> => {
    const { data, error } = await supabase
        .from('rooms')
        .select('room_code, room_name, host_id, created_at')
        .eq('host_id', userId)
        .order('created_at', { ascending: false });

    if (error || !data) return [];
    
    return data.map((r: any) => ({
        room_code: r.room_code,
        room_name: r.room_name || `Room ${r.room_code}`,
        host_id: r.host_id,
        created_at: r.created_at
    }));
};

export const deleteRoom = async (roomId: string) => {
    const { error } = await supabase.from('rooms').delete().eq('room_code', roomId);
    return { success: !error, error };
};

export const checkRoomExists = async (roomId: string): Promise<{exists: boolean, name?: string, hostId?: string}> => {
    const { data, error } = await supabase.from('rooms').select('room_name, host_id').eq('room_code', roomId).single();
    if (error || !data) return { exists: false };
    return { exists: true, name: data.room_name, hostId: data.host_id };
};

export const fetchRoomConfig = async (roomId: string): Promise<MapConfig | null> => {
    const { data, error } = await supabase.from('rooms').select('global_config').eq('room_code', roomId).single();
    if (error || !data) return null;
    return data.global_config as MapConfig;
};

export const fetchWorldCells = async (roomId: string): Promise<any[]> => {
    const { data, error } = await supabase.from('world_cells').select('*').eq('room_code', roomId);
    if (error || !data) return [];
    return data;
};

export const claimHost = async (roomId: string, newHostId: string) => {
    const { error } = await supabase.from('rooms').update({ host_id: newHostId }).eq('room_code', roomId);
    return { success: !error, error };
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
    return data;
};

export const fetchUserOrders = async (roomId: string, userId: string): Promise<MarketOrder[]> => {
    const { data, error } = await supabase
        .from('market_orders')
        .select('*')
        .eq('room_code', roomId)
        .eq('seller_id', userId)
        .order('created_at', { ascending: false });

    if (error) return [];
    return data;
};

export const claimSellerFunds = async (roomId: string, userId: string): Promise<number> => {
    const { data, error } = await supabase
        .from('market_orders')
        .select('*')
        .eq('room_code', roomId)
        .eq('seller_id', userId)
        .eq('status', 'COMPLETED')
        .eq('funds_claimed', false); 

    if (error || !data || data.length === 0) return 0;

    let total = 0;
    const idsToUpdate: string[] = [];

    data.forEach((o: MarketOrder) => {
        total += o.amount * o.price_per_unit;
        idsToUpdate.push(o.id);
    });

    if (idsToUpdate.length > 0) {
        await supabase
            .from('market_orders')
            .update({ funds_claimed: true })
            .in('id', idsToUpdate);
    }

    return total;
};

export const createMarketOrder = async (order: Omit<MarketOrder, 'id' | 'status' | 'created_at'>) => {
    return await supabase.from('market_orders').insert({
        ...order,
        status: 'OPEN',
        funds_claimed: false
    });
};

export const fillMarketOrder = async (orderId: string, buyerId: string) => {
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

export const subscribeToMarket = (roomId: string, onUpdate: () => void) => {
    if (marketSubscription) supabase.removeChannel(marketSubscription);

    marketSubscription = supabase.channel(`market:${roomId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'market_orders', filter: `room_code=eq.${roomId}` }, () => {
            onUpdate();
        })
        .subscribe();
};

export const unsubscribeMarket = () => {
    if (marketSubscription) {
        supabase.removeChannel(marketSubscription);
        marketSubscription = null;
    }
}

// --- WORKER SYNC ---

export const syncWorker = async (roomId: string, worker: WorkerData, ownerId: string) => {
    const { error } = await supabase.from('room_workers').upsert({
        id: worker.id,
        room_code: roomId,
        owner_id: ownerId,
        data: worker,
        updated_at: new Date().toISOString()
    });
    if (error) console.error("Worker Sync Failed:", error);
};

export const deleteWorker = async (roomId: string, workerId: string) => {
    await supabase.from('room_workers').delete().eq('room_code', roomId).eq('id', workerId);
};

export const fetchWorkers = async (roomId: string): Promise<WorkerData[]> => {
    const { data, error } = await supabase.from('room_workers').select('data').eq('room_code', roomId);
    if (error || !data) return [];
    return data.map((row: any) => row.data as WorkerData);
};

// --- REALTIME BROADCAST ---

export const broadcastEffect = async (roomId: string, effect: EffectEvent) => {
    if (roomChannel && isChannelReady) {
        await roomChannel.send({
            type: 'broadcast',
            event: 'EFFECT',
            payload: effect
        });
    }
};

export const joinRoom = async (
    roomId: string, 
    player: { uid: string, nickname: string, avatarRef: number },
    onPresenceUpdate: (players: OnlinePlayer[]) => void,
    onGameEvent?: (event: { opCode: string, data: any }) => void, 
    password?: string
): Promise<{ success: boolean, error?: string, roomName?: string, hostId?: string }> => {
    
    const { exists, name, hostId } = await checkRoomExists(roomId);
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
    isChannelReady = false; 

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
            if (onGameEvent) onGameEvent({ opCode: 'GAME_EVENT', data: payload.payload });
        })
        .on('broadcast', { event: 'CURSOR' }, (payload: any) => {
            if (onGameEvent) onGameEvent({ opCode: 'CURSOR', data: payload.payload });
        })
        .on('broadcast', { event: 'EFFECT' }, (payload: any) => {
            if (onGameEvent) onGameEvent({ opCode: 'EFFECT', data: payload.payload });
        })
        .subscribe(async (status: string) => {
            if (status === 'SUBSCRIBED') {
                isChannelReady = true; 
                await roomChannel?.track({
                    nickname: player.nickname,
                    avatarRef: player.avatarRef,
                    lastActive: new Date().toISOString(),
                });
            } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
                isChannelReady = false;
            }
        });

    return { success: true, roomName: name, hostId };
};

export const leaveRoom = async (roomId: string, playerId: string) => {
    isChannelReady = false;
    if (roomChannel) {
        await roomChannel.unsubscribe();
        roomChannel = null;
    }
    if (gameSubscription) {
        await gameSubscription.unsubscribe();
        gameSubscription = null;
    }
    unsubscribeMarket();
    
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
    if (roomChannel && isChannelReady) {
        const presence = roomChannel.presenceState()[Object.keys(roomChannel.presenceState())[0]]?.[0];
        if (presence) {
            await roomChannel.track({
                ...presence,
                lastActive: new Date().toISOString()
            });
        }
    }
};

export const broadcastCursor = async (roomId: string, x: number, y: number, uid: string) => {
    if (roomChannel && isChannelReady) {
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
    if (roomChannel && isChannelReady) {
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
    onEnvironmentUpdate?: (env: EnvironmentState) => void,
    onHostUpdate?: (newHostId: string) => void,
    onWorkerUpdate?: (worker: WorkerData) => void, 
    onWorkerDelete?: (workerId: string) => void    
) => {
    if (gameSubscription) supabase.removeChannel(gameSubscription);

    gameSubscription = supabase.channel(`game_sync:${roomId}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `room_code=eq.${roomId}` }, (payload) => {
            if (payload.new.global_config) onConfigUpdate(payload.new.global_config);
            if (payload.new.turn_state && onTurnStateUpdate) onTurnStateUpdate(payload.new.turn_state);
            if (payload.new.environment_state && onEnvironmentUpdate) onEnvironmentUpdate(payload.new.environment_state);
            if (payload.new.host_id && onHostUpdate) onHostUpdate(payload.new.host_id);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'world_cells', filter: `room_code=eq.${roomId}` }, (payload) => {
            if (payload.eventType !== 'DELETE') onCellUpdate(payload.new);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'room_workers', filter: `room_code=eq.${roomId}` }, (payload) => {
            if (payload.eventType === 'DELETE') {
                if (onWorkerDelete) onWorkerDelete(payload.old.id);
            } else {
                if (onWorkerUpdate && payload.new.data) onWorkerUpdate(payload.new.data);
            }
        })
        .subscribe();
};

const serializeCell = (cell: CellData) => {
    // IMPORTANT: This whitelist must contain ALL dynamic fields that need to be saved to DB.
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
        fertilizerTurns: cell.fertilizerTurns,
        happiness: cell.happiness,
        fedToday: cell.fedToday,
        manureCount: cell.manureCount,
        // New Features Persistence
        residentIds: cell.residentIds || [],  // Fixes House Assignment
        workerIds: cell.workerIds || [],      // Fixes Multiplayer Collab
        level: cell.level || 1,               // Fixes Building Upgrade
        animalState: cell.animalState,        // Fixes Animal Age/Name
        processingData: cell.processingData,  // Fixes Kitchen/Smithy
        dungeonId: cell.dungeonId,            // Fixes Dungeon Discovery
        preferredSeed: cell.preferredSeed,    // Fixes Automation Config
        mergeData: cell.mergeData,            // Fixes Merged Buildings
        resourceAmount: cell.resourceAmount,  // Fixes Mining
        resourceValue: cell.resourceValue,    
        hazardType: cell.hazardType,
        hazardDurability: cell.hazardDurability,
        roadLevel: cell.roadLevel,            // Persist Roads
        infrastructureTask: cell.infrastructureTask // NEW: Persist pending roads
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
