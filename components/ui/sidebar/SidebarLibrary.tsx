
import React, { useState } from 'react';
import { WorkerData, ResourceState, ItemType, CellData, RoadLevel } from '../../../types';
import { ITEMS } from '../../../data/items';
import { SKILLS } from '../../../data/skills';
import { BookOpen, User, Check, AlertCircle, Sparkles, ArrowUpCircle, Move, Trash2, Flame, Truck } from 'lucide-react';
import { DynamicIcon } from '../../Icons';
import { SidebarInfrastructurePanel } from './SidebarInfrastructurePanel';
import { CollapsibleSection } from '../CollapsibleSection';

interface SidebarLibraryProps {
    cell?: CellData;
    workers: WorkerData[];
    resources: ResourceState;
    onTrainWorker: (workerId: string, bookItemId: string) => void;
    onUpgrade?: () => void;
    onRelocate?: () => void;
    onDemolish?: () => void;
    onAddFuel?: () => void;
    onPaveRoad?: (cellId: string, level: RoadLevel) => void;
    onCancelInfrastructure?: (cellId: string) => void;
    onAssist?: (cellId: string) => void;
    playerId?: string;
}

export const SidebarLibrary: React.FC<SidebarLibraryProps> = ({ cell, workers, resources, onTrainWorker, onUpgrade, onRelocate, onDemolish, onAddFuel, playerId, onPaveRoad, onCancelInfrastructure, onAssist }) => {
    const [selectedWorkerId, setSelectedWorkerId] = useState<string>("");
    
    // 1. Filter Skill Books from Inventory
    const availableBooks = Object.keys(resources.inventory).filter(itemId => {
        const item = ITEMS[itemId];
        return item && item.learnSkillId && (resources.inventory[itemId as ItemType] || 0) > 0;
    });

    const selectedWorker = workers.find(w => w.id === selectedWorkerId);

    const handleTrain = (bookItemId: string) => {
        if (!selectedWorkerId) return;
        onTrainWorker(selectedWorkerId, bookItemId);
    };
    
    const isOwner = playerId && cell?.ownerId === playerId;

    return (
        <div className="flex flex-col h-full bg-[#f8f9fa]">
            <div className="p-3 border-b border-gray-200 bg-white flex items-center justify-between shadow-sm shrink-0">
                <div className="font-bold flex items-center gap-2 text-indigo-700">
                    <BookOpen size={18}/> 技能训练场
                </div>
            </div>
            
            {/* Admin Toolbar */}
            {isOwner && cell && (
                <div className="flex items-center justify-end gap-1 p-1 border-b border-gray-200 bg-gray-50/50 shrink-0">
                    {onAddFuel && (
                        <button
                            onClick={onAddFuel}
                            className={`p-1.5 rounded transition-all flex items-center gap-1 ${
                                (cell.fuelAmount || 0) > 0 ? 'text-orange-500 hover:bg-orange-50' : 'text-gray-300 hover:text-orange-400'
                            }`}
                            title={`添加柴火 (当前: ${cell.fuelAmount || 0}/20)`}
                        >
                            <Flame size={14} className={(cell.fuelAmount || 0) > 0 ? "fill-orange-500" : ""} />
                        </button>
                    )}
                    <button
                        onClick={onUpgrade}
                        className="p-1.5 rounded transition-all text-gray-400 hover:bg-white hover:shadow-sm" // Logic simplified for library as it has no upgrades yet
                        title="升级"
                    >
                        <ArrowUpCircle size={14}/>
                    </button>
                    <button
                        onClick={onRelocate}
                        className="p-1.5 rounded text-blue-600 hover:bg-white hover:shadow-sm transition-all"
                        title="搬迁"
                    >
                        <Move size={14}/>
                    </button>
                    <button 
                        onClick={onDemolish}
                        className="p-1.5 rounded text-red-500 hover:bg-white hover:shadow-sm transition-all"
                        title="拆除"
                    >
                        <Trash2 size={14}/>
                    </button>
                </div>
            )}

            <div className="flex-1 overflow-y-auto custom-scrollbar">
                
                {/* 1. TRAINING */}
                <CollapsibleSection title="技能学习" icon={Sparkles} defaultOpen={true}>
                    <p className="text-xs text-gray-500 leading-relaxed bg-indigo-50 p-2 rounded border border-indigo-100 mb-4">
                        消耗库存中的<span className="font-bold text-indigo-600">技能书</span>，让员工习得新的战斗技能。
                    </p>

                    {/* A. Select Worker */}
                    <div className="mb-4">
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">选择受训员工</label>
                        <div className="relative">
                            <select 
                                value={selectedWorkerId} 
                                onChange={(e) => setSelectedWorkerId(e.target.value)}
                                className="w-full p-2 pl-8 border border-gray-300 rounded text-sm bg-white focus:border-indigo-500 outline-none appearance-none cursor-pointer hover:border-indigo-300 transition-colors"
                            >
                                <option value="">-- 请选择学员 --</option>
                                {workers.map(w => (
                                    <option key={w.id} value={w.id}>
                                        {w.name} (Lv.{w.rpg?.level || 1})
                                    </option>
                                ))}
                            </select>
                            <User size={14} className="absolute left-2.5 top-2.5 text-gray-400 pointer-events-none"/>
                        </div>
                    </div>

                    {/* B. Worker Status Preview */}
                    {selectedWorker && selectedWorker.rpg && (
                        <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm text-xs space-y-2 animate-in fade-in slide-in-from-top-2 mb-4">
                            <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                                <span className="text-gray-500">当前技能槽:</span>
                                <span className={`font-bold ${selectedWorker.rpg.activeSkills.length >= 4 ? 'text-red-500' : 'text-green-600'}`}>
                                    {selectedWorker.rpg.activeSkills.length} / 4
                                </span>
                            </div>
                            <div className="flex gap-2 flex-wrap">
                                {selectedWorker.rpg.activeSkills.length > 0 ? (
                                    selectedWorker.rpg.activeSkills.map(sid => (
                                        <span key={sid} className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded border border-indigo-100 flex items-center gap-1 font-bold shadow-sm">
                                            <DynamicIcon name={SKILLS[sid]?.iconName || 'Zap'} size={10}/>
                                            {SKILLS[sid]?.name || sid}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-gray-400 italic flex items-center gap-1"><AlertCircle size={12}/> 暂无技能</span>
                                )}
                            </div>
                        </div>
                    )}

                    {/* C. Book List */}
                    <div className="flex flex-col min-h-0">
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">可用教材</label>
                        <div className="space-y-2 border border-gray-200 rounded-lg bg-white p-2 shadow-inner">
                            {availableBooks.length === 0 ? (
                                <div className="text-center text-gray-400 py-10 flex flex-col items-center h-full justify-center">
                                    <div className="bg-gray-100 p-3 rounded-full mb-2">
                                        <BookOpen size={24} className="opacity-30"/>
                                    </div>
                                    <span className="text-xs font-bold">库存中没有技能书</span>
                                    <span className="text-[10px] mt-1 opacity-70">请去探险或开宝箱获取。</span>
                                </div>
                            ) : (
                                availableBooks.map(bookId => {
                                    const item = ITEMS[bookId];
                                    const skillId = item.learnSkillId;
                                    const alreadyLearned = selectedWorker?.rpg?.activeSkills.includes(skillId || '');
                                    const isFull = (selectedWorker?.rpg?.activeSkills.length || 0) >= 4;
                                    
                                    return (
                                        <div key={bookId} className="p-3 border border-gray-200 rounded hover:border-indigo-300 transition-all group relative bg-white hover:shadow-md">
                                            <div className="flex gap-3 items-start">
                                                <div className="w-10 h-10 bg-indigo-50 rounded flex items-center justify-center text-indigo-500 border border-indigo-100 group-hover:bg-indigo-100 transition-colors">
                                                    <DynamicIcon name={item.iconName} size={20}/>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-bold text-gray-800 text-xs flex justify-between items-center">
                                                        <span>{item.name}</span>
                                                        <span className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-500 text-[10px] font-mono border border-gray-200">x{resources.inventory[bookId as ItemType]}</span>
                                                    </div>
                                                    <div className="text-[10px] text-gray-500 mt-1 line-clamp-2 leading-relaxed">{item.description}</div>
                                                </div>
                                            </div>
                                            
                                            {/* Action Overlay */}
                                            <div className="mt-3 flex justify-end">
                                                {selectedWorker ? (
                                                    alreadyLearned ? (
                                                        <span className="text-[10px] text-green-600 font-bold flex items-center gap-1 bg-green-50 px-2 py-1 rounded border border-green-100">
                                                            <Check size={12}/> 已学会
                                                        </span>
                                                    ) : isFull ? (
                                                        <span className="text-[10px] text-red-500 font-bold bg-red-50 px-2 py-1 rounded border border-red-100">
                                                            技能槽已满
                                                        </span>
                                                    ) : (
                                                        <button 
                                                            onClick={() => handleTrain(bookId)}
                                                            className="px-4 py-1.5 bg-indigo-600 text-white rounded text-xs font-bold hover:bg-indigo-700 shadow-sm active:scale-95 transition-all flex items-center gap-1"
                                                        >
                                                            <Sparkles size={12}/> 学习技能
                                                        </button>
                                                    )
                                                ) : (
                                                    <span className="text-[10px] text-gray-400 bg-gray-50 px-2 py-1 rounded">请先选择员工</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </CollapsibleSection>

                 {/* 2. INFRASTRUCTURE */}
                 {cell && isOwner && (
                    <CollapsibleSection title="基础设施" icon={Truck}>
                         <SidebarInfrastructurePanel
                            cell={cell}
                            resources={resources}
                            onPaveRoad={onPaveRoad}
                            onCancelInfrastructure={onCancelInfrastructure}
                            onAssist={onAssist}
                            isOwner={isOwner}
                        />
                    </CollapsibleSection>
                )}
            </div>
        </div>
    );
};
