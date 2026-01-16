
import React, { useState, useMemo, useRef } from 'react';
import { QuestInstance, QuestDef } from '../../types';
import { QUESTS } from '../../data/quests';
import { formatQuestText } from '../../systems/questSystem';
import { X, BookOpen, Check, Gift, Lock, Bookmark, Archive, User, Coins, Crown, Calendar, ChevronRight } from 'lucide-react';

interface QuestLogProps {
    quests: QuestInstance[];
    completedIds: string[];
    onClose: () => void;
    onClaim: (uid: string) => void;
}

const SECTIONS = [
    { id: 'MAIN', label: '主线征程', icon: BookOpen, filter: (cat: string) => cat === 'MAIN' },
    { id: 'WORKER', label: '员工琐事', icon: User, filter: (cat: string) => cat === 'NPC' || cat === 'WORKER' },
    { id: 'MERCHANT', label: '商会订单', icon: Coins, filter: (cat: string) => cat === 'TRADE' || cat === 'MERCHANT' },
    { id: 'LORD', label: '领主指令', icon: Crown, filter: (cat: string) => cat === 'LORD' },
    { id: 'DAILY', label: '每日勤务', icon: Calendar, filter: (cat: string) => cat === 'DAILY' },
];

export const QuestLog: React.FC<QuestLogProps> = ({ quests, completedIds, onClose, onClaim }) => {
    const [activeTab, setActiveTab] = useState<string>("MAIN");
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    // Process Quests into Categories
    const categorizedQuests = useMemo(() => {
        const cats: Record<string, QuestInstance[]> = {};
        
        // Initialize empty arrays
        SECTIONS.forEach(s => cats[s.id] = []);
        cats['OTHER'] = [];

        const addToCategory = (q: QuestInstance) => {
             const def = QUESTS[q.defId];
             if (!def) return;
             
             const section = SECTIONS.find(s => s.filter(def.category));
             const key = section ? section.id : 'OTHER';
             
             cats[key].push(q);
        };

        // 1. Active Quests
        quests.forEach(q => addToCategory(q));

        // 2. Completed History
        completedIds.forEach(id => {
            const def = QUESTS[id];
            if (!def) return;
            
            const historyInstance: QuestInstance = {
                uid: `HISTORY-${id}`,
                defId: id,
                context: {},
                progress: def.goals.map(g => g.count),
                isCompleted: true,
                isClaimed: true,
                acceptedDay: 0
            };
            addToCategory(historyInstance);
        });

        // 3. Sort each category
        Object.keys(cats).forEach(k => {
            cats[k].sort((a, b) => {
                // Priority: Ready to Claim > Active > Completed
                const aReady = a.isCompleted && !a.isClaimed;
                const bReady = b.isCompleted && !b.isClaimed;
                
                if (aReady && !bReady) return -1;
                if (!aReady && bReady) return 1;
                
                if (!a.isClaimed && b.isClaimed) return -1;
                if (a.isClaimed && !b.isClaimed) return 1;
                
                // Then by ID (preserving chain order usually)
                return a.defId.localeCompare(b.defId);
            });
        });

        return cats;
    }, [quests, completedIds]);

    const scrollToQuest = (uid: string) => {
        const el = document.getElementById(`quest-card-${uid}`);
        if (el && scrollContainerRef.current) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const currentQuests = categorizedQuests[activeTab] || [];
    const activeSection = SECTIONS.find(s => s.id === activeTab) || { label: '其它任务', icon: Archive };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            
            {/* BOOK CONTAINER */}
            <div className="relative w-[900px] h-[650px] bg-[#fdfbf7] rounded-r-lg shadow-2xl flex font-serif-sc border-l-8 border-l-[#3e2723] overflow-hidden">
                
                {/* Close Button */}
                <button 
                    onClick={onClose} 
                    className="absolute top-4 right-4 z-50 text-gray-400 hover:text-red-500 transition-colors bg-white/50 rounded-full p-1"
                >
                    <X size={24} />
                </button>

                {/* LEFT SIDE: NAVIGATION TREE */}
                <div className="w-[260px] bg-[#f5f5f5] border-r border-[#d7ccc8] flex flex-col pt-8 relative shadow-inner">
                    <div className="px-6 mb-6 font-bold text-[#3e2723] flex items-center gap-2 text-xl border-b border-[#e0e0e0] pb-4 mx-2">
                        <BookOpen size={24}/> 开拓者年鉴
                    </div>
                    
                    <div className="overflow-y-auto custom-scrollbar flex-1 px-2 space-y-1">
                        {SECTIONS.map(section => {
                            const count = categorizedQuests[section.id]?.length || 0;
                            const isActive = activeTab === section.id;
                            const hasPending = categorizedQuests[section.id]?.some(q => q.isCompleted && !q.isClaimed);

                            return (
                                <div key={section.id} className="group">
                                    {/* Level 1: Category */}
                                    <button
                                        onClick={() => setActiveTab(section.id)}
                                        className={`w-full text-left px-4 py-3 flex items-center justify-between transition-all rounded-md
                                            ${isActive 
                                                ? 'bg-[#eefeeb] text-[#1b5e20] font-bold shadow-sm border border-[#c8e6c9]' 
                                                : 'text-gray-600 hover:bg-[#eceff1] hover:text-gray-800'
                                            }
                                        `}
                                    >
                                        <div className="flex items-center gap-3">
                                            <section.icon size={16} className={isActive ? "fill-[#1b5e20]/20" : ""}/>
                                            <span>{section.label}</span>
                                        </div>
                                        {hasPending && <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>}
                                    </button>

                                    {/* Level 2: Quest List (Only if active) */}
                                    {isActive && (
                                        <div className="ml-4 pl-3 border-l-2 border-[#1b5e20]/20 my-1 space-y-0.5 animate-in slide-in-from-top-1">
                                            {count > 0 ? (
                                                categorizedQuests[section.id].map(q => {
                                                    const def = QUESTS[q.defId];
                                                    const isReady = q.isCompleted && !q.isClaimed;
                                                    
                                                    return (
                                                        <button 
                                                            key={q.uid}
                                                            onClick={() => scrollToQuest(q.uid)}
                                                            className={`w-full text-left text-xs py-1.5 px-2 truncate rounded flex items-center gap-2 hover:bg-black/5 transition-colors
                                                                ${q.isClaimed ? 'text-gray-400 line-through decoration-gray-300' : 'text-gray-700'}
                                                                ${isReady ? 'font-bold text-[#1b5e20]' : ''}
                                                            `}
                                                        >
                                                            {isReady ? <Gift size={10} className="text-red-500 animate-bounce"/> : (q.isClaimed ? <Check size={10}/> : <ChevronRight size={10} className="opacity-50"/>)}
                                                            {formatQuestText(def.titleTemplate, q)}
                                                        </button>
                                                    )
                                                })
                                            ) : (
                                                <div className="text-[10px] text-gray-400 py-2 italic pl-2">暂无任务记录...</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Footer Lock */}
                    <div className="p-4 text-gray-400 text-[10px] italic flex items-center justify-center gap-1 border-t border-[#d7ccc8] bg-[#eeeeee]">
                        <Lock size={10}/> 更多篇章需随进度解锁
                    </div>
                </div>

                {/* RIGHT SIDE: PAGES */}
                <div className="flex-1 flex flex-col bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')]">
                    {/* Page Header */}
                    <div className="px-8 pt-8 pb-4 border-b border-[#d7ccc8] flex justify-between items-end">
                        <div>
                            <h2 className="text-3xl font-bold text-[#3e2723] flex items-center gap-3">
                                <activeSection.icon size={28} className="opacity-80"/>
                                {activeSection.label}
                            </h2>
                            <p className="text-sm text-[#8d6e63] italic mt-1 ml-1">记录这片土地上的点点滴滴...</p>
                        </div>
                        <div className="text-xs font-mono text-[#8d6e63] bg-[#efebe9] px-2 py-1 rounded border border-[#d7ccc8]">
                            进度: {currentQuests.filter(q => q.isClaimed).length} / {currentQuests.length}
                        </div>
                    </div>

                    {/* Quest Cards */}
                    <div className="flex-1 p-8 overflow-y-auto custom-scrollbar" ref={scrollContainerRef}>
                        <div className="space-y-8 pb-20">
                            {currentQuests.length > 0 ? (
                                currentQuests.map(quest => {
                                    const def = QUESTS[quest.defId];
                                    const isReady = quest.isCompleted && !quest.isClaimed;
                                    const isArchived = quest.isClaimed;
                                    
                                    return (
                                        <div 
                                            key={quest.uid}
                                            id={`quest-card-${quest.uid}`}
                                            className={`relative p-6 border-2 rounded-xl transition-all duration-300 group
                                                ${isReady 
                                                    ? 'border-[#2e7d32] bg-[#f1f8e9] shadow-[0_4px_12px_rgba(46,125,50,0.15)] scale-[1.01]' 
                                                    : (isArchived 
                                                        ? 'border-gray-200 bg-gray-50/60 opacity-70 hover:opacity-100' 
                                                        : 'border-[#d7ccc8] bg-white shadow-sm'
                                                    )
                                                }
                                            `}
                                        >
                                            {/* Card Header */}
                                            <div className="flex justify-between items-start mb-3 border-b border-dashed border-black/10 pb-2">
                                                <div>
                                                    <div className="text-[10px] font-bold text-gray-400 mb-0.5 tracking-wider uppercase">{def.id}</div>
                                                    <h3 className={`font-bold text-xl ${isArchived ? 'text-gray-500' : 'text-[#3e2723]'}`}>
                                                        {formatQuestText(def.titleTemplate, quest)}
                                                    </h3>
                                                </div>
                                                
                                                {isReady && (
                                                    <button 
                                                        onClick={() => onClaim(quest.uid)}
                                                        className="bg-[#2e7d32] text-white px-5 py-2 rounded-lg shadow hover:bg-[#1b5e20] flex items-center gap-2 font-sans text-xs font-bold animate-pulse hover:scale-105 transition-transform"
                                                    >
                                                        <Gift size={16}/> 领取奖励
                                                    </button>
                                                )}
                                                {isArchived && (
                                                    <span className="flex items-center gap-1 text-gray-400 text-xs font-sans border border-gray-200 px-2 py-1 rounded bg-gray-100">
                                                        <Check size={14}/> 已完成
                                                    </span>
                                                )}
                                            </div>

                                            {/* Description */}
                                            <p className={`text-sm mb-5 font-sans leading-relaxed ${isArchived ? 'text-gray-400' : 'text-gray-700'}`}>
                                                {formatQuestText(def.descTemplate, quest)}
                                            </p>

                                            {/* Goals Progress */}
                                            <div className="space-y-3 mb-5 font-sans bg-black/5 p-3 rounded-lg">
                                                {def.goals.map((goal, idx) => {
                                                    const current = quest.progress[idx];
                                                    const target = goal.count;
                                                    const pct = Math.min(100, (current / target) * 100);
                                                    
                                                    return (
                                                        <div key={idx} className="text-xs">
                                                            <div className={`flex justify-between mb-1 font-bold ${isArchived ? 'text-gray-400' : 'text-gray-600'}`}>
                                                                <span>目标: {formatQuestText("{target}", quest)}</span>
                                                                <span>{Math.floor(current)} / {target}</span>
                                                            </div>
                                                            <div className={`w-full h-2 rounded-full overflow-hidden ${isArchived ? 'bg-gray-200' : 'bg-white border border-gray-200'}`}>
                                                                <div 
                                                                    className={`h-full transition-all duration-700 ${isArchived ? 'bg-gray-400' : (pct >= 100 ? 'bg-[#2e7d32]' : 'bg-[#fdd835]')}`} 
                                                                    style={{width: `${pct}%`}}
                                                                ></div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {/* Rewards */}
                                            {!isArchived && (
                                                <div className="flex flex-wrap gap-2 text-xs font-sans mt-2">
                                                    {def.rewards.map((r, i) => (
                                                        <div key={i} className="flex items-center gap-1.5 bg-[#fff8e1] border border-[#ffecb3] px-2 py-1 rounded text-amber-900 font-bold">
                                                            {r.type === 'GOLD' && <span className="flex items-center gap-1 text-amber-600"><Coins size={12}/> +{r.value} G</span>}
                                                            {r.type === 'ITEM' && <span className="flex items-center gap-1"><Gift size={12}/> {r.id} x{r.value}</span>}
                                                            {r.type === 'TECH' && <span className="text-blue-600">💡 科技解锁</span>}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {/* STAMP ANIMATION */}
                                            {(isReady || isArchived) && (
                                                <div className={`absolute right-4 bottom-4 pointer-events-none transform rotate-[-12deg] border-4 rounded-lg px-2 py-1 flex items-center justify-center font-black text-2xl uppercase tracking-widest mix-blend-multiply
                                                    ${isArchived ? 'border-gray-300 text-gray-300 opacity-20' : 'border-[#2e7d32] text-[#2e7d32] opacity-10 animate-stamp'}
                                                `}>
                                                    {isArchived ? 'COMPLETED' : 'SUCCESS'}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="flex flex-col items-center justify-center py-20 text-gray-300 gap-4">
                                    <div className="p-6 bg-gray-100 rounded-full"><Archive size={48}/></div>
                                    <div className="text-sm italic">本章暂无更多任务...</div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
