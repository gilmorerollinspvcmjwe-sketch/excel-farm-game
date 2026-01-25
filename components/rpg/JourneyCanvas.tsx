
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Expedition, WorkerData, CombatLog, DungeonDef, CombatEntity } from '../../types';
import { MONSTERS } from '../../data/monsters';
import { Avatar } from '../ui/Avatar';
import { Swords, Skull, Activity, Search, Play, Pause, X, Clock } from 'lucide-react';
import { DynamicIcon } from '../Icons';

interface JourneyCanvasProps {
    expedition: Expedition;
    workers: WorkerData[];
    dungeon: DungeonDef;
    hideLogs?: boolean; 
}

export const JourneyCanvas: React.FC<JourneyCanvasProps> = ({ expedition, workers, dungeon }) => {
    // --- REPLAY STATE ---
    const [replayMode, setReplayMode] = useState<{
        isActive: boolean;
        stageIndex: number;
        currentLogIndex: number;
        isPlaying: boolean;
        speed: number;
    }>({
        isActive: false,
        stageIndex: 0,
        currentLogIndex: 0,
        isPlaying: false,
        speed: 1
    });

    // Animation & Log Tracking
    const [animState, setAnimState] = useState<{
        actionType?: 'ATTACK' | 'SKILL';
        sourceId?: string;
        targetId?: string;
        value?: string;
        type?: 'damage'|'heal'|'buff';
    } | null>(null);

    // Track "Dead" entities visually during replay (since we don't simulate full state tick-by-tick)
    const [deadEntities, setDeadEntities] = useState<Set<string>>(new Set());

    // Refs for Replay Loop
    const replayTimer = useRef<any>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    // Filter logs for the active replay stage
    const replayLogs = useMemo(() => {
        if (!replayMode.isActive) return [];
        return expedition.logs.filter(l => l.stageIndex === replayMode.stageIndex);
    }, [expedition.logs, replayMode.isActive, replayMode.stageIndex]);

    // Group logs for display
    const groupedLogs = useMemo(() => {
        const groups: { title: string, logs: CombatLog[], startIndex: number }[] = [];
        if (replayLogs.length === 0) return groups;

        let currentDay = -1;
        let currentGroup: { title: string, logs: CombatLog[], startIndex: number } | null = null;

        replayLogs.forEach((log, idx) => {
            if (log.day !== currentDay) {
                if (currentGroup) groups.push(currentGroup);
                currentDay = log.day;
                currentGroup = { title: `第 ${currentDay} 天`, logs: [], startIndex: idx };
            }
            currentGroup?.logs.push(log);
        });
        if (currentGroup) groups.push(currentGroup);
        return groups;
    }, [replayLogs]);

    // --- EFFECT: REPLAY LOOP ---
    useEffect(() => {
        if (replayMode.isActive && replayMode.isPlaying) {
            if (replayTimer.current) clearInterval(replayTimer.current);
            
            // Base interval: 1200ms for attack animation to finish + read time
            const baseInterval = 1200;
            const interval = baseInterval / replayMode.speed;
            
            replayTimer.current = setInterval(() => {
                setReplayMode(prev => {
                    const nextIndex = prev.currentLogIndex + 1;
                    if (nextIndex >= replayLogs.length) {
                        return { ...prev, isPlaying: false }; // End
                    }
                    
                    // Trigger visual for the new log
                    const log = replayLogs[nextIndex];
                    triggerVisuals(log);

                    // Scroll Log View
                    const logEl = document.getElementById(`log-item-${nextIndex}`);
                    if (logEl && scrollContainerRef.current) {
                        logEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }

                    return { ...prev, currentLogIndex: nextIndex };
                });
            }, interval);
        } else {
            if (replayTimer.current) clearInterval(replayTimer.current);
        }
        return () => { if (replayTimer.current) clearInterval(replayTimer.current); };
    }, [replayMode.isActive, replayMode.isPlaying, replayMode.speed, replayLogs]);

    const triggerVisuals = (log: CombatLog) => {
        // Reset state briefly
        setAnimState(null);
        
        setTimeout(() => {
            if (log.type === 'DEATH' && log.targetId) {
                setDeadEntities(prev => new Set(prev).add(log.targetId!));
            }

            if (log.type === 'ATTACK' || log.type === 'SKILL' || log.type === 'DAMAGE' || log.type === 'HEAL') {
                setAnimState({
                    actionType: (log.type === 'ATTACK' || log.type === 'SKILL') ? log.type : undefined,
                    sourceId: log.sourceId,
                    targetId: log.targetId,
                    type: log.type === 'HEAL' ? 'heal' : 'damage',
                    value: log.value ? `${log.type === 'HEAL' ? '+' : '-'}${log.value}${log.isCrit ? '!' : ''}` : undefined
                });
            }
        }, 50); // Small delay to allow CSS reset
    };

    const handleNodeClick = (index: number) => {
        if (index > expedition.currentStageIndex) return;
        const hasLogs = expedition.logs.some(l => l.stageIndex === index);
        if (!hasLogs) return;

        setReplayMode({
            isActive: true,
            stageIndex: index,
            currentLogIndex: 0,
            isPlaying: true,
            speed: 1
        });
        setDeadEntities(new Set()); // Reset death state
        
        // Trigger first log
        const logs = expedition.logs.filter(l => l.stageIndex === index);
        if (logs.length > 0) triggerVisuals(logs[0]);
    };

    const closeReplay = () => {
        setReplayMode(prev => ({ ...prev, isActive: false, isPlaying: false }));
        if (replayTimer.current) clearInterval(replayTimer.current);
    };

    const team = expedition.workerIds.map(id => workers.find(w => w.id === id)).filter(Boolean) as WorkerData[];
    
    // Stage Def
    const effectiveStageIndex = replayMode.isActive ? replayMode.stageIndex : expedition.currentStageIndex;
    const currentStageDef = (expedition.dynamicStages || dungeon.stages)[effectiveStageIndex];
    const safeStageDef = currentStageDef || (expedition.dynamicStages || dungeon.stages)[(expedition.dynamicStages || dungeon.stages).length - 1];
    
    const isCombat = safeStageDef?.type === 'COMBAT' || safeStageDef?.type === 'BOSS' || safeStageDef?.type === 'ELITE';
    const isBoss = safeStageDef?.type === 'BOSS';

    const currentEnemies = useMemo(() => {
        if (!isCombat || !safeStageDef.enemies) return [];
        return safeStageDef.enemies.map((e, idx) => ({
            ...e,
            uniqueId: `${e.mobId}_${idx * 100}`, // Match ID gen logic in combatUtils roughly (suffix might differ but order matches)
            def: MONSTERS[e.mobId]
        }));
    }, [safeStageDef]);

    // Grid CSS
    const gridStyle: React.CSSProperties = {
        backgroundImage: 'linear-gradient(#e5e7eb 1px, transparent 1px), linear-gradient(90deg, #e5e7eb 1px, transparent 1px)',
        backgroundSize: '40px 20px',
        opacity: 0.5
    };

    return (
        <div className="w-full h-full flex flex-col bg-white border border-gray-300 relative overflow-hidden">
            
            {/* Header: Node Map */}
            <div className="flex border-b border-gray-300 bg-gray-50 h-8 items-center px-2 text-xs font-mono text-gray-500 overflow-hidden select-none flex-shrink-0">
                <span className="mr-4 font-bold text-gray-700 w-24 border-r border-gray-300 pr-2 truncate">
                    {dungeon.name}
                </span>
                <div className="flex items-center gap-1 flex-1 overflow-x-auto no-scrollbar">
                    {(expedition.dynamicStages || dungeon.stages).map((stage, idx) => {
                        const status = idx < expedition.currentStageIndex ? 'DONE' : (idx === expedition.currentStageIndex ? 'ACTIVE' : 'FUTURE');
                        const isReplayingThis = replayMode.isActive && replayMode.stageIndex === idx;
                        
                        let bg = 'bg-transparent';
                        let text = 'text-gray-400';
                        let cursor = 'cursor-default';

                        if (status === 'DONE' || status === 'ACTIVE') cursor = 'cursor-pointer hover:bg-gray-300';

                        if (isReplayingThis) {
                            bg = 'bg-blue-600';
                            text = 'text-white font-bold';
                        } else if (status === 'DONE') {
                            bg = 'bg-gray-200';
                            text = 'text-gray-500';
                        } else if (status === 'ACTIVE') {
                            bg = 'bg-[#217346]';
                            text = 'text-white font-bold';
                        } else {
                            if (stage.type === 'BOSS') text = 'text-red-400 font-bold';
                        }

                        return (
                            <div 
                                key={idx} 
                                onClick={() => handleNodeClick(idx)}
                                className={`w-8 h-6 flex items-center justify-center border border-transparent ${bg} ${text} ${cursor} text-[10px] transition-colors rounded-sm`}
                            >
                                {isReplayingThis ? <Activity size={10} className="animate-pulse"/> : (idx + 1)}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
                {/* Visual Stage Area */}
                <div className="flex-1 relative overflow-hidden bg-white" style={gridStyle}>
                    
                    {/* SCENE CONTENT */}
                    <div className="absolute inset-0 flex items-center justify-between px-16 relative z-10">
                        
                        {/* LEFT: HEROES */}
                        <div className="flex flex-col gap-4 justify-center h-full">
                            {team.map((worker, idx) => {
                                const isDead = deadEntities.has(worker.id) || (expedition.workerHealth[worker.id] <= 0 && !replayMode.isActive);
                                
                                // Animation Logic
                                const isAttacking = animState?.sourceId === worker.id && animState?.actionType === 'ATTACK';
                                const isHit = animState?.targetId === worker.id && (animState?.type === 'damage' || animState?.actionType === 'ATTACK');
                                
                                return (
                                    <div key={worker.id} className="relative flex items-center gap-4 group">
                                        {/* Damage Floater */}
                                        {isHit && animState?.value && (
                                            <div className="absolute -top-8 left-4 text-xl font-bold text-red-600 animate-float-up z-50 drop-shadow-sm font-mono whitespace-nowrap">
                                                {animState.value}
                                            </div>
                                        )}

                                        {/* Character */}
                                        <div 
                                            className={`
                                                relative transition-all duration-300 w-16 h-16
                                                ${isDead ? 'opacity-40 grayscale filter blur-[1px]' : ''}
                                                ${isAttacking ? 'translate-x-32 z-50' : ''} 
                                                ${isHit ? 'animate-shake bg-red-100/50 rounded-full' : ''}
                                            `}
                                        >
                                            <div className="w-full h-full bg-white border-2 border-gray-400 rounded-lg flex items-center justify-center shadow-lg relative overflow-hidden">
                                                <Avatar worker={worker} size={56} className="bg-transparent" />
                                                {isAttacking && <div className="absolute -right-4 top-1/2 -translate-y-1/2 text-4xl">⚔️</div>}
                                            </div>
                                            
                                            {/* Weapon Badge */}
                                            <div className="absolute -bottom-2 -right-2 bg-blue-100 text-blue-600 p-1 border border-blue-200 rounded-full shadow-sm z-20">
                                                <Swords size={12}/>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* CENTER: VS */}
                        <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-10 pointer-events-none">
                            {isCombat ? <Swords size={120} className="text-black"/> : <Activity size={80} className="text-black"/>}
                        </div>

                        {/* RIGHT: ENEMIES */}
                        <div className="flex flex-col gap-6 justify-center h-full items-end">
                            {isCombat ? (
                                currentEnemies.map((enemy, idx) => {
                                    const def = enemy.def;
                                    if (!def) return null;
                                    
                                    // Hacky ID matching: assume order matches log generation
                                    // In production, sync proper IDs. Here we guess `mobId_idx*100`.
                                    const enemyId = `${enemy.mobId}_${idx * 100}`;
                                    const isDead = deadEntities.has(enemyId);
                                    
                                    const isAttacking = animState?.sourceId === enemyId && animState?.actionType === 'ATTACK';
                                    const isHit = animState?.targetId === enemyId && (animState?.type === 'damage' || animState?.actionType === 'ATTACK');

                                    return (
                                        <div key={idx} className="relative flex flex-col items-center group">
                                            {/* Damage Floater */}
                                            {isHit && animState?.value && (
                                                <div className="absolute -top-8 right-4 text-2xl font-bold text-red-600 animate-float-up z-50 drop-shadow-sm font-mono whitespace-nowrap">
                                                    {animState.value}
                                                </div>
                                            )}

                                            {/* Monster Sprite */}
                                            <div 
                                                className={`
                                                    w-20 h-20 flex items-center justify-center transition-all duration-300
                                                    ${isDead ? 'opacity-0 translate-y-10 scale-50 grayscale' : 'animate-sway'}
                                                    ${isAttacking ? '-translate-x-32 scale-125 z-50' : ''}
                                                    ${isHit ? 'brightness-200 animate-shake' : ''}
                                                `}
                                            >
                                                {def.imageUrl ? (
                                                    <img src={def.imageUrl} alt={def.name} className="w-full h-full object-contain drop-shadow-sm"/>
                                                ) : (
                                                    <div className={`w-full h-full flex items-center justify-center ${isBoss ? 'text-red-500' : 'text-gray-600'}`}>
                                                        <DynamicIcon name={isBoss ? 'Skull' : 'Ghost'} size={isBoss ? 64 : 48} />
                                                    </div>
                                                )}
                                                {isAttacking && <div className="absolute -left-4 top-1/2 -translate-y-1/2 text-4xl transform scale-x-[-1]">⚔️</div>}
                                            </div>
                                            
                                            {!isDead && <span className="mt-1 text-[10px] font-mono text-gray-500 bg-white/80 px-1 rounded shadow-sm">{def.name}</span>}
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="flex flex-col items-center opacity-30">
                                    <Search size={48} className="text-gray-400 mb-2"/>
                                    <span className="text-xs text-gray-400 font-mono uppercase">Scanning...</span>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    {/* REPLAY OVERLAY HUD */}
                    {replayMode.isActive && (
                        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-black/80 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-4 z-50">
                            <span className="text-xs font-bold text-blue-300 animate-pulse">REPLAY MODE</span>
                            <div className="h-4 w-[1px] bg-gray-500"></div>
                            <button onClick={() => setReplayMode(p => ({...p, isPlaying: !p.isPlaying}))} className="hover:text-green-400">
                                {replayMode.isPlaying ? <Pause size={16}/> : <Play size={16}/>}
                            </button>
                            <button onClick={() => setReplayMode(p => ({...p, speed: p.speed === 1 ? 2 : (p.speed === 2 ? 4 : 1)}))} className="text-xs font-mono w-6 text-center hover:text-yellow-400">
                                x{replayMode.speed}
                            </button>
                            <button onClick={closeReplay} className="hover:text-red-400"><X size={16}/></button>
                        </div>
                    )}
                </div>

                {/* Right: Log Panel (Only in Replay) */}
                {replayMode.isActive && (
                    <div className="w-64 bg-gray-50 border-l border-gray-300 flex flex-col h-full shadow-xl z-20">
                        <div className="p-2 border-b border-gray-200 bg-gray-100 font-bold text-gray-600 text-xs flex items-center gap-2">
                            <Clock size={14}/> 战斗记录
                        </div>
                        <div className="flex-1 overflow-y-auto custom-scrollbar p-2" ref={scrollContainerRef}>
                            {groupedLogs.map((group, gIdx) => (
                                <div key={gIdx} className="mb-4">
                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 sticky top-0 bg-gray-50 py-1 z-10">
                                        {group.title}
                                    </div>
                                    {group.logs.map((log, lIdx) => {
                                        const globalIndex = group.startIndex + lIdx;
                                        const isActive = globalIndex === replayMode.currentLogIndex;
                                        return (
                                            <div 
                                                key={globalIndex}
                                                id={`log-item-${globalIndex}`}
                                                className={`text-[10px] py-1 px-2 mb-1 rounded border-l-2 transition-all duration-300
                                                    ${isActive 
                                                        ? 'bg-blue-100 border-blue-500 text-blue-900 shadow-sm scale-105' 
                                                        : 'border-transparent text-gray-600 hover:bg-gray-100'
                                                    }
                                                `}
                                            >
                                                {log.message}
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
