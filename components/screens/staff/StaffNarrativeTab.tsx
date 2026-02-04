
import React, { useEffect, useState } from 'react';
import { WorkerData } from '../../../types';
import { DIALECTS, LIFE_GOALS, RELATIONSHIP_TYPES, STORY_CONTENT } from '../../../data/narrativeData';
import { PERSONALITY_DEFS } from '../../../data/traits';
import { Loader2, Lock, Unlock, MessageCircle, Flag, CheckCircle, Quote, Briefcase, HeartHandshake, ScrollText, Key, BrainCircuit, Search, RefreshCw } from 'lucide-react';
import { Avatar } from '../../ui/Avatar';

interface StaffNarrativeTabProps {
    worker: WorkerData;
    allWorkers: WorkerData[]; // Needed to look up relationship targets
    onInvestigateWorker: (id: string) => Promise<void>;
    isGlobalLoading?: boolean; // NEW PROP
}

const SoulFragmentCard: React.FC<{
    icon: React.ReactNode;
    title: string;
    content: string;
    isLocked: boolean;
    unlockCondition?: string;
    colorClass?: string;
}> = ({ icon, title, content, isLocked, unlockCondition, colorClass = "bg-white border-slate-200" }) => {
    return (
        <div className={`relative p-3 rounded-lg border shadow-sm overflow-hidden ${colorClass}`}>
            <div className="flex items-center gap-2 mb-2 border-b border-black/5 pb-1">
                <div className="opacity-70">{icon}</div>
                <span className="text-xs font-bold text-slate-700">{title}</span>
            </div>
            
            <div className="relative">
                <p className={`text-xs text-slate-600 leading-relaxed ${isLocked ? 'blur-[6px] select-none opacity-50' : ''}`}>
                    {content || "暂无记录..."}
                </p>

                {isLocked && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-10 text-slate-500">
                        <Lock size={16} className="mb-1"/>
                        <span className="text-[10px] font-bold bg-white/80 px-2 py-0.5 rounded shadow-sm">
                            {unlockCondition || "未解锁"}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
};

export const StaffNarrativeTab: React.FC<StaffNarrativeTabProps> = ({ worker, allWorkers, onInvestigateWorker, isGlobalLoading = false }) => {
    const [isLocalLoading, setIsLocalLoading] = useState(false);

    // Auto-trigger resume generation if missing
    // Condition: Missing Bio AND Not loading locally AND Not loading globally
    useEffect(() => {
        if (!worker.profile?.bio && !isLocalLoading && !isGlobalLoading) {
            setIsLocalLoading(true);
            onInvestigateWorker(worker.id).finally(() => setIsLocalLoading(false));
        }
    }, [worker.id, worker.profile?.bio, isGlobalLoading]); // Add global loading to dep

    const hasBio = !!worker.profile?.bio;
    const isFallback = worker.profile?.bio?.isFallback;
    const daysEmployed = worker.daysEmployed || 0;
    const showLoading = isLocalLoading || isGlobalLoading;

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-right-2 pb-10">
            
            {/* 1. Header Card: Personality & Dialect */}
            <div className="flex items-center justify-between p-4 bg-gradient-to-br from-purple-50 to-white rounded-xl border border-purple-100 shadow-sm">
                <div className="flex flex-col">
                    <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider mb-1">人格与语言风格</span>
                    <div className="font-bold text-purple-900 text-sm flex items-center gap-2">
                        <MessageCircle size={16} className="text-purple-600"/>
                        {worker.narrative?.styleId ? DIALECTS[worker.narrative.styleId]?.name : '标准语'}
                    </div>
                </div>
                {/* Removed Personality Tendency from top right as requested */}
            </div>

            {/* 2. Life Goal */}
            <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5 px-1">
                    <Flag size={12}/> 人生目标
                </div>
                {worker.narrative?.lifeGoalId ? (
                    <div className="p-4 border border-slate-200 rounded-xl relative overflow-hidden bg-white hover:border-indigo-300 transition-colors group">
                        <div className="relative z-10">
                            <div className="font-bold text-slate-800 text-sm mb-1 flex items-center gap-2">
                                {LIFE_GOALS[worker.narrative.lifeGoalId].name}
                                {worker.narrative.unlockedFragments.includes(`GOAL_COMPLETE_${worker.narrative.lifeGoalId}`) && (
                                    <CheckCircle size={14} className="text-green-500 fill-green-50"/>
                                )}
                            </div>
                            <div className="text-xs text-slate-500 leading-relaxed mb-3 group-hover:text-slate-700">
                                {LIFE_GOALS[worker.narrative.lifeGoalId].description}
                            </div>
                            
                            {/* Status Bar */}
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                {worker.narrative.unlockedFragments.includes(`GOAL_COMPLETE_${worker.narrative.lifeGoalId}`) ? (
                                    <div className="h-full bg-green-500 w-full"></div>
                                ) : (
                                    <div className="h-full bg-indigo-500 w-1/4 animate-pulse"></div> // Mock progress
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-4 text-gray-400 italic text-xs bg-slate-50 rounded-lg">暂无人生目标</div>
                )}
            </div>

            {/* 3. The Soul / Resume Section */}
            <div>
                <div className="flex justify-between items-center mb-3 px-1">
                    <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5">
                        <BrainCircuit size={12}/> 灵魂档案
                    </div>
                    {isFallback && !showLoading && (
                        <button 
                            onClick={() => onInvestigateWorker(worker.id)}
                            className="text-[10px] flex items-center gap-1 text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 hover:bg-indigo-100 transition-colors"
                        >
                            <RefreshCw size={10}/> 重新调查
                        </button>
                    )}
                </div>

                {showLoading ? (
                    <div className="flex flex-col items-center justify-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400">
                        <Loader2 size={24} className="animate-spin mb-3 text-indigo-400"/>
                        <span className="text-xs font-mono">正在重构记忆碎片...</span>
                    </div>
                ) : hasBio ? (
                    <div className="space-y-4">
                        
                        {/* A. Public Profile (Always Visible) */}
                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                            <div className="mb-3">
                                <div className="text-[10px] text-indigo-400 font-bold uppercase mb-1 flex items-center gap-1"><Quote size={10}/> 座右铭</div>
                                <div className="text-sm font-serif-sc text-slate-700 italic">“{worker.profile?.bio?.motto}”</div>
                            </div>
                            <div>
                                <div className="text-[10px] text-indigo-400 font-bold uppercase mb-1 flex items-center gap-1"><Briefcase size={10}/> 入职动机</div>
                                <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded leading-relaxed border border-slate-100">
                                    {worker.profile?.bio?.leaveReason}
                                </div>
                            </div>
                        </div>

                        {/* B. Past Jobs (Always Unlocked as requested) */}
                        <div className="space-y-2">
                            <div className="text-[10px] font-bold text-slate-400 px-1">过往履历</div>
                            {worker.profile?.bio?.pastJobs.map((job, idx) => {
                                const isUnlocked = true; // Always visible now
                                
                                return (
                                    <div key={idx} className="relative group">
                                        <div className={`p-3 rounded-lg border text-xs transition-all ${isUnlocked ? 'bg-white border-blue-200 shadow-sm' : 'bg-slate-50 border-slate-200'}`}>
                                            <div className="flex justify-between items-start mb-1">
                                                <div className={`font-bold ${isUnlocked ? 'text-slate-800' : 'text-slate-400 blur-[3px] select-none'}`}>
                                                    {isUnlocked ? job.company : '████████'}
                                                </div>
                                                <div className={`font-mono text-[10px] ${isUnlocked ? 'text-slate-500' : 'text-slate-300 blur-[2px]'}`}>
                                                    {isUnlocked ? job.duration : '??年'}
                                                </div>
                                            </div>
                                            <div className={`mb-1 font-bold ${isUnlocked ? 'text-blue-600' : 'text-slate-300 blur-[3px]'}`}>
                                                {isUnlocked ? job.title : '████专员'}
                                            </div>
                                            <div className={`leading-relaxed ${isUnlocked ? 'text-slate-600' : 'text-slate-300 blur-[4px] select-none'}`}>
                                                {isUnlocked ? job.desc : '一段模糊不清的记忆，关于曾经的工作内容...需要更多时间相处才能了解。'}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* C. Secrets (Unlockable) */}
                        <div className="space-y-2">
                            <div className="text-[10px] font-bold text-slate-400 px-1">不可告人的秘密</div>
                            {worker.profile?.bio?.secrets.map((secret, idx) => {
                                const unlockDay = 15 + (idx * 15); // Day 15, 30, 45...
                                const isUnlocked = daysEmployed >= unlockDay;

                                return (
                                    <SoulFragmentCard 
                                        key={`secret-${idx}`}
                                        icon={<Lock size={14} className="text-purple-500"/>}
                                        title="小秘密"
                                        content={isUnlocked ? secret : "这是一段被深埋在心底的秘密，也许只有最亲密的人才能知晓。"}
                                        isLocked={!isUnlocked}
                                        unlockCondition={`入职满 ${unlockDay} 天解锁`}
                                        colorClass={isUnlocked ? "bg-purple-50/30 border-purple-100" : "bg-gray-50 border-gray-100"}
                                    />
                                );
                            })}
                        </div>

                        {/* D. Backstory (Unlockable - Replaces generic story playback) */}
                        <div className="space-y-2">
                            <div className="text-[10px] font-bold text-slate-400 px-1">隐藏身世</div>
                            {worker.profile?.bio?.backstory ? (
                                worker.profile.bio.backstory.map((fragment, idx) => {
                                    const unlockDay = 5 + (idx * 10); // Day 5, 15, 25, 35...
                                    const isUnlocked = daysEmployed >= unlockDay;

                                    return (
                                        <SoulFragmentCard 
                                            key={`backstory-${idx}`}
                                            icon={<ScrollText size={14} className="text-amber-500"/>}
                                            title={`记忆碎片 ${idx + 1}`}
                                            content={fragment}
                                            isLocked={!isUnlocked}
                                            unlockCondition={`入职满 ${unlockDay} 天解锁`}
                                            colorClass={isUnlocked ? "bg-amber-50/30 border-amber-100" : "bg-gray-50 border-gray-100"}
                                        />
                                    );
                                })
                            ) : (
                                <div className="text-center py-4 text-gray-400 italic text-xs">
                                    <div className="mb-2">暂无身世信息</div>
                                    <button 
                                        onClick={() => onInvestigateWorker(worker.id)}
                                        className="px-3 py-1 bg-white border border-gray-300 rounded shadow-sm text-indigo-600 font-bold hover:bg-indigo-50 flex items-center gap-1 mx-auto"
                                    >
                                        <Search size={10}/> 深度调查
                                    </button>
                                </div>
                            )}
                        </div>

                    </div>
                ) : (
                    <div className="text-center py-8 text-slate-400 italic text-xs border border-dashed border-slate-200 rounded-xl bg-slate-50">
                        加载档案失败
                    </div>
                )}
            </div>

            {/* 4. Social Network */}
            <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase mb-3 flex items-center gap-1.5 px-1 border-t border-slate-100 pt-4">
                    <HeartHandshake size={12}/> 人际关系网
                </div>
                
                {worker.narrative?.relationships && Object.keys(worker.narrative.relationships).length > 0 ? (
                    <div className="grid grid-cols-1 gap-2">
                        {Object.entries(worker.narrative.relationships).map(([targetId, rel]) => {
                            const target = allWorkers.find(w => w.id === targetId);
                            const def = RELATIONSHIP_TYPES[rel.type];
                            if (!target || !def) return null;

                            return (
                                <div key={targetId} className={`flex items-center gap-3 p-2 rounded-lg border ${def.isPositive ? 'bg-pink-50 border-pink-200' : 'bg-gray-50 border-gray-200'}`}>
                                    <Avatar worker={target} size={32} className="bg-white border-white shadow-sm"/>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs font-bold text-slate-700 truncate">{target.name}</span>
                                            <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${def.isPositive ? 'bg-pink-100 text-pink-600' : 'bg-gray-200 text-gray-600'}`}>
                                                {def.name}
                                            </span>
                                        </div>
                                        <div className="text-[10px] text-slate-500 mt-0.5 truncate">{def.description}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-4 text-slate-300 italic text-xs bg-slate-50 rounded-lg">
                        暂无重要的人际关系...
                        <div className="mt-1 text-[9px] opacity-70">
                            (建立关系会在左下角日志中显示)
                        </div>
                    </div>
                )}
            </div>

        </div>
    );
};
