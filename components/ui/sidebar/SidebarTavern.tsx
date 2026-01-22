
import React from 'react';
import { WorkerData, ResourceState } from '../../../types';
import { TRAITS } from '../../../data/traits';
import { Beer, User, UserPlus } from 'lucide-react';

interface SidebarTavernProps {
    candidates: WorkerData[];
    resources: ResourceState;
    onHireWorker?: (id: string) => void;
}

export const SidebarTavern: React.FC<SidebarTavernProps> = ({ candidates, resources, onHireWorker }) => {
    return (
        <div className="p-4 h-full flex flex-col bg-amber-50">
            <div className="flex items-center gap-2 mb-4 text-amber-900 font-bold border-b border-amber-200 pb-2">
                <Beer size={18}/> 猎头酒馆
            </div>
            <div className="text-xs text-amber-700 mb-4 bg-amber-100 p-2 rounded">
                每7天刷新3名可雇佣员工。
            </div>
            
            <div className="space-y-3 overflow-y-auto custom-scrollbar flex-1">
                {candidates.length > 0 ? (
                    candidates.map((candidate, idx) => (
                        <div key={candidate.id} className="bg-white p-3 rounded shadow-sm border border-amber-200">
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-2">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${candidate.gender === '男' ? 'bg-blue-400' : 'bg-pink-400'}`}>
                                        <User size={14}/>
                                    </div>
                                    <div>
                                        <div className="font-bold text-sm text-gray-800">{candidate.name}</div>
                                        <div className="text-[10px] text-gray-500">{candidate.age}岁 · {candidate.personality}</div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="font-bold text-amber-600 text-sm">${candidate.recruitCost}</div>
                                </div>
                            </div>
                            
                            {candidate.traits && candidate.traits.length > 0 && (
                                <div className="flex gap-1 flex-wrap mb-3">
                                    {candidate.traits.map(tid => {
                                        const t = TRAITS[tid];
                                        return t ? <span key={tid} className={`text-[9px] px-1.5 py-0.5 rounded border ${t.color}`}>{t.name}</span> : null;
                                    })}
                                </div>
                            )}

                            <button
                                id={`sidebar-hire-btn-${idx}`}
                                onClick={() => onHireWorker && onHireWorker(candidate.id)}
                                disabled={resources.gold < candidate.recruitCost || resources.population >= resources.maxPopulation}
                                className="w-full py-1.5 bg-amber-600 text-white rounded text-xs font-bold hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                            >
                                <UserPlus size={12}/> 雇佣
                            </button>
                        </div>
                    ))
                ) : (
                    <div className="text-center text-gray-400 py-10 italic">
                        暂无求职者。<br/>请等待下周刷新。
                    </div>
                )}
            </div>
        </div>
    );
};
