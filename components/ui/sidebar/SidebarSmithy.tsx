
import React, { useState } from 'react';
import { CellData, ResourceState, CellType, WorkerData } from '../../../types';
import { BUILDINGS } from '../../../data/gameData';
import { Anvil, ArrowRight, ArrowUpCircle, Move, Trash2, Hammer, Zap, UserPlus, X, Ban } from 'lucide-react';
import { Avatar } from '../Avatar';

interface SidebarSmithyProps {
    cell: CellData;
    resources: ResourceState;
    workers: WorkerData[];
    onAssignWorker: (cellId: string) => void;
    onRemoveWorker?: (workerId: string) => void;
    playerId: string;
    onUpgrade?: () => void;
    onRelocate?: () => void;
    onDemolish?: () => void;
    onEnter?: () => void;
    onAssist?: () => void;
    onCancelCraft?: () => void; // New Prop
}

export const SidebarSmithy: React.FC<SidebarSmithyProps> = ({ cell, resources, workers, onAssignWorker, onRemoveWorker, playerId, onUpgrade, onRelocate, onDemolish, onEnter, onAssist, onCancelCraft }) => {
    const def = BUILDINGS[CellType.SMITHY];
    const level = cell.level || 1;
    const isMaxLevel = level >= 3;

    // Calculate Upgrade Cost
    let upgradeCost = { gold: 0, wood: 0 };
    if (def) {
        if (def.upgradeCosts && def.upgradeCosts[level - 1]) {
            upgradeCost = def.upgradeCosts[level - 1];
        } else {
            upgradeCost = { 
                gold: def.cost.gold * (level + 1), 
                wood: def.cost.wood * (level + 1)
            };
        }
    }

    const canAffordUpgrade = resources.gold >= upgradeCost.gold && resources.wood >= upgradeCost.wood;

    // Processing State
    const isProcessing = cell.processingData?.isWorking;
    const progress = cell.processingData 
        ? Math.floor((cell.processingData.currentProgress / cell.processingData.maxProgress) * 100) 
        : 0;

    // Worker Management
    const assignedWorkerIds = cell.workerIds || (cell.workerId ? [cell.workerId] : []);
    const assignedWorkers = assignedWorkerIds.map(id => workers.find(w => w.id === id)).filter(Boolean) as WorkerData[];
    
    const mergeSize = cell.mergeData ? (cell.mergeData.width * cell.mergeData.height) : 1;
    const workerCapacity = (def?.workerCapacity || 1) * mergeSize;
    const canAddWorker = assignedWorkers.length < workerCapacity;
    const isOwner = playerId && cell.ownerId === playerId;

    return (
        <div className="flex flex-col h-full bg-slate-50">
            {/* 1. Header */}
            <div className="p-3 border-b border-slate-200 bg-slate-100 flex items-center justify-between text-slate-800 shadow-sm shrink-0">
                <div className="flex items-center gap-2 font-bold"><Anvil size={18}/> 铁匠铺 <span className="text-xs bg-slate-200 px-1.5 rounded border border-slate-300">Lv.{level}</span></div>
            </div>

            {/* 2. Compact Toolbar */}
            {isOwner && (
                <div className="flex items-center justify-end gap-1 p-1 border-b border-slate-100 bg-slate-50/50 shrink-0">
                    <button
                        onClick={onUpgrade}
                        disabled={isMaxLevel || !canAffordUpgrade}
                        className={`p-1.5 rounded transition-all flex items-center gap-1 ${isMaxLevel ? 'text-gray-300' : (canAffordUpgrade ? 'text-slate-700 hover:bg-white hover:shadow-sm' : 'text-gray-400')}`}
                        title={isMaxLevel ? "已满级" : `升级: $${upgradeCost.gold} 🪵${upgradeCost.wood}`}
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

            {/* 3. Horizontal Worker Row */}
            <div className="flex items-center gap-2 p-2 border-b border-slate-100 bg-white overflow-x-auto no-scrollbar shrink-0 min-h-[50px]">
                {assignedWorkers.length > 0 ? (
                    assignedWorkers.map(w => (
                        <div key={w.id} className="relative group shrink-0">
                            <Avatar worker={w} size={32} className="bg-slate-50 border border-slate-100"/>
                            {isOwner && onRemoveWorker && (
                                <button 
                                    onClick={() => onRemoveWorker(w.id)}
                                    className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm z-10 hover:scale-110"
                                    title="撤回"
                                >
                                    <X size={10}/>
                                </button>
                            )}
                        </div>
                    ))
                ) : (
                    <span className="text-[10px] text-gray-300 italic pl-1">暂无铁匠</span>
                )}

                {isOwner && canAddWorker && (
                    <button 
                        onClick={() => onAssignWorker(cell.id)}
                        className="w-8 h-8 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 hover:border-slate-500 hover:text-slate-600 hover:bg-slate-50 transition-all shrink-0"
                        title="指派铁匠"
                    >
                        <UserPlus size={14}/>
                    </button>
                )}
            </div>

            <div className="flex-1 overflow-hidden flex flex-col p-3 gap-3">
                {/* PROCESSING STATUS */}
                {isProcessing ? (
                    <div className="bg-white border-2 border-blue-300 rounded-lg p-4 shadow-md animate-in fade-in zoom-in-95">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center animate-pulse">
                                <Hammer size={20} className="text-blue-600"/>
                            </div>
                            <div>
                                <div className="font-bold text-gray-800 text-sm">正在锻造...</div>
                                <div className="text-[10px] text-gray-500">铁匠正在挥汗如雨</div>
                            </div>
                        </div>
                        
                        <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden mb-2">
                            <div className="h-full bg-blue-600 transition-all duration-300" style={{width: `${progress}%`}}></div>
                        </div>
                        <div className="text-right text-[10px] font-mono text-gray-500 mb-4">{progress}%</div>

                        <button 
                            onClick={onAssist}
                            disabled={resources.stamina < 5}
                            className="w-full py-2 bg-blue-600 text-white rounded font-bold text-xs hover:bg-blue-700 disabled:opacity-50 disabled:bg-gray-400 flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
                        >
                            <Zap size={14} className="fill-yellow-300 text-yellow-300"/> 协助锻造 (-5⚡)
                        </button>

                        {onCancelCraft && (
                            <button
                                onClick={onCancelCraft}
                                className="w-full mt-2 py-1 bg-white border border-red-200 text-red-500 rounded text-[10px] font-bold hover:bg-red-50 flex items-center justify-center gap-1 transition-all"
                            >
                                <Ban size={12}/> 取消制作 (返还材料)
                            </button>
                        )}
                    </div>
                ) : (
                    /* Default Info Card */
                    <div className="flex-1 flex flex-col items-center justify-center">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center max-w-[240px]">
                            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-white shadow-inner">
                                <Hammer size={40} className="text-slate-600 opacity-80"/>
                            </div>
                            <h3 className="font-bold text-slate-700 mb-2">装备锻造中心</h3>
                            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                                在这里打造武器、护甲和工具，<br/>为探险队提供强力支援。
                            </p>
                            
                            <button 
                                onClick={onEnter}
                                className="w-full py-3 bg-slate-800 text-white rounded-lg font-bold text-xs hover:bg-slate-700 flex items-center justify-center gap-2 shadow-lg hover:shadow-slate-300/50 transition-all active:scale-95"
                            >
                                进入锻造台 <ArrowRight size={14}/>
                            </button>
                        </div>
                    </div>
                )}

                {!isProcessing && (
                    <div className="bg-slate-100 p-3 rounded-lg border border-slate-200 text-xs text-slate-500 shrink-0">
                        <div className="font-bold text-slate-700 mb-1">设施加成</div>
                        <ul className="list-disc list-inside space-y-1">
                            <li>解锁更高级的图纸 (Lv.{level})</li>
                            <li>减少锻造体力消耗</li>
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
};
