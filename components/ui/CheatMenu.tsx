
import React, { useState, useMemo } from 'react';
import { GameState, ItemType, WeatherType } from '../../types';
import { ITEMS } from '../../data/items';
import { X, Search, Zap, Coins, Package, Database, Terminal, Shield, Plus, Layers, Users, Cpu, Sun, CloudRain, Snowflake, Wind, Flame, Calendar, Cloud } from 'lucide-react';
import { DynamicIcon } from '../Icons';
import { getWeatherName } from '../../systems/environmentSystem';

interface CheatMenuProps {
    state: GameState;
    onClose: () => void;
    onAddItem: (itemId: string, amount: number) => void;
    onAddResource: (type: 'GOLD' | 'WOOD' | 'POP', amount: number) => void;
    onToggleInfiniteStamina: () => void;
    onRevealMap: () => void; 
    onUnlockAllTech: () => void; // New Prop
    onSetDay: (day: number) => void; // New Prop
    onSetWeather: (weather: WeatherType) => void; // New Prop
}

export const CheatMenu: React.FC<CheatMenuProps> = ({ state, onClose, onAddItem, onAddResource, onToggleInfiniteStamina, onRevealMap, onUnlockAllTech, onSetDay, onSetWeather }) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [addAmount, setAddAmount] = useState(1);
    const [targetDay, setTargetDay] = useState(state.day + 1);
    
    // Filter Items
    const filteredItems = useMemo(() => {
        return Object.values(ITEMS).filter(item => {
            return item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                   item.type.toLowerCase().includes(searchTerm.toLowerCase());
        }).sort((a, b) => a.category.localeCompare(b.category));
    }, [searchTerm]);

    const weatherOptions = [
        { type: WeatherType.SUNNY, label: '晴朗', icon: <Sun size={14} className="text-yellow-500"/> },
        { type: WeatherType.CLOUDY, label: '多云', icon: <Cloud size={14} className="text-gray-400"/> },
        { type: WeatherType.RAIN, label: '雨天', icon: <CloudRain size={14} className="text-blue-500"/> },
        { type: WeatherType.SNOW, label: '雪天', icon: <Snowflake size={14} className="text-blue-300"/> },
        { type: WeatherType.DROUGHT, label: '干旱', icon: <Sun size={14} className="text-orange-500"/> },
        { type: WeatherType.HEAT_WAVE, label: '热浪', icon: <Flame size={14} className="text-red-500"/> },
        { type: WeatherType.COLD_WAVE, label: '寒潮', icon: <Wind size={14} className="text-cyan-300"/> },
    ];

    return (
        <div className="fixed inset-0 z-[99999] bg-black/90 font-mono text-green-500 flex items-center justify-center animate-in fade-in duration-200">
            <div className="w-[900px] h-[700px] border border-green-800 bg-black rounded-lg shadow-[0_0_50px_rgba(0,255,0,0.2)] flex flex-col overflow-hidden relative">
                
                {/* Header */}
                <div className="h-12 border-b border-green-800 flex items-center justify-between px-4 bg-green-900/10">
                    <div className="flex items-center gap-3">
                        <Terminal size={20}/>
                        <span className="font-bold tracking-widest uppercase">管理员控制台 // ADMIN_MODE</span>
                    </div>
                    <button onClick={onClose} className="hover:text-white hover:bg-red-900/50 p-1 rounded"><X size={20}/></button>
                </div>

                <div className="flex flex-1 overflow-hidden">
                    {/* Sidebar Actions */}
                    <div className="w-64 border-r border-green-900/50 p-4 space-y-6 overflow-y-auto">
                        
                        {/* Global Flags */}
                        <div className="space-y-3">
                            <div className="text-xs uppercase font-bold text-green-700 mb-2 border-b border-green-900 pb-1">游戏规则 (Game Rules)</div>
                            
                            <button 
                                onClick={onToggleInfiniteStamina}
                                className={`w-full py-2 px-3 border rounded flex items-center justify-between transition-all ${state.cheatMode.infiniteStamina ? 'border-green-500 bg-green-900/20 text-green-400' : 'border-green-900 text-gray-500 hover:border-green-700'}`}
                            >
                                <div className="flex items-center gap-2 text-xs font-bold"><Zap size={14}/> 无限体力</div>
                                <div className={`w-3 h-3 rounded-full ${state.cheatMode.infiniteStamina ? 'bg-green-500 shadow-[0_0_8px_lime]' : 'bg-gray-700'}`}></div>
                            </button>

                            <button 
                                onClick={onRevealMap}
                                className="w-full py-2 px-3 border border-green-900 text-gray-500 hover:border-green-700 hover:text-green-600 rounded flex items-center gap-2 text-xs font-bold transition-all"
                            >
                                <Layers size={14}/> 开启全图 (仅本地)
                            </button>

                            <button 
                                onClick={onUnlockAllTech}
                                className="w-full py-2 px-3 border border-green-900 text-gray-500 hover:border-green-700 hover:text-green-600 rounded flex items-center gap-2 text-xs font-bold transition-all"
                            >
                                <Cpu size={14}/> 解锁所有科技
                            </button>
                        </div>

                        {/* Environment Controls */}
                        <div className="space-y-3">
                            <div className="text-xs uppercase font-bold text-green-700 mb-2 border-b border-green-900 pb-1">环境控制 (Environment)</div>
                            
                            <div className="border border-green-900 rounded p-2 bg-green-900/5">
                                <label className="text-[10px] text-green-600 font-bold mb-1 block flex items-center gap-1"><Calendar size={10}/> 时间跳跃 (Set Day)</label>
                                <div className="flex gap-1">
                                    <input 
                                        type="number" 
                                        value={targetDay}
                                        onChange={(e) => setTargetDay(parseInt(e.target.value) || 1)}
                                        className="w-16 bg-black border border-green-800 text-green-400 text-xs px-1 py-0.5 outline-none text-center"
                                    />
                                    <button 
                                        onClick={() => onSetDay(targetDay)}
                                        className="flex-1 bg-green-900/20 border border-green-800 text-green-500 text-[10px] hover:bg-green-800 hover:text-green-300"
                                    >
                                        JUMP
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-1">
                                {weatherOptions.map(w => (
                                    <button
                                        key={w.type}
                                        onClick={() => onSetWeather(w.type)}
                                        className={`flex flex-col items-center justify-center py-2 border rounded ${state.environment.currentWeather === w.type ? 'border-green-400 bg-green-900/30' : 'border-green-900/50 hover:bg-green-900/10'} transition-all`}
                                        title={w.label}
                                    >
                                        {w.icon}
                                        <span className="text-[8px] mt-1 text-green-600">{w.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Quick Resources */}
                        <div className="space-y-3">
                            <div className="text-xs uppercase font-bold text-green-700 mb-2 border-b border-green-900 pb-1">资源注入 (Inject)</div>
                            
                            <div className="flex gap-2">
                                <button onClick={() => onAddResource('GOLD', 10000)} className="flex-1 py-2 border border-green-800 hover:bg-green-900/30 rounded text-xs flex items-center justify-center gap-1">
                                    <Coins size={12}/> +1万金
                                </button>
                                <button onClick={() => onAddResource('WOOD', 5000)} className="flex-1 py-2 border border-green-800 hover:bg-green-900/30 rounded text-xs flex items-center justify-center gap-1">
                                    <Package size={12}/> +5千木
                                </button>
                            </div>
                            <button onClick={() => onAddResource('POP', 10)} className="w-full py-2 border border-green-800 hover:bg-green-900/30 rounded text-xs flex items-center justify-center gap-1">
                                <Users size={12}/> +10 人口上限
                            </button>
                        </div>

                        {/* Player Info */}
                        <div className="p-3 border border-green-900/50 bg-green-900/5 rounded text-[10px] font-mono space-y-1">
                            <div>Player ID: {state.playerId}</div>
                            <div>Day: {state.day}</div>
                            <div>Gold: {state.resources.gold}</div>
                        </div>

                    </div>

                    {/* Main Content: Item Spawner */}
                    <div className="flex-1 flex flex-col bg-black">
                        <div className="p-4 border-b border-green-900 flex justify-between items-center bg-green-900/5">
                            <div className="flex items-center gap-2 text-green-600">
                                <Database size={18}/>
                                <span className="font-bold">物品数据库 (Item DB)</span>
                            </div>
                            
                            <div className="flex gap-4">
                                <div className="flex items-center gap-2 bg-black border border-green-800 rounded px-2">
                                    <span className="text-xs text-green-700">数量:</span>
                                    {[1, 10, 50, 100].map(n => (
                                        <button 
                                            key={n} 
                                            onClick={() => setAddAmount(n)}
                                            className={`text-xs px-2 py-1 ${addAmount === n ? 'text-green-400 font-bold underline' : 'text-green-800 hover:text-green-600'}`}
                                        >
                                            {n}
                                        </button>
                                    ))}
                                </div>
                                <div className="relative">
                                    <Search size={14} className="absolute left-2 top-2.5 text-green-700"/>
                                    <input 
                                        type="text" 
                                        placeholder="搜索物品..." 
                                        value={searchTerm}
                                        onChange={e => setSearchTerm(e.target.value)}
                                        className="bg-black border border-green-800 rounded pl-8 pr-2 py-1.5 text-xs text-green-400 focus:border-green-500 outline-none w-48"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                            <div className="grid grid-cols-4 gap-2">
                                {filteredItems.map(item => (
                                    <button 
                                        key={item.type}
                                        onClick={() => onAddItem(item.type, addAmount)}
                                        className="flex items-center gap-2 p-2 border border-green-900/50 rounded hover:bg-green-900/20 hover:border-green-600 transition-all text-left group"
                                    >
                                        <div className="w-8 h-8 flex items-center justify-center bg-green-900/10 rounded border border-green-900/30 group-hover:border-green-500/50">
                                            <DynamicIcon name={item.iconName} size={16} className="text-green-600 group-hover:text-green-400"/>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs font-bold text-green-500 group-hover:text-green-300 truncate">{item.name}</div>
                                            <div className="text-[10px] text-green-800 font-mono truncate">{item.type}</div>
                                        </div>
                                        <Plus size={12} className="text-green-800 group-hover:text-green-400"/>
                                    </button>
                                ))}
                            </div>
                            {filteredItems.length === 0 && (
                                <div className="text-center py-20 text-green-900">未找到匹配项 (NO MATCH)</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
