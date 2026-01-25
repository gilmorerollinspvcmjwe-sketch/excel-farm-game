
import React, { useState, useMemo, useEffect } from 'react';
import { GameState, CellType, DungeonDef } from '../../types';
import { useExpeditionManager } from '../../hooks/useExpeditionManager';
import { SquadSetup } from '../rpg/SquadSetup';
import { JourneyCanvas } from '../rpg/JourneyCanvas';
import { ResultModal } from '../rpg/ResultModal';
import { Swords, Lock, MapPin, Tent, ArrowRight, Package, ScrollText, AlertCircle, Compass } from 'lucide-react';
import { DUNGEONS } from '../../data/dungeons';
import { ITEMS } from '../../data/items';
import { DynamicIcon } from '../Icons';

interface ExplorationViewProps {
    state: GameState;
    setState: React.Dispatch<React.SetStateAction<GameState>>;
    addLog: any;
}

export const ExplorationView: React.FC<ExplorationViewProps> = ({ state, setState, addLog }) => {
    const { handleDispatch, handleClaimReward } = useExpeditionManager(state, setState, addLog);
    
    // State to track selection in the left sidebar
    // ID can be a Dungeon ID (for setup) or an Expedition ID (for viewing progress)
    const [selectedId, setSelectedId] = useState<string | null>(null);

    // 1. Check Unlock Status (Ops Center)
    const hasOpsCenter = useMemo(() => {
        return state.grid.flat().some(c => c.type === CellType.OPERATIONS_CENTER && c.ownerId === state.playerId);
    }, [state.grid, state.playerId]);

    // 2. Discover Dungeons from Map
    const discoveredDungeons = useMemo(() => {
        const foundIds = new Set<string>();
        // Always include Old Server (Tutorial Dungeon) if desired, or make it discoverable too. 
        // For now, let's say Old Server is always known if Ops Center exists.
        foundIds.add('DUNGEON_OLD_SERVER');

        state.grid.forEach(row => row.forEach(cell => {
            if (cell.type === CellType.DUNGEON_ENTRANCE && cell.visibility === 'VISIBLE' && cell.dungeonId) {
                foundIds.add(cell.dungeonId);
            }
        }));
        return Array.from(foundIds).map(id => DUNGEONS[id]).filter(Boolean);
    }, [state.grid]);

    // Auto-select first active expedition or first dungeon if nothing selected
    useEffect(() => {
        if (!selectedId) {
            if (state.activeExpeditions.length > 0) {
                setSelectedId(state.activeExpeditions[0].id);
            } else if (discoveredDungeons.length > 0) {
                setSelectedId(discoveredDungeons[0].id);
            }
        }
    }, [state.activeExpeditions, discoveredDungeons, selectedId]);

    if (!hasOpsCenter) {
        return (
            <div className="flex flex-col items-center justify-center h-full bg-[#f0f2f5] text-gray-400 select-none">
                <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mb-6 shadow-inner">
                    <Lock size={48} className="opacity-50"/>
                </div>
                <h2 className="text-2xl font-bold text-gray-600 mb-2">未建立连接</h2>
                <p className="max-w-md text-center text-sm mb-8">
                    你需要先在领地上建造 <span className="font-bold text-gray-700">作战部 (Operations Center)</span> 才能开启探险功能。
                </p>
            </div>
        );
    }

    const renderSidebarItem = (id: string, name: string, type: 'DUNGEON' | 'EXPEDITION', icon: React.ReactNode, subtext: string, isFinished?: boolean) => (
        <button 
            key={id}
            onClick={() => setSelectedId(id)}
            className={`w-full text-left p-3 rounded-lg border flex items-center gap-3 transition-all mb-2
                ${selectedId === id 
                    ? 'bg-blue-50 border-blue-300 shadow-sm ring-1 ring-blue-200' 
                    : 'bg-white border-gray-200 hover:bg-gray-50'
                }
            `}
        >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${selectedId === id ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>
                {icon}
            </div>
            <div className="flex-1 min-w-0">
                <div className={`font-bold text-sm truncate ${selectedId === id ? 'text-blue-900' : 'text-gray-700'}`}>{name}</div>
                <div className="text-xs text-gray-500 truncate flex items-center gap-1">
                    {isFinished && <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>}
                    {subtext}
                </div>
            </div>
            {selectedId === id && <ArrowRight size={14} className="text-blue-400"/>}
        </button>
    );

    // Identify what is selected
    const selectedExpedition = state.activeExpeditions.find(e => e.id === selectedId);
    const selectedDungeonDef = !selectedExpedition ? discoveredDungeons.find(d => d.id === selectedId) : null;

    return (
        <div className="flex h-full bg-[#f3f2f1] font-sans overflow-hidden">
            {/* LEFT: Sidebar List */}
            <div className="w-72 bg-white border-r border-gray-300 flex flex-col shrink-0">
                <div className="p-4 border-b border-gray-200 bg-gray-50">
                    <h2 className="font-bold text-gray-800 flex items-center gap-2">
                        <Compass size={18}/> 探险概览
                    </h2>
                </div>
                <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
                    {/* Active Expeditions Section */}
                    {state.activeExpeditions.length > 0 && (
                        <div className="mb-6">
                            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 px-1">进行中 / 待结算</div>
                            {state.activeExpeditions.map(exp => {
                                const dungeon = DUNGEONS[exp.dungeonId];
                                const isDone = exp.status === 'COMPLETED' || exp.status === 'FAILED';
                                return renderSidebarItem(
                                    exp.id, 
                                    dungeon?.name || '未知区域', 
                                    'EXPEDITION', 
                                    <Swords size={20}/>, 
                                    isDone ? (exp.status === 'COMPLETED' ? '待领取' : '行动失败') : `第${exp.startTime}天出发`,
                                    isDone
                                );
                            })}
                        </div>
                    )}

                    {/* Available Dungeons Section */}
                    <div>
                        <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 px-1">已发现的坐标</div>
                        {discoveredDungeons.map(d => (
                            renderSidebarItem(
                                d.id, 
                                d.name, 
                                'DUNGEON', 
                                <MapPin size={20}/>, 
                                `Lv.${d.recommendedLevel} | 消耗 ${d.cost.stamina}⚡`
                            )
                        ))}
                        {discoveredDungeons.length === 0 && (
                            <div className="text-xs text-gray-400 italic p-4 text-center border-2 border-dashed border-gray-100 rounded">
                                暂无已发现的地点。<br/>请派遣工人探索主地图迷雾。
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* RIGHT: Main Content */}
            <div className="flex-1 relative bg-gray-100 overflow-hidden">
                {/* SCENARIO A: Setup New Expedition */}
                {selectedDungeonDef && (
                    <SquadSetup 
                        dungeonId={selectedDungeonDef.id}
                        workers={state.workers}
                        resources={state.resources}
                        onBack={() => {}} // No back needed in split view
                        onDispatch={(did, wids, diff, loadout) => {
                            handleDispatch(did, wids, diff, loadout);
                            setSelectedId(null); // Clear to trigger auto-select effect
                        }}
                    />
                )}

                {/* SCENARIO B: Active Expedition Viewer */}
                {selectedExpedition && (
                    <div className="flex flex-col h-full w-full">
                        {/* Top: Visual Canvas (55%) */}
                        <div className="h-[55%] relative border-b-4 border-gray-300">
                            <JourneyCanvas 
                                expedition={selectedExpedition} 
                                workers={state.workers}
                                dungeon={DUNGEONS[selectedExpedition.dungeonId]}
                                hideLogs={true} // Clean visual only
                            />
                            {/* Overlay Result Modal if done */}
                            {(selectedExpedition.status === 'COMPLETED' || selectedExpedition.status === 'FAILED') && (
                                <ResultModal 
                                    expedition={selectedExpedition} 
                                    onClaim={() => {
                                        handleClaimReward(selectedExpedition.id);
                                        setSelectedId(null);
                                    }} 
                                />
                            )}
                        </div>

                        {/* Bottom: Logs & Loot (45%) */}
                        <div className="h-[45%] flex bg-white">
                            {/* Left: Combat Log */}
                            <div className="flex-1 border-r border-gray-200 flex flex-col min-w-0">
                                <div className="p-2 border-b border-gray-100 bg-gray-50 text-xs font-bold text-gray-600 flex items-center gap-2">
                                    <ScrollText size={14}/> 行动日志
                                </div>
                                <div className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar font-mono text-xs">
                                    {selectedExpedition.logs.map((log, i) => (
                                        <div key={i} className={`border-b border-dashed border-gray-100 pb-1 mb-1 ${
                                            log.type === 'DEATH' ? 'text-red-600 font-bold bg-red-50 p-1 rounded' : 
                                            log.type === 'LOOT' ? 'text-amber-600' : 
                                            log.type === 'SKILL' ? 'text-purple-600' :
                                            'text-gray-600'
                                        }`}>
                                            <span className="text-gray-400 mr-2">[{log.tick}]</span>
                                            {log.message}
                                        </div>
                                    ))}
                                    <div ref={(el) => el?.scrollIntoView({ behavior: 'smooth' })} />
                                </div>
                            </div>

                            {/* Right: Loot Bag */}
                            <div className="w-72 flex flex-col bg-[#fffcf5]">
                                <div className="p-2 border-b border-gray-200 bg-[#fff8e1] text-xs font-bold text-amber-800 flex items-center gap-2">
                                    <Package size={14}/> 临时背包
                                </div>
                                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                                    {selectedExpedition.lootBag.length > 0 ? (
                                        <div className="grid grid-cols-3 gap-2">
                                            {selectedExpedition.lootBag.map((loot, idx) => {
                                                const item = ITEMS[loot.itemId];
                                                return (
                                                    <div key={idx} className="bg-white border border-amber-100 rounded p-2 flex flex-col items-center shadow-sm relative group" title={item?.name}>
                                                        <DynamicIcon name={item?.iconName} size={20} className="text-gray-700"/>
                                                        <span className="text-[10px] text-gray-500 mt-1 truncate w-full text-center">{item?.name}</span>
                                                        <span className="absolute top-0 right-0 bg-amber-500 text-white text-[9px] px-1 rounded-bl font-mono">
                                                            {loot.count}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="text-center text-gray-400 text-xs py-10 flex flex-col items-center gap-2">
                                            <AlertCircle size={24} className="opacity-20"/>
                                            暂无战利品
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Empty State */}
                {!selectedId && (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400">
                        <Tent size={48} className="mb-4 opacity-20"/>
                        <p className="text-sm">请从左侧选择一个副本或行动。</p>
                    </div>
                )}
            </div>
        </div>
    );
};
