
import React, { useState, useMemo } from 'react';
import { QuestInstance, QuestDef } from '../../types';
import { QUESTS } from '../../data/quests';
import { formatQuestText } from '../../systems/questSystem';
import { X, BookOpen, Check, Gift, Lock, Bookmark, Archive } from 'lucide-react';

interface QuestLogProps {
    quests: QuestInstance[];
    completedIds: string[];
    onClose: () => void;
    onClaim: (uid: string) => void;
}

export const QuestLog: React.FC<QuestLogProps> = ({ quests, completedIds, onClose, onClaim }) => {
    const [activeTab, setActiveTab] = useState<string>("MAIN_CH1");

    // Process Quests into Tabs
    // Structure: { [ChapterID]: QuestInstance[] }
    
    const { categorizedQuests, tabs } = useMemo(() => {
        const cats: Record<string, QuestInstance[]> = {};
        const tabList: string[] = [];

        const addToCategory = (q: QuestInstance) => {
             const def = QUESTS[q.defId];
             if (!def) return;
             
             let key = "OTHER";
             if (def.category === 'MAIN') {
                 // Extract "MAIN_CH1"
                 const parts = def.id.split('_');
                 if (parts.length >= 2) key = `${parts[0]}_${parts[1]}`;
                 else key = "MAIN";
             } else {
                 key = def.category;
             }

             if (!cats[key]) {
                 cats[key] = [];
                 if (!tabList.includes(key)) tabList.push(key);
             }
             cats[key].push(q);
        };

        // 1. Active Quests
        quests.forEach(q => addToCategory(q));

        // 2. Completed History (Reconstruct from IDs)
        completedIds.forEach(id => {
            const def = QUESTS[id];
            if (!def) return;
            
            // Create a pseudo-instance for display
            const historyInstance: QuestInstance = {
                uid: `HISTORY-${id}`,
                defId: id,
                context: {}, // Context is lost for history, assume static text works
                progress: def.goals.map(g => g.count),
                isCompleted: true,
                isClaimed: true,
                acceptedDay: 0
            };
            addToCategory(historyInstance);
        });

        // 3. Sort Logic: Ready -> Active -> Claimed
        tabList.sort(); 
        
        Object.keys(cats).forEach(k => {
            cats[k].sort((a, b) => {
                const aReady = a.isCompleted && !a.isClaimed;
                const bReady = b.isCompleted && !b.isClaimed;
                
                if (aReady && !bReady) return -1;
                if (!aReady && bReady) return 1;
                
                if (!a.isClaimed && b.isClaimed) return -1;
                if (a.isClaimed && !b.isClaimed) return 1;
                
                // If both are same status, sort by definition ID (progression order)
                return a.defId.localeCompare(b.defId);
            });
        });

        return { categorizedQuests: cats, tabs: tabList };
    }, [quests, completedIds]);

    // Safety check for active tab
    const currentTab = tabs.includes(activeTab) ? activeTab : (tabs[0] || "");
    const currentQuests = categorizedQuests[currentTab] || [];

    const getTabName = (key: string) => {
        if (key.startsWith("MAIN_CH1")) return "第一章：拓荒";
        if (key.startsWith("MAIN_CH2")) return "第二章：生计";
        if (key.startsWith("MAIN_CH3")) return "第三章：聚落";
        if (key === "DAILY") return "每日挑战";
        if (key === "NPC") return "委托任务";
        return "其它任务";
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            
            {/* BOOK CONTAINER */}
            <div className="relative w-[800px] h-[600px] bg-[#fdfbf7] rounded-r-lg shadow-2xl flex font-serif-sc border-l-8 border-l-[#3e2723] overflow-hidden">
                
                {/* Close Button */}
                <button 
                    onClick={onClose} 
                    className="absolute top-4 right-4 z-50 text-gray-400 hover:text-red-500 transition-colors bg-white/50 rounded-full p-1"
                >
                    <X size={24} />
                </button>

                {/* LEFT SIDE: TABS (BOOKMARKS) */}
                <div className="w-[220px] bg-[#f5f5f5] border-r border-[#d7ccc8] flex flex-col pt-12 relative shadow-inner">
                    <div className="absolute top-4 left-4 font-bold text-[#5d4037] flex items-center gap-2 text-lg">
                        <BookOpen size={20}/> 开拓者年鉴
                    </div>
                    
                    <div className="overflow-y-auto custom-scrollbar flex-1">
                        {tabs.map(tabKey => (
                            <button
                                key={tabKey}
                                onClick={() => setActiveTab(tabKey)}
                                className={`w-full text-left px-6 py-4 flex items-center gap-2 transition-all relative border-b border-[#eceff1]
                                    ${currentTab === tabKey 
                                        ? 'bg-[#fdfbf7] text-[#3e2723] font-bold shadow-[-5px_0_10px_rgba(0,0,0,0.05)] z-10 -mr-[1px] border-r-0' 
                                        : 'text-gray-500 hover:bg-[#eceff1] hover:text-gray-700'
                                    }
                                `}
                            >
                                <Bookmark size={16} className={currentTab === tabKey ? "fill-[#3e2723]" : ""}/>
                                {getTabName(tabKey)}
                            </button>
                        ))}
                    </div>

                    {/* Placeholder for locked chapters */}
                    <div className="p-6 text-gray-300 text-xs italic flex items-center gap-2 border-t border-[#d7ccc8]">
                        <Lock size={12}/> 更多篇章需随进度解锁
                    </div>
                </div>

                {/* RIGHT SIDE: PAGES */}
                <div className="flex-1 p-8 overflow-y-auto custom-scrollbar bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')]">
                    <div className="mb-6 border-b-2 border-[#d7ccc8] pb-2 flex justify-between items-end">
                        <div>
                            <h2 className="text-2xl font-bold text-[#3e2723]">{getTabName(currentTab)}</h2>
                            <p className="text-sm text-[#8d6e63] italic mt-1">记录这片土地上的点点滴滴...</p>
                        </div>
                        <div className="text-xs text-[#8d6e63] font-sans">
                            {currentQuests.filter(q => q.isClaimed).length} / {currentQuests.length} 完成
                        </div>
                    </div>

                    <div className="space-y-6">
                        {currentQuests.length > 0 ? (
                            currentQuests.map(quest => {
                                const def = QUESTS[quest.defId];
                                const isReady = quest.isCompleted && !quest.isClaimed;
                                const isArchived = quest.isClaimed;
                                
                                return (
                                    <div 
                                        key={quest.uid} 
                                        className={`relative p-5 border-2 rounded-lg transition-all
                                            ${isReady 
                                                ? 'border-[#2e7d32] bg-[#f1f8e9] shadow-md' 
                                                : (isArchived 
                                                    ? 'border-gray-200 bg-gray-50/50 opacity-80' 
                                                    : 'border-[#d7ccc8] bg-white'
                                                )
                                            }
                                        `}
                                    >
                                        {/* Header */}
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 className={`font-bold text-lg ${isArchived ? 'text-gray-500' : 'text-[#3e2723]'}`}>
                                                {formatQuestText(def.titleTemplate, quest)}
                                            </h3>
                                            
                                            {isReady && (
                                                <button 
                                                    onClick={() => onClaim(quest.uid)}
                                                    className="bg-[#2e7d32] text-white px-4 py-1.5 rounded shadow hover:bg-[#1b5e20] flex items-center gap-1 font-sans text-xs font-bold animate-pulse"
                                                >
                                                    <Gift size={14}/> 领取奖励
                                                </button>
                                            )}
                                            {isArchived && (
                                                <span className="flex items-center gap-1 text-gray-400 text-xs font-sans border border-gray-200 px-2 py-1 rounded bg-gray-100">
                                                    <Check size={12}/> 已归档
                                                </span>
                                            )}
                                        </div>

                                        {/* Description */}
                                        <p className={`text-sm mb-4 font-sans leading-relaxed ${isArchived ? 'text-gray-400' : 'text-gray-600'}`}>
                                            {formatQuestText(def.descTemplate, quest)}
                                        </p>

                                        {/* Goals */}
                                        <div className="space-y-2 mb-4 font-sans">
                                            {def.goals.map((goal, idx) => {
                                                const current = quest.progress[idx];
                                                const target = goal.count;
                                                const pct = Math.min(100, (current / target) * 100);
                                                
                                                return (
                                                    <div key={idx} className="text-xs">
                                                        <div className={`flex justify-between mb-1 ${isArchived ? 'text-gray-400' : 'text-gray-500'}`}>
                                                            <span>目标: {formatQuestText("{target}", quest)}</span>
                                                            <span>{Math.floor(current)} / {target}</span>
                                                        </div>
                                                        <div className={`w-full h-1.5 rounded-full overflow-hidden ${isArchived ? 'bg-gray-200' : 'bg-gray-200'}`}>
                                                            <div 
                                                                className={`h-full transition-all duration-500 ${isArchived ? 'bg-gray-400' : (pct >= 100 ? 'bg-[#2e7d32]' : 'bg-[#fdd835]')}`} 
                                                                style={{width: `${pct}%`}}
                                                            ></div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Rewards Preview */}
                                        {!isArchived && (
                                            <div className="flex gap-3 text-xs font-sans text-gray-500 bg-[#fafafa] p-2 rounded border border-[#eeeeee]">
                                                <span className="font-bold text-gray-400">奖励:</span>
                                                {def.rewards.map((r, i) => (
                                                    <span key={i} className="flex items-center gap-1">
                                                        {r.type === 'GOLD' && <span className="text-yellow-600 font-bold">+{r.value} G</span>}
                                                        {r.type === 'ITEM' && <span>{r.id} x{r.value}</span>}
                                                        {r.type === 'TECH' && <span className="text-blue-600 font-bold">科技解锁</span>}
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        {/* STAMP ANIMATION */}
                                        {(isReady || isArchived) && (
                                            <div className={`absolute -right-2 -bottom-2 pointer-events-none transform rotate-[-15deg] border-4 rounded-full w-24 h-24 flex items-center justify-center font-black text-xl 
                                                ${isArchived ? 'border-gray-300 text-gray-300 opacity-30' : 'border-[#2e7d32] text-[#2e7d32] opacity-20 animate-stamp'}
                                            `}>
                                                {isArchived ? 'DONE' : 'SUCCESS'}
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        ) : (
                            <div className="text-center py-20 text-gray-400 italic">
                                本章暂无更多任务...
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
