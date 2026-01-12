
import React, { useState, useEffect } from 'react';
import { IconSheet } from '../Icons';
import { NetworkState } from '../../types';
import { ArrowLeft, Users, Plus, LogIn, Loader2, Copy, Check, ArrowRight, Lock, AlertCircle, Play } from 'lucide-react';

interface LobbyScreenProps {
    networkState: NetworkState;
    onCreateRoom: (nickname: string, password?: string) => Promise<{ success: boolean; message?: string }>;
    onJoinRoom: (roomId: string, nickname: string, password?: string) => Promise<{ success: boolean; message?: string }>;
    onBack: () => void;
    onStartGame: () => void; // Host only triggers map setup
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({ networkState, onCreateRoom, onJoinRoom, onBack, onStartGame }) => {
    const [nickname, setNickname] = useState('农场主' + Math.floor(Math.random()*1000));
    const [roomCode, setRoomCode] = useState('');
    const [password, setPassword] = useState('');
    
    // Split modes: MENU -> CREATE_INPUT or JOIN_INPUT -> WAITING
    const [mode, setMode] = useState<'MENU' | 'CREATE_INPUT' | 'JOIN_INPUT' | 'WAITING'>('MENU');
    
    const [isCopied, setIsCopied] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Timeout Ref
    const timeoutRef = React.useRef<any>(null);

    const clearTimeoutLock = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
    };

    const handleWithTimeout = async (action: () => Promise<{ success: boolean; message?: string }>, errorPrefix: string) => {
        setErrorMsg(null);
        const prevMode = mode;
        setMode('WAITING');
        clearTimeoutLock();

        // Safety Timeout: If network hangs for 15s, force reset
        timeoutRef.current = setTimeout(() => {
            setMode(prevMode); // Go back to input
            setErrorMsg("请求超时。请检查网络连接或 Supabase 配置。");
        }, 15000);

        try {
            const res = await action();
            clearTimeoutLock();
            
            if (!res.success) {
                setMode(prevMode); // Revert on failure
                setErrorMsg(res.message || `${errorPrefix}失败，未知错误。`);
            }
        } catch (e: any) {
            clearTimeoutLock();
            console.error(e);
            setMode('MENU');
            setErrorMsg(`发生异常: ${e.message || e}`);
        }
    };

    const handleCreate = () => handleWithTimeout(() => onCreateRoom(nickname, password), "创建房间");
    const handleJoin = () => {
        if(!roomCode.trim()) return;
        handleWithTimeout(() => onJoinRoom(roomCode.toUpperCase(), nickname, password), "加入房间");
    };

    const copyCode = () => {
        if(networkState.roomId) {
            navigator.clipboard.writeText(networkState.roomId);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }
    };

    useEffect(() => {
        return () => clearTimeoutLock();
    }, []);

