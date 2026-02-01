
import React, { useState } from 'react';
import { WorkerData, ResourceState, WorkerRarity } from '../../../types';
import { TRAITS, PERSONALITY_DEFS } from '../../../data/traits';
import { Beer, User, UserPlus, ArrowUpCircle, Coins, Move, Trash2, Sparkles, Star, Search, Quote, FileText, Briefcase, Lock, Key } from 'lucide-react';
import { calculateWorkerSalary } from '../../../systems/workers/utils';
import { TAVERN_RATES } from '../../../systems/workers/workerManager';

interface SidebarTavernProps {
    candidates: WorkerData[];
    resources: ResourceState;
    onHireWorker?: (id: string) => void;
    onInvestigateCandidate?: (id: string) => void; // NEW PROP
    onUpgrade?: () => void;
    tavernLevel?: number;
    upgradeCost?: { gold: number, wood: number };
    onDemolish?: () => void;
    onRelocate?: () => void;
}

const getRarityStyles = (rarity: WorkerRarity) => {
    switch (rarity) {
        case 'UR':
            return {
                container: 'bg-gradient-to-br from-red-50 via-white to-red-50 border-2 border-red-500 shadow-md shadow-red-100 animate-ur-border',
                avatarRing: 'ring-2 ring-red-500 ring-offset-2',
                badge: 'bg-red-600 text-white shadow-sm',
                particleColor: 'bg-red-400'
            };
        case 'SSR':
            return {
                container: 'bg-gradient-to-br from-yellow-50 via-white to-yellow-50 border border-yellow-400 shadow-md shadow-yellow-100 relative overflow-hidden',
                avatarRing: 'ring-2 ring-yellow-400 ring-offset-1',
                badge: 'bg-yellow-500 text-white shadow-sm',
                particleColor: 'bg-yellow-400'
            };
        case 'SR':
            return {
                container: 'bg-white border border-purple-300 shadow-sm shadow-purple-50',
                avatarRing: 'ring-1 ring-purple-300',
                badge: 'bg-purple-100 text-purple-700 border border-purple-200',
                particleColor: 'bg-purple-300'
            };
        default: // R
            return {
                container: 'bg-white border border-green-200 shadow-sm',
                avatarRing: '',
                badge: 'bg-green-100 text-green-700 border border-green-200',
                particleColor: 'bg-green-300'
            };
    }
};

