
import React from 'react';
import { WorkerData, CellData } from '../../../types';
import { Briefcase, Wand2, ChevronRight, Loader2 } from 'lucide-react';
import { Avatar } from '../../ui/Avatar';
import { getStatusLight, getJobName, RARITY_COLORS } from './staffUtils';

interface WorkerListProps {
    workers: WorkerData[];
    grid: CellData[][];
    selectedWorkerId: string | null;
    loadingWorkerIds: Set<string>;
    onSelect: (id: string) => void;
    onGenerateAllResumes: () => void;
}

export const WorkerList: React.FC<WorkerListProps> = ({ 
    workers, grid, selectedWorkerId, loadingWorkerIds, onSelect, onGenerateAllResumes 
}) => {
    const missingBioCount = workers.filter((w: WorkerData) => !w.profile?.bio).length;
    const isGlobalLoading = loadingWorkerIds.size > 0;

    return (
        <div className="w-72 border-r border-slate-200 bg-white flex flex-col shrink-0 shadow-sm z-10">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h2 className="font-bold text-slate-700 flex items-center gap-2 text-sm">
                    <Briefcase size={16} className="text-indigo-600"/> 员工目录
                </h2>
                <div className="flex gap-2 items-center">
                    {missingBioCount > 0 && !isGlobalLoading && (
                        <button 
                            onClick={onGenerateAllResumes}
                            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 p-1.5 rounded-full transition-colors flex items-center justify-center border border-indigo-200"
                            title={`一键补全 ${missingBioCount} 份缺失的履历`}
                        >
                            <Wand2 size={12}/>
                        </button>
                    )}
                    <span className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full font-bold">{workers.length}</span>
                </div>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {workers.map((w: WorkerData) => {
                    const isLoading = loadingWorkerIds.has(w.id);
                    return (
                        <button 
                            key={w.id}
                            id={`staff-list-item-${w.id === selectedWorkerId ? '0' : w.id}`}
                            onClick={() => onSelect(w.id)}
                            className={`w-full p-4 flex items-center gap-4 transition-all border-b border-slate-50 relative
                                ${selectedWorkerId === w.id ? 'bg-indigo-50/50 after:absolute after:left-0 after:top-0 after:bottom-0 after:w-1 after:bg-indigo-600' : 'hover:bg-slate-50'}
                            `}
                        >
                            <div className="relative">
                                {isLoading ? (
                                    <div className="w-[42px] h-[42px] rounded-full border-2 border-dashed border-indigo-300 flex items-center justify-center bg-white animate-spin-slow">
                                        <Loader2 size={20} className="text-indigo-400 animate-spin"/>
                                    </div>
                                ) : (
                                    <Avatar worker={w} size={42} className="rounded-full border border-slate-200 bg-white" />
                                )}
                                {!isLoading && (
                                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${getStatusLight(w)}`}></div>
                                )}
                            </div>
                            <div className="min-w-0 flex-1 text-left">
                                <div className="font-bold text-sm truncate text-slate-800 flex items-center gap-1">
                                    {w.name}
                                    {w.rarity && <span className={`text-[8px] px-1 rounded border font-mono ${RARITY_COLORS[w.rarity] || 'bg-gray-100 text-gray-500 border-gray-200'}`}>{w.rarity}</span>}
                                    {!w.profile?.bio && !isLoading && (
                                        <div className="w-1.5 h-1.5 rounded-full bg-gray-300 ml-1" title="档案缺失"></div>
                                    )}
                                </div>
                                <div className="text-[10px] text-slate-400 font-medium flex items-center gap-2 mt-0.5">
                                    <span className="bg-slate-100 px-1 rounded">Lv.{w.rpg?.level || 1}</span>
                                    <span className="truncate opacity-80">{isLoading ? '数据同步中...' : getJobName(w, grid)}</span>
                                </div>
                            </div>
                            {selectedWorkerId === w.id && <ChevronRight size={14} className="text-indigo-400" />}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};
