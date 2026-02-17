
import React from 'react';
import { CellData, ResourceState, CellType, RoadLevel } from '../../../types';
import { BUILDINGS } from '../../../data/gameData';
import { Swords, ArrowRight, ArrowUpCircle, Move, Trash2, Compass, Flame, Truck } from 'lucide-react';
import { SidebarInfrastructurePanel } from './SidebarInfrastructurePanel';
import { CollapsibleSection } from '../CollapsibleSection';

interface SidebarOperationsCenterProps {
    cell: CellData;
    resources: ResourceState;
    onUpgrade?: () => void;
    onRelocate?: () => void;
    onDemolish?: () => void;
    onEnter?: () => void;
    onAddFuel?: () => void;
    onPaveRoad?: (cellId: string, level: RoadLevel) => void;
    onCancelInfrastructure?: (cellId: string) => void;
    onAssist?: (cellId: string) => void;
    playerId?: string;
}

export const SidebarOperationsCenter: React.FC<SidebarOperationsCenterProps> = ({ cell, resources, onUpgrade, onRelocate, onDemolish, onEnter, onAddFuel, onPaveRoad, onCancelInfrastructure, onAssist, playerId }) => {
    const def = BUILDINGS[CellType.OPERATIONS_CENTER];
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
    const isOwner = playerId && cell.ownerId === playerId;

    return (
        <div className="flex flex-col h-full bg-blue-50">
            {/* 1. Header */}
            <div className="p-3 border-b border-blue-200 bg-blue-100 flex items-center justify-between text-blue-900 shadow-sm shrink-0">
                <div className="flex items-center gap-2 font-bold"><Swords size={18}/> 作战部 <span className="text-xs bg-blue-200 px-1.5 rounded border border-blue-300">Lv.{level}</span></div>
            </div>

            {/* 2. Admin Toolbar */}
            {isOwner && (
                <div className="flex items-center justify-end gap-1 p-1 border-b border-blue-200 bg-blue-50/50 shrink-0">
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
                        disabled={isMaxLevel || !canAfford}
                        className={`p-1.5 rounded transition-all flex items-center gap-1 ${isMaxLevel ? 'text-gray-300' : (canAfford ? 'text-blue-700 hover:bg-white hover:shadow-sm' : 'text-gray-400')}`}
                        title={isMaxLevel ? "已满级" : `升级: $${upgradeCost.gold} 🪵${upgradeCost.wood}`}
                    >
                        <ArrowUpCircle size={14}/>
                    </button>
                    <button
                        onClick={onRelocate}
                        className="p-1.5 rounded text-blue-600 hover:bg-white hover:shadow-sm transition-all"
                        title="搬迁设施"
                    >
                        <Move size={14}/>
                    </button>
                    <button 
                        onClick={onDemolish}
                        className="p-1.5 rounded text-red-500 hover:bg-white hover:shadow-sm transition-all"
                        title="拆除建筑"
                    >
                        <Trash2 size={14}/>
                    </button>
                </div>
            )}

            <div className="flex-1 overflow-y-auto custom-scrollbar">
                
                {/* 1. OPERATIONS */}
                <CollapsibleSection title="探险指挥" icon={Compass} defaultOpen={true}>
                    <div className="bg-white p-4 rounded-lg border border-blue-200 shadow-sm text-center mb-2">
                        <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-3 border-2 border-blue-100 text-blue-600">
                            <Compass size={32}/>
                        </div>
                        <h3 className="font-bold text-blue-800 mb-1">外勤指挥中心</h3>
                        <p className="text-xs text-blue-500/80 mb-4">派遣员工探索副本，寻找稀有物资。</p>
                        
                        <button 
                            onClick={onEnter}
                            className="w-full py-2 bg-blue-600 text-white rounded font-bold text-xs hover:bg-blue-700 flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
                        >
                            进入指挥界面 <ArrowRight size={14}/>
                        </button>
                    </div>

                    <div className="bg-blue-100/50 p-3 rounded-lg border border-blue-200 text-xs text-blue-800">
                        <div className="font-bold mb-1">设施特权</div>
                        <ul className="list-disc list-inside space-y-1 opacity-80">
                            <li>增加同时派遣队伍数量 (当前: 1)</li>
                            <li>解锁更高难度的副本情报 (Lv.{level})</li>
                        </ul>
                    </div>
                </CollapsibleSection>

                 {/* 2. INFRASTRUCTURE */}
                 {isOwner && (
                    <CollapsibleSection title="基础设施" icon={Truck}>
                         <SidebarInfrastructurePanel
                            cell={cell}
                            resources={resources}
                            onPaveRoad={onPaveRoad}
                            onCancelInfrastructure={onCancelInfrastructure}
                            onAssist={onAssist}
                            isOwner={true}
                        />
                    </CollapsibleSection>
                )}
            </div>
        </div>
    );
};