    // Connected View (Lobby Room)
    if (networkState.isConnected && networkState.roomId) {
        return (
            <div className="flex h-screen w-screen bg-[#f3f2f1] items-center justify-center font-sans">
                <div className="bg-white shadow-xl w-[600px] flex flex-col border border-gray-300 rounded-lg overflow-hidden">
                    <div className="bg-[#217346] py-3 px-6 text-white font-bold flex justify-between items-center">
                        <span className="flex items-center gap-2"><IconSheet /> 联机大厅</span>
                        <div className="flex items-center gap-2 bg-white/20 px-2 py-1 rounded text-xs font-mono">
                            房间号: {networkState.roomId}
                            <button onClick={copyCode} className="hover:text-yellow-300 transition-colors">
                                {isCopied ? <Check size={14}/> : <Copy size={14}/>}
                            </button>
                        </div>
                    </div>
                    
                    <div className="p-8">
                        <div className="mb-6">
                            <h2 className="text-lg font-bold text-gray-700 mb-2 flex items-center gap-2">
                                <Users size={20}/> 在线玩家 ({networkState.activePlayers.length})
                            </h2>
                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 h-[200px] overflow-y-auto">
                                {networkState.activePlayers.map(p => (
                                    <div key={p.uid} className="flex items-center gap-3 p-2 border-b border-gray-100 last:border-0">
                                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold border border-blue-200">
                                            {p.nickname[0]}
                                        </div>
                                        <div className="flex-1">
                                            <div className="font-bold text-sm text-gray-800 flex items-center gap-2">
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
                            <button onClick={onBack} className="flex-1 py-3 border border-gray-300 text-gray-600 rounded font-bold hover:bg-gray-50 transition-colors">
                                离开房间
                            </button>
                            {networkState.isHost ? (
                                <button onClick={onStartGame} className="flex-[2] py-3 bg-[#217346] text-white rounded font-bold hover:bg-[#1a5c38] shadow-md flex items-center justify-center gap-2">
                                    配置世界并开始 <ArrowRight size={16}/>
                                </button>
                            ) : (
                                <div className="flex-[2] py-3 bg-gray-100 text-gray-500 rounded font-bold border border-gray-200 flex items-center justify-center gap-2 cursor-wait">
                                    <Loader2 size={16} className="animate-spin"/> 等待房主开始...
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Initial Menu / Input Forms
    return (
        <div className="flex h-screen w-screen bg-[#f3f2f1] items-center justify-center font-sans">
            <div className="bg-white shadow-xl w-[400px] flex flex-col border border-gray-300 rounded-lg overflow-hidden relative">
                {mode !== 'WAITING' && (
                    <button onClick={mode === 'MENU' ? onBack : () => setMode('MENU')} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
                        <ArrowLeft size={20}/>
                    </button>
                )}
                
                <div className="p-8">
                    <div className="flex flex-col items-center mb-8">
                        <div className="p-3 bg-green-100 rounded-full text-green-700 mb-3">
                            <Users size={32}/>
                        </div>
                        <h1 className="text-xl font-bold text-gray-800">多人联机模式</h1>
                        <p className="text-xs text-gray-500 mt-1">建立连接，共同经营</p>
                    </div>

                    <div className="space-y-4">
                        {errorMsg && (
                            <div className="bg-red-50 text-red-600 p-3 rounded text-xs flex items-start gap-2 border border-red-200 break-words">
                                <AlertCircle size={14} className="flex-shrink-0 mt-0.5"/>
                                <div className="flex-1">{errorMsg}</div>
                            </div>
                        )}

                        {/* Nickname is always required */}
                        {mode !== 'WAITING' && (
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">你的昵称</label>
                                <input 
                                    type="text" 
                                    value={nickname}
                                    onChange={(e) => setNickname(e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded focus:border-green-500 outline-none"
                                />
                            </div>
                        )}

                        {/* --- MENU MODE --- */}
                        {mode === 'MENU' && (
                            <div className="grid grid-cols-2 gap-3 mt-6 animate-in fade-in">
                                <button onClick={() => setMode('CREATE_INPUT')} className="py-4 border border-green-200 bg-green-50 text-green-800 rounded-lg hover:bg-green-100 transition-colors flex flex-col items-center gap-2 group">
                                    <Plus size={24} className="group-hover:scale-110 transition-transform"/>
                                    <span className="font-bold text-sm">创建新房间</span>
                                </button>
                                <button onClick={() => setMode('JOIN_INPUT')} className="py-4 border border-blue-200 bg-blue-50 text-blue-800 rounded-lg hover:bg-blue-100 transition-colors flex flex-col items-center gap-2 group">
                                    <LogIn size={24} className="group-hover:scale-110 transition-transform"/>
                                    <span className="font-bold text-sm">加入房间</span>
                                </button>
                            </div>
                        )}

                        {/* --- CREATE INPUT MODE --- */}
                        {mode === 'CREATE_INPUT' && (
                            <div className="mt-4 animate-in slide-in-from-right-4 fade-in">
                                <div className="text-xs text-gray-500 mb-4 bg-gray-50 p-2 rounded border border-gray-100">
                                    创建房间后，系统会自动生成一个6位代码。你可以将代码发给朋友。
                                </div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1 flex items-center gap-1">
                                    <Lock size={12}/> 设置房间密码 (可选)
                                </label>
                                <input 
                                    type="password" 
                                    placeholder="留空则无密码"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                                    className="w-full p-2 border border-gray-300 rounded focus:border-green-500 outline-none mb-4"
                                />
                                <button onClick={handleCreate} className="w-full py-2 bg-green-600 text-white rounded font-bold hover:bg-green-700 shadow-sm flex items-center justify-center gap-2">
                                    <Play size={16}/> 立即创建
                                </button>
                            </div>
                        )}

                        {/* --- JOIN INPUT MODE --- */}
                        {mode === 'JOIN_INPUT' && (
                            <div className="mt-4 animate-in slide-in-from-right-4 fade-in">
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">房间代码</label>
                                <input 
                                    type="text" 
                                    placeholder="例如: ABC123"
                                    value={roomCode}
                                    onChange={(e) => setRoomCode(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && roomCode && handleJoin()}
                                    className="w-full p-2 border border-gray-300 rounded focus:border-blue-500 outline-none font-mono uppercase mb-3 text-lg tracking-widest"
                                    maxLength={6}
                                />
                                
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1 flex items-center gap-1">
                                    <Lock size={12}/> 房间密码 (若有)
                                </label>
                                <input 
                                    type="password" 
                                    placeholder="输入密码"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && roomCode && handleJoin()}
                                    className="w-full p-2 border border-gray-300 rounded focus:border-blue-500 outline-none mb-4"
                                />

                                <button onClick={handleJoin} className="w-full py-2 bg-blue-600 text-white rounded font-bold hover:bg-blue-700 shadow-sm flex items-center justify-center gap-2">
                                    <LogIn size={16}/> 加入房间
                                </button>
                            </div>
                        )}

                        {/* --- WAITING MODE --- */}
                        {mode === 'WAITING' && (
                            <div className="mt-6 flex flex-col items-center text-gray-500 py-4">
                                <Loader2 size={32} className="animate-spin text-green-600 mb-2"/>
                                <span className="text-sm">正在连接服务器...</span>
                                <div className="text-xs text-gray-400 mt-2">请确保您的 Supabase Key 正确且 RLS 已配置。</div>
                                <button onClick={() => setMode('MENU')} className="text-xs text-red-400 mt-4 underline">取消</button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