export const SidebarTavern: React.FC<SidebarTavernProps> = ({ candidates, resources, onHireWorker, onInvestigateCandidate, onUpgrade, tavernLevel = 1, upgradeCost, onDemolish, onRelocate }) => {
    const [viewingResumeId, setViewingResumeId] = useState<string | null>(null);
    
    const rates = TAVERN_RATES[tavernLevel] || TAVERN_RATES[1];
    const isMaxLevel = tavernLevel >= 3;

    const toggleResume = (id: string) => {
        if (viewingResumeId === id) {
            setViewingResumeId(null);
        } else {
            setViewingResumeId(id);
        }
    };

    return (
        <div className="flex flex-col h-full bg-amber-50">
            {/* Header */}
            <div className="p-4 border-b border-amber-200 bg-amber-100/50 flex items-center justify-between text-amber-900 shadow-sm">
                <div className="flex items-center gap-2 font-bold"><Beer size={18}/> 猎头酒馆 <span className="text-xs bg-amber-200 px-1.5 rounded border border-amber-300">Lv.{tavernLevel}</span></div>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
                {/* Info Card */}
                <div className="bg-white border border-amber-200 rounded-lg p-3 text-xs shadow-sm">
                    <div className="text-amber-800 font-bold mb-2">每7天刷新3名候选人</div>
                    <div className="grid grid-cols-4 gap-1 text-center bg-gray-50 rounded p-1 mb-2">
                        <div className="flex flex-col"><span className="text-green-600 font-bold">R</span><span className="text-gray-500">{(rates.R * 100).toFixed(0)}%</span></div>
                        <div className="flex flex-col"><span className="text-purple-600 font-bold">SR</span><span className="text-gray-500">{(rates.SR * 100).toFixed(0)}%</span></div>
                        <div className="flex flex-col"><span className="text-yellow-600 font-bold">SSR</span><span className="text-gray-500">{(rates.SSR * 100).toFixed(0)}%</span></div>
                        <div className="flex flex-col"><span className="text-red-600 font-bold">UR</span><span className="text-gray-500">{(rates.UR * 100).toFixed(0)}%</span></div>
                    </div>
                    {upgradeCost && !isMaxLevel && (
                        <div className="text-[10px] text-gray-400 mt-1">
                            下一级解锁更高概率 (升级需 ${upgradeCost.gold}, 🪵{upgradeCost.wood})
                        </div>
                    )}
                </div>

                {/* Candidate List */}
                <div className="space-y-4">
                    {candidates.length > 0 ? (
                        candidates.map((candidate, idx) => {
                            const styles = getRarityStyles(candidate.rarity);
                            const isHighTier = candidate.rarity === 'SSR' || candidate.rarity === 'UR';
                            const isExpanded = viewingResumeId === candidate.id;
                            const hasBio = !!candidate.profile?.bio;

                            return (
                                <div key={candidate.id} className={`p-3 rounded-lg relative group ${styles.container} transition-all`}>
                                    {/* Special Effects Layer */}
                                    {isHighTier && (
                                        <>
                                            <div className="absolute inset-0 pointer-events-none animate-card-shimmer z-0"></div>
                                            {/* Particles */}
                                            {candidate.rarity === 'UR' && (
                                                <>
                                                    <div className={`particle ${styles.particleColor}`} style={{left: '10%', bottom: '10%', animationDelay: '0s'}}></div>
                                                    <div className={`particle ${styles.particleColor}`} style={{left: '80%', bottom: '20%', animationDelay: '0.5s'}}></div>
                                                    <div className={`particle ${styles.particleColor}`} style={{left: '50%', bottom: '5%', animationDelay: '1.2s'}}></div>
                                                </>
                                            )}
                                        </>
                                    )}

                                    <div className="relative z-10">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold relative overflow-hidden shadow-sm ${candidate.gender === '男' ? 'bg-blue-400' : 'bg-pink-400'} ${styles.avatarRing}`}>
                                                    <User size={18}/>
                                                </div>
                                                <div>
                                                    <div className="font-bold text-sm text-gray-800 flex items-center gap-1.5">
                                                        {candidate.name}
                                                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-black ${styles.badge}`}>
                                                            {candidate.rarity}
                                                        </span>
                                                        {/* Age & Gender Display */}
                                                        <span className="text-[9px] text-gray-400 font-normal ml-1">
                                                            {candidate.gender} · {candidate.age}岁
                                                        </span>
                                                    </div>
                                                    <div className="text-[10px] text-gray-500 flex items-center gap-1 mt-0.5">
                                                        {/* MBTI Badge */}
                                                        {candidate.profile?.mbti && (
                                                            <span className="font-bold text-indigo-600 bg-indigo-50 px-1 rounded border border-indigo-100">{candidate.profile.mbti}</span>
                                                        )}
                                                        <span className="opacity-50">|</span>
                                                        <span className="truncate max-w-[60px] font-bold text-gray-700">{PERSONALITY_DEFS[candidate.personality]?.name || candidate.personality}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-bold text-amber-600 text-sm flex items-center justify-end gap-1">
                                                    {candidate.recruitCost} <span className="text-[10px] text-amber-400">G</span>
                                                </div>
                                                <div className="text-[9px] text-gray-400 flex items-center justify-end gap-0.5">
                                                    <Coins size={8}/> 日薪: ${calculateWorkerSalary(candidate)}
                                                </div>
                                            </div>
                                        </div>
                                        
                                        {/* Traits Display */}
                                        <div className="flex gap-1 flex-wrap mb-2 pl-1">
                                            {candidate.traits && candidate.traits.map(tid => {
                                                const t = TRAITS[tid];
                                                return t ? <span key={tid} className={`text-[9px] px-1.5 py-0.5 rounded border ${t.color}`}>{t.name}</span> : null;
                                            })}
                                        </div>

                                        {/* EXPANDABLE RESUME (NO SECRETS) */}
                                        {isExpanded && (
                                            <div className="mb-3 mt-2 bg-white/80 p-3 rounded border border-gray-200 text-xs animate-in fade-in slide-in-from-top-1">
                                                {hasBio ? (
                                                    <div className="space-y-4">
                                                        {/* Quote */}
                                                        <div className="italic text-gray-500 border-l-2 border-amber-300 pl-2">
                                                            <Quote size={10} className="inline mr-1 -mt-1 text-amber-400"/>
                                                            {candidate.profile?.bio?.motto}
                                                        </div>
                                                        
                                                        {/* Past Jobs */}
                                                        <div>
                                                            <div className="font-bold text-gray-700 flex items-center gap-1 mb-2 border-b border-gray-100 pb-1">
                                                                <Briefcase size={10}/> 过往履历
                                                            </div>
                                                            <div className="space-y-2 pl-1">
                                                                {candidate.profile?.bio?.pastJobs.map((job, jIdx) => (
                                                                    <div key={jIdx} className="relative pl-3 border-l border-gray-200">
                                                                        <div className="absolute -left-[3px] top-1 w-1.5 h-1.5 bg-gray-300 rounded-full"></div>
                                                                        <div className="flex justify-between items-start text-[10px]">
                                                                            <span className="font-bold text-gray-800">{job.company}</span>
                                                                            <span className="text-gray-400">{job.duration}</span>
                                                                        </div>
                                                                        <div className="text-[10px] text-indigo-600 font-bold mb-0.5">{job.title}</div>
                                                                        <div className="text-[9px] text-gray-500 leading-tight mt-0.5">{job.desc}</div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        {/* Reasons */}
                                                        <div>
                                                            <div className="font-bold text-gray-700 flex items-center gap-1 mb-1"><FileText size={10}/> 离职原因</div>
                                                            <div className="text-gray-600 leading-relaxed text-[10px] bg-gray-50 p-1.5 rounded">
                                                                {candidate.profile?.bio?.leaveReason}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-4">
                                                        <div className="text-gray-400 mb-2 italic">“我的过去...说来话长...”</div>
                                                        <button 
                                                            onClick={(e) => { e.stopPropagation(); onInvestigateCandidate && onInvestigateCandidate(candidate.id); }}
                                                            className="px-4 py-1.5 bg-indigo-50 text-indigo-600 border border-indigo-200 rounded hover:bg-indigo-100 transition-colors flex items-center gap-1 mx-auto font-bold shadow-sm"
                                                        >
                                                            <Search size={12}/> 支付调查费 (AI 生成)
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        <div className="flex gap-2">
                                            <button 
                                                onClick={() => toggleResume(candidate.id)}
                                                className="flex-1 py-1.5 border border-gray-300 text-gray-600 rounded text-[10px] font-bold hover:bg-gray-50 transition-colors"
                                            >
                                                {isExpanded ? '收起档案' : '查看简历'}
                                            </button>
                                            
                                            <button
                                                id={`sidebar-hire-btn-${idx}`}
                                                onClick={() => onHireWorker && onHireWorker(candidate.id)}
                                                disabled={resources.gold < candidate.recruitCost || resources.population >= resources.maxPopulation}
                                                className={`flex-[2] py-1.5 text-white rounded text-[10px] font-bold flex items-center justify-center gap-1 shadow-sm transition-all active:scale-95
                                                    ${resources.gold < candidate.recruitCost || resources.population >= resources.maxPopulation ? 'bg-gray-300 cursor-not-allowed' : (
                                                        candidate.rarity === 'UR' ? 'bg-red-600 hover:bg-red-700 shadow-red-200' :
                                                        candidate.rarity === 'SSR' ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-200' :
                                                        'bg-indigo-600 hover:bg-indigo-700'
                                                    )}
                                                `}
                                            >
                                                {isHighTier ? <Sparkles size={10} className="animate-pulse"/> : <UserPlus size={10}/>} 
                                                {resources.population >= resources.maxPopulation ? '住房已满' : (resources.gold < candidate.recruitCost ? '资金不足' : '雇佣')}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="text-center text-gray-400 py-10 italic flex flex-col items-center">
                            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-2">
                                <User size={24} className="opacity-20"/>
                            </div>
                            <p>暂无求职者</p>
                            <p className="text-[10px] opacity-70">请等待下周刷新</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer Actions */}
            <div className="border-t border-amber-200 p-4 bg-amber-100/50 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={onUpgrade}
                        disabled={isMaxLevel || !upgradeCost || resources.gold < upgradeCost.gold}
                        className="py-2 bg-white border border-amber-300 text-amber-700 rounded font-bold text-[10px] hover:bg-amber-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                        title={isMaxLevel ? "已满级" : `升级消耗: $${upgradeCost?.gold}, 🪵${upgradeCost?.wood}`}
                    >
                        <ArrowUpCircle size={12}/> {isMaxLevel ? "已满级" : "升级设施"}
                    </button>
                    <button
                        onClick={onRelocate}
                        className="py-2 bg-white border border-blue-300 text-blue-700 rounded font-bold text-[10px] hover:bg-blue-50 flex items-center justify-center gap-1"
                    >
                        <Move size={12}/> 搬迁
                    </button>
                </div>
                <button 
                    onClick={onDemolish}
                    className="w-full py-2 bg-white border border-red-300 text-red-600 rounded font-bold text-[10px] hover:bg-red-50 flex items-center justify-center gap-1"
                >
                    <Trash2 size={12}/> 拆除建筑
                </button>
            </div>
        </div>
    );
};
