
import React, { useState } from 'react';
import { CellData, ResourceState, CellType, WorkerData } from '../../../types';
import { BUILDINGS } from '../../../data/gameData';
import { Anvil, ArrowRight, ArrowUpCircle, Move, Trash2, Hammer, Zap, Clock, Users, UserPlus, MinusCircle, UserMinus } from 'lucide-react';
import { Avatar } from '../Avatar';

interface SidebarSmithyProps {
    cell: CellData;
    resources: ResourceState;
    workers: WorkerData[];
    onAssignWorker: (cellId: string) => void;
    onRemoveWorker?: (workerId: string) => void; // Added
    playerId: string;
    onUpgrade?: () => void;
    onRelocate?: () => void;
    onDemolish?: () => void;
    onEnter?: () => void;
    onAssist?: () => void;
}

export const SidebarSmithy: React.FC<SidebarSmithyProps> = ({ cell, resources, workers, onAssignWorker, onRemoveWorker, playerId, onUpgrade, onRelocate, onDemolish, onEnter, onAssist }) => {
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

    const canAfford = resources.gold >= upgradeCost.gold && resources.wood >= upgradeCost.wood;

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
            {/* Header */}
            <div className="p-4 border-b border-slate-200 bg-slate-100 flex items-center justify-between text-slate-800 shadow-sm">
                <div className="flex items-center gap-2 font-bold"><Anvil size={18}/> 铁匠铺 <span className="text-xs bg-slate-200 px-1.5 rounded border border-slate-300">Lv.{level}</span></div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                
                {/* WORKER PANEL */}
                <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                    <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-gray-700 flex items-center gap-1 text-xs"><Users size={12}/> 铁匠分配</span>
                        <span className="text-[10px] text-gray-500">{assignedWorkers.length} / {workerCapacity}</span>
                    </div>

                    <div className="space-y-2 mb-2">
                        {assignedWorkers.length > 0 ? (
                            assignedWorkers.map(w => (
                                <div key={w.id} className="flex justify-between items-center bg-slate-100 p-2 rounded border border-slate-200 shadow-sm">
                                    <div className="flex items-center gap-2">
                                        <Avatar worker={w} size={24} className="bg-white"/>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-blue-700 text-[10px]">{w.name}</span>
                                            <span className="text-[9px] text-gray-400">Lv.{w.rpg?.level || 1}</span>
                                        </div>
                                    </div>
                                    {isOwner && onRemoveWorker && (
                                        <button 
                                            onClick={() => onRemoveWorker(w.id)} 
                                            className="text-red-500 hover:bg-red-50 p-1 rounded transition-colors" 
                                            title="调离岗位"
                                        >
                                            <UserMinus size={14}/>
                                        </button>
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="text-center text-gray-300 italic text-[10px] py-1">暂无铁匠</div>
                        )}
                    </div>

                    <button 
                        onClick={() => onAssignWorker(cell.id)}
                        disabled={!isOwner || !canAddWorker || workers.filter(w => !w.assignedCellId).length === 0}
                        className={`w-full py-1.5 rounded text-[10px] border flex justify-center items-center gap-2 font-bold transition-all
                            ${isOwner && canAddWorker && workers.filter(w => !w.assignedCellId).length > 0 ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}
                        `}
                    >
                        <UserPlus size={12}/> {canAddWorker ? (isOwner ? `分配空闲员工` : '仅限主人操作') : '人手已满'}
                    </button>
                </div>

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
                    </div>
                ) : (
                    /* Default Info Card */
                    <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 border-2 border-slate-200">
                            <Hammer size={32} className="text-slate-600"/>
                        </div>
                        <h3 className="font-bold text-slate-700 mb-1">装备锻造中心</h3>
                        <p className="text-xs text-slate-500 mb-4">打造武器、护甲以武装你的探险队。</p>
                        
                        <button 
                            onClick={onEnter}
                            className="w-full py-2 bg-slate-800 text-white rounded font-bold text-xs hover:bg-slate-700 flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
                        >
                            进入锻造台 <ArrowRight size={14}/>
                        </button>
                    </div>
                )}

                <div className="bg-slate-100 p-3 rounded-lg border border-slate-200 text-xs text-slate-500">
                    <div className="font-bold text-slate-700 mb-1">设施加成</div>
                    <ul className="list-disc list-inside space-y-1">
                        <li>解锁更高级的图纸 (Lv.{level})</li>
                        <li>减少锻造体力消耗</li>
                    </ul>
                </div>
            </div>

            {/* Footer Actions */}
            <div className="border-t border-slate-200 p-4 bg-slate-100 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={onUpgrade}
                        disabled={isMaxLevel || !canAfford}
                        className="py-2 bg-white border border-slate-300 text-slate-700 rounded font-bold text-[10px] hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                        title={isMaxLevel ? "已满级" : `升级消耗: $${upgradeCost.gold}, 🪵${upgradeCost.wood}`}
                    >
                        <ArrowUpCircle size={12}/> {isMaxLevel ? "已满级" : "升级"}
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
