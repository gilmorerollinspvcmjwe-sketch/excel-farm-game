
import React, { useState, useEffect } from 'react';
import { IconSheet } from '../Icons';
import { NetworkState, RoomListing } from '../../types';
import { ArrowLeft, Users, Plus, LogIn, Loader2, Copy, Check, ArrowRight, Lock, AlertCircle, Play, Globe, RotateCcw, RefreshCcw, Crown, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import * as NetworkSystem from '../../systems/networkSystem';

interface LobbyScreenProps {
    networkState: NetworkState;
    onCreateRoom: (nickname: string, roomName: string, password?: string) => Promise<{ success: boolean; message?: string }>;
    onJoinRoom: (roomId: string, nickname: string, password?: string) => Promise<{ success: boolean; message?: string }>;
    onBack: () => void;
    onStartGame: () => void;
    publicRooms?: RoomListing[]; // Legacy default prop
    fetchRooms?: () => Promise<void>;
    lastSession?: { roomId: string, roomName: string } | null;
    playerId?: string;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({ networkState, onCreateRoom, onJoinRoom, onBack, onStartGame, publicRooms = [], fetchRooms, lastSession, playerId }) => {
    const [nickname, setNickname] = useState('农场主' + Math.floor(Math.random()*1000));
    const [roomName, setRoomName] = useState('摸鱼大队 ' + Math.floor(Math.random()*100));
    const [roomCode, setRoomCode] = useState('');
    const [password, setPassword] = useState('');
    
    // TABBED INTERFACE: LIST | ID_INPUT | CREATE | MY_ROOMS
    const [activeTab, setActiveTab] = useState<'LIST' | 'ID' | 'CREATE' | 'MY_ROOMS'>('LIST');
    
    // Pagination & Data
    const [roomsList, setRoomsList] = useState<RoomListing[]>(publicRooms);
    const [page, setPage] = useState(0);
    const [limit] = useState(10);
    
    const [isCopied, setIsCopied] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    // Initial Fetch & Tab Switch Logic
    useEffect(() => {
        loadRooms();
    }, [activeTab, page]);

    const loadRooms = async () => {
        setIsLoading(true);
        try {
            let data: RoomListing[] = [];
            if (activeTab === 'LIST') {
                data = await NetworkSystem.fetchPublicRooms(page, limit);
            } else if (activeTab === 'MY_ROOMS' && playerId) {
                data = await NetworkSystem.fetchHostedRooms(playerId);
            }
            setRoomsList(data);
        } catch (e) {
            console.error("Failed to load rooms", e);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteRoom = async (roomId: string) => {
        if (!confirm("确定要删除这个房间吗？所有数据将丢失。")) return;
        setIsLoading(true);
        const res = await NetworkSystem.deleteRoom(roomId);
        if (res.success) {
            loadRooms(); // Refresh
        } else {
            setErrorMsg("删除失败");
        }
        setIsLoading(false);
    };

    const handleAction = async (action: () => Promise<{ success: boolean; message?: string }>, prefix: string) => {
        setIsLoading(true);
        setErrorMsg(null);
        try {
            const res = await action();
            if (!res.success) {
                setErrorMsg(res.message || `${prefix}失败`);
            }
        } catch (e: any) {
            setErrorMsg(e.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreate = () => {
        if (!roomName.trim()) { setErrorMsg("请输入房间名"); return; }
        handleAction(() => onCreateRoom(nickname, roomName, password), "创建");
    };

    const handleJoin = (code: string, pass?: string) => {
        if (!code.trim()) { setErrorMsg("请输入房间号"); return; }
        handleAction(() => onJoinRoom(code.toUpperCase(), nickname, pass), "加入");
    };

    const copyCode = () => {
        if(networkState.roomId) {
            navigator.clipboard.writeText(networkState.roomId);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }
    };

    // Connected View (Inside Lobby)
    if (networkState.isConnected && networkState.roomId) {
        return (
            <div className="flex h-screen w-screen bg-[#f3f2f1] items-center justify-center font-sans">
                <div className="bg-white shadow-xl w-[600px] flex flex-col border border-gray-300 rounded-lg overflow-hidden animate-in fade-in zoom-in-95">
                    <div className="bg-[#217346] py-3 px-6 text-white font-bold flex justify-between items-center">
                        <span className="flex items-center gap-2 text-sm"><IconSheet /> {networkState.roomName || "联机大厅"}</span>
                        <div className="flex items-center gap-2 bg-white/20 px-2 py-1 rounded text-xs font-mono">
                            房间号: {networkState.roomId}
                            <button onClick={copyCode} className="hover:text-yellow-300 transition-colors">
                                {isCopied ? <Check size={14}/> : <Copy size={14}/>}
                            </button>
                        </div>
                    </div>
                    
                    <div className="p-8">
                        <div className="mb-6">
                            <h2 className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-2 border-b border-gray-100 pb-2">
                                <Users size={16}/> 在线玩家 ({networkState.activePlayers.length})
                            </h2>
                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-2 h-[200px] overflow-y-auto custom-scrollbar">
                                {networkState.activePlayers.map(p => (
                                    <div key={p.uid} className="flex items-center gap-3 p-2 border-b border-gray-100 last:border-0 bg-white rounded mb-1 shadow-sm">
                                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold border border-blue-200 text-xs">
                                            {p.nickname[0]}
                                        </div>
                                        <div className="flex-1">
                                            <div className="font-bold text-xs text-gray-800 flex items-center gap-2">
                                                {p.nickname}
                                                {p.uid === networkState.activePlayers[0]?.uid && <span className="bg-yellow-100 text-yellow-700 text-[10px] px-1 rounded border border-yellow-200">房主</span>}
                                            </div>
                                            <div className="text-[10px] text-green-600 flex items-center gap-1">
                                                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div> 在线
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex gap-4">
                            <button onClick={onBack} className="flex-1 py-3 border border-gray-300 text-gray-600 rounded font-bold hover:bg-gray-50 transition-colors text-xs">
                                离开房间
                            </button>
                            {networkState.isHost ? (
                                <button onClick={onStartGame} className="flex-[2] py-3 bg-[#217346] text-white rounded font-bold hover:bg-[#1a5c38] shadow-md flex items-center justify-center gap-2 text-xs">
                                    配置世界并开始 <ArrowRight size={14}/>
                                </button>
                            ) : (
                                <div className="flex-[2] py-3 bg-gray-100 text-gray-500 rounded font-bold border border-gray-200 flex items-center justify-center gap-2 cursor-wait text-xs">
                                    <Loader2 size={14} className="animate-spin"/> 等待房主开始...
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Server Browser / Main Menu
    return (
        <div className="flex h-screen w-screen bg-[#f3f2f1] items-center justify-center font-sans">
            <div className="bg-white shadow-xl w-[700px] h-[550px] flex flex-col border border-gray-300 rounded-lg overflow-hidden relative">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
                    <button onClick={onBack} className="text-gray-500 hover:bg-gray-200 p-2 rounded transition-colors"><ArrowLeft size={20}/></button>
                    <div className="flex flex-col items-center">
                        <div className="flex items-center gap-2 font-bold text-gray-800"><Globe size={18} className="text-blue-600"/> 多人联机大厅</div>
                        <div className="text-[10px] text-gray-400">选择房间或创建一个新的</div>
                    </div>
                    <div className="w-10"></div>
                </div>

                <div className="flex flex-1 overflow-hidden">
                    {/* Sidebar Tabs */}
                    <div className="w-[160px] bg-gray-100 border-r border-gray-200 flex flex-col p-2 space-y-2">
                        <button 
                            onClick={() => { setActiveTab('LIST'); setPage(0); }} 
                            className={`p-2 rounded text-xs font-bold text-left flex items-center gap-2 ${activeTab === 'LIST' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:bg-gray-200'}`}
                        >
                            <Users size={14}/> 公开房间列表
                        </button>
                        
                        <button 
                            onClick={() => { setActiveTab('MY_ROOMS'); setPage(0); }} 
                            className={`p-2 rounded text-xs font-bold text-left flex items-center gap-2 ${activeTab === 'MY_ROOMS' ? 'bg-amber-50 shadow text-amber-600 border border-amber-200' : 'text-gray-500 hover:bg-gray-200'}`}
                        >
                            <Crown size={14} className={activeTab === 'MY_ROOMS' ? 'fill-amber-600' : ''}/> 我的产业
                        </button>

                        <button 
                            onClick={() => setActiveTab('ID')} 
                            className={`p-2 rounded text-xs font-bold text-left flex items-center gap-2 ${activeTab === 'ID' ? 'bg-white shadow text-purple-600' : 'text-gray-500 hover:bg-gray-200'}`}
                        >
                            <LogIn size={14}/> 通过ID加入
                        </button>
                        <button 
                            onClick={() => setActiveTab('CREATE')} 
                            className={`p-2 rounded text-xs font-bold text-left flex items-center gap-2 ${activeTab === 'CREATE' ? 'bg-white shadow text-green-600' : 'text-gray-500 hover:bg-gray-200'}`}
                        >
                            <Plus size={14}/> 创建新房间
                        </button>

                        <div className="flex-1"></div>
                        
                        {/* Nickname Config */}
                        <div className="p-2 bg-white rounded border border-gray-200">
                            <label className="text-[9px] font-bold text-gray-400 uppercase mb-1 block">你的昵称</label>
                            <input 
                                type="text" 
                                value={nickname}
                                onChange={(e) => setNickname(e.target.value)}
                                className="w-full text-xs p-1 border-b border-gray-300 outline-none focus:border-blue-500"
                            />
                        </div>
                    </div>

                    {/* Main Content Area */}
                    <div className="flex-1 bg-white p-6 relative flex flex-col">
                        {errorMsg && (
                            <div className="absolute top-4 left-6 right-6 z-10 bg-red-50 text-red-600 p-2 rounded text-xs flex items-center gap-2 border border-red-200 animate-in slide-in-from-top-2">
                                <AlertCircle size={14}/> {errorMsg}
                                <button onClick={() => setErrorMsg(null)} className="ml-auto"><Lock size={12}/></button>
                            </div>
                        )}

                        {/* Rejoin Banner */}
                        {lastSession && activeTab === 'LIST' && (
                            <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg flex items-center justify-between mb-4 animate-in fade-in">
                                <div>
                                    <div className="text-xs font-bold text-blue-800 flex items-center gap-2">
                                        <RotateCcw size={14}/> 发现上一次的游戏会话
                                    </div>
                                    <div className="text-[10px] text-blue-600 mt-0.5">{lastSession.roomName} ({lastSession.roomId})</div>
                                </div>
                                <button 
                                    onClick={() => handleJoin(lastSession.roomId)}
                                    className="px-3 py-1.5 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-700 transition-colors flex items-center gap-1"
                                >
                                    {isLoading ? <Loader2 size={12} className="animate-spin"/> : "重新加入"}
                                </button>
                            </div>
                        )}

                        {/* --- LIST VIEWS (PUBLIC or MY_ROOMS) --- */}
                        {(activeTab === 'LIST' || activeTab === 'MY_ROOMS') && (
                            <div className="flex flex-col h-full">
                                <div className="flex justify-between items-center mb-2">
                                    <h3 className="font-bold text-gray-700 text-sm flex items-center gap-2">
                                        {activeTab === 'LIST' ? '在线房间' : '我的房间列表'}
                                        {isLoading && <Loader2 size={12} className="animate-spin text-gray-400"/>}
                                    </h3>
                                    <button onClick={loadRooms} className="p-1 hover:bg-gray-100 rounded text-gray-500"><RefreshCcw size={14}/></button>
                                </div>
                                <div className="flex-1 border border-gray-200 rounded-lg overflow-hidden bg-gray-50 flex flex-col">
                                    <div className="grid grid-cols-4 bg-gray-100 p-2 text-[10px] font-bold text-gray-500 uppercase border-b border-gray-200">
                                        <div className="col-span-2">房间名称</div>
                                        <div>{activeTab === 'LIST' ? '房主ID' : '创建时间'}</div>
                                        <div className="text-right">操作</div>
                                    </div>
                                    <div className="overflow-y-auto flex-1 custom-scrollbar">
                                        {roomsList.length > 0 ? (
                                            roomsList.map(room => (
                                                <div key={room.room_code} className="grid grid-cols-4 p-2 text-xs border-b border-gray-200 items-center hover:bg-white transition-colors group">
                                                    <div className="col-span-2 font-bold text-gray-700">
                                                        {room.room_name}
                                                        {room.host_id === playerId && <span className="ml-2 text-[9px] bg-amber-100 text-amber-700 px-1 rounded border border-amber-200">我</span>}
                                                    </div>
                                                    <div className="text-gray-500 truncate text-[10px] font-mono">
                                                        {activeTab === 'LIST' 
                                                            ? room.host_id.substring(0,6) + '...'
                                                            : new Date(room.created_at).toLocaleDateString()
                                                        }
                                                    </div>
                                                    <div className="text-right flex justify-end gap-2">
                                                        <button 
                                                            onClick={() => handleJoin(room.room_code)}
                                                            className="px-2 py-1 bg-white border border-gray-300 rounded text-[10px] font-bold hover:bg-green-50 hover:text-green-600 hover:border-green-200 transition-colors"
                                                        >
                                                            进入
                                                        </button>
                                                        {activeTab === 'MY_ROOMS' && (
                                                            <button 
                                                                onClick={() => handleDeleteRoom(room.room_code)}
                                                                className="px-2 py-1 bg-white border border-gray-300 rounded text-[10px] font-bold hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
                                                                title="删除房间"
                                                            >
                                                                <Trash2 size={12}/>
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="p-10 text-center text-gray-400 italic text-xs">
                                                {activeTab === 'LIST' ? "暂无公开房间" : "你还没有创建过任何房间"}
                                            </div>
                                        )}
                                    </div>
                                    
                                    {/* Pagination Controls */}
                                    <div className="p-2 border-t border-gray-200 bg-gray-50 flex justify-between items-center text-xs">
                                        <button 
                                            onClick={() => setPage(Math.max(0, page - 1))}
                                            disabled={page === 0}
                                            className="p-1 rounded hover:bg-gray-200 disabled:opacity-30"
                                        >
                                            <ChevronLeft size={16}/>
                                        </button>
                                        <span className="font-mono text-gray-500">Page {page + 1}</span>
                                        <button 
                                            onClick={() => setPage(page + 1)}
                                            disabled={roomsList.length < limit}
                                            className="p-1 rounded hover:bg-gray-200 disabled:opacity-30"
                                        >
                                            <ChevronRight size={16}/>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* --- ID JOIN --- */}
                        {activeTab === 'ID' && (
                            <div className="flex flex-col justify-center h-full max-w-xs mx-auto animate-in fade-in slide-in-from-right-4">
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">房间代码</label>
                                <input 
                                    type="text" 
                                    placeholder="例如: ABC123"
                                    value={roomCode}
                                    onChange={(e) => setRoomCode(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleJoin(roomCode, password)}
                                    className="w-full p-3 border border-gray-300 rounded focus:border-blue-500 outline-none font-mono uppercase text-lg tracking-widest text-center mb-4"
                                    maxLength={6}
                                    autoFocus
                                />
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">房间密码 (可选)</label>
                                <input 
                                    type="password" 
                                    placeholder="输入密码"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded focus:border-blue-500 outline-none mb-6 text-sm"
                                />
                                <button 
                                    onClick={() => handleJoin(roomCode, password)} 
                                    disabled={isLoading || !roomCode}
                                    className="w-full py-2 bg-blue-600 text-white rounded font-bold hover:bg-blue-700 shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {isLoading ? <Loader2 size={16} className="animate-spin"/> : <LogIn size={16}/>}
                                    立即加入
                                </button>
                            </div>
                        )}

                        {/* --- CREATE --- */}
                        {activeTab === 'CREATE' && (
                            <div className="flex flex-col justify-center h-full max-w-xs mx-auto animate-in fade-in slide-in-from-right-4">
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">房间名称</label>
                                <input 
                                    type="text" 
                                    placeholder="给你的农场起个名"
                                    value={roomName}
                                    onChange={(e) => setRoomName(e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded focus:border-green-500 outline-none mb-4 text-sm font-bold"
                                    autoFocus
                                />
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">设置密码 (可选)</label>
                                <input 
                                    type="password" 
                                    placeholder="留空则无密码"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded focus:border-green-500 outline-none mb-6 text-sm"
                                />
                                <button 
                                    onClick={handleCreate} 
                                    disabled={isLoading || !roomName}
                                    className="w-full py-2 bg-[#217346] text-white rounded font-bold hover:bg-[#1a5c38] shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {isLoading ? <Loader2 size={16} className="animate-spin"/> : <Play size={16}/>}
                                    创建房间
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
