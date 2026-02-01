
import React from 'react';
import { CellData, ResourceState, CellType } from '../../../types';
import { BUILDINGS } from '../../../data/gameData';
import { Swords, ArrowRight, ArrowUpCircle, Move, Trash2, Compass } from 'lucide-react';

interface SidebarOperationsCenterProps {
    cell: CellData;
    resources: ResourceState;
    onUpgrade?: () => void;
    onRelocate?: () => void;
    onDemolish?: () => void;
    onEnter?: () => void;
}

export const SidebarOperationsCenter: React.FC<SidebarOperationsCenterProps> = ({ cell, resources, onUpgrade, onRelocate, onDemolish, onEnter }) => {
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

    return (
        <div className="flex flex-col h-full bg-blue-50">
            {/* Header */}
            <div className="p-4 border-b border-blue-200 bg-blue-100 flex items-center justify-center text-blue-900 shadow-sm relative">
                <div className="flex items-center gap-2 font-bold"><Swords size={18}/> 作战部 <span className="text-xs bg-blue-200 px-1.5 rounded border border-blue-300">Lv.{level}</span></div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div className="bg-white p-4 rounded-lg border border-blue-200 shadow-sm text-center">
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
                    <div className="font-bold mb-1">升级收益</div>
                    <ul className="list-disc list-inside space-y-1 opacity-80">
                        <li>增加同时派遣队伍数量 (当前: 1)</li>
                        <li>解锁更高难度的副本情报</li>
                    </ul>
                </div>
            </div>

            {/* Footer Actions */}
            <div className="border-t border-blue-200 p-4 bg-blue-100/50 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={onUpgrade}
                        disabled={isMaxLevel || !canAfford}
                        className="py-2 bg-white border border-blue-300 text-blue-700 rounded font-bold text-[10px] hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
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
