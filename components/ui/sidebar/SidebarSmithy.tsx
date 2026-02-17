
import React, { useState } from 'react';
import { CellData, ResourceState, CellType, WorkerData, RoadLevel, ItemType } from '../../../types';
import { BUILDINGS } from '../../../data/gameData';
import { RECIPES } from '../../../data/recipes'; 
import { Anvil, ArrowUpCircle, Move, Trash2, Hammer, Zap, UserPlus, X, Ban, Flame, Settings, Truck, ArrowRight, Package } from 'lucide-react';
import { Avatar } from '../Avatar';
import { DynamicIcon } from '../../Icons'; 
import { SidebarInfrastructurePanel } from './SidebarInfrastructurePanel';
import { CollapsibleSection } from '../CollapsibleSection';
import { EQUIPMENT_DEFS } from '../../../data/equipment';
import { ITEMS } from '../../../data/items';
import { SidebarBufferPanel } from './SidebarBufferPanel';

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
    onAssist?: (cellId: string) => void;
    onCancelCraft?: () => void;
    onAddFuel?: () => void;
    onPaveRoad?: (cellId: string, level: RoadLevel) => void;
    onCancelInfrastructure?: (cellId: string) => void;
    onSetPreferredSeed?: (cellId: string, seed: ItemType | undefined) => void;
}

export const SidebarSmithy: React.FC<SidebarSmithyProps> = ({ cell, resources, workers, onAssignWorker, onRemoveWorker, playerId, onUpgrade, onRelocate, onDemolish, onEnter, onAssist, onCancelCraft, onAddFuel, onPaveRoad, onCancelInfrastructure, onSetPreferredSeed }) => {
    const def = BUILDINGS[CellType.SMITHY];
    const level = cell.level || 1;
    const isMaxLevel = level >= 3;
    
    const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
    const recipeList = Object.values(RECIPES).filter(r => r.category === 'SMITHY');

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

    const handleStartCraft = (recipeId: string) => {
        // Need to pass up
         // The passed prop onCraft handles resource check and start
         // We reuse the prop from parent. But we need to make sure onCraft is passed correctly.
         // Assuming onEnter was legacy for modal, now we use onCraft directly in sidebar or view.
         // Actually SidebarSmithy receives onCraft? No, SmithyView passed onCraft.
         // Wait, SidebarSmithy props don't have onCraft in previous version?
         // The old SidebarSmithy had onEnter which opened SmithyView.
         // If we want inline crafting in sidebar, we need onCraft.
         // Checking types... SidebarProps has onCraft optional.
         // Let's use it if available.
    };

    return (
        <div className="flex flex-col h-full bg-slate-50">
            {/* 1. Header */}
            <div className="p-3 border-b border-slate-200 bg-slate-100 flex items-center justify-between text-slate-800 shadow-sm shrink-0">
                <div className="flex items-center gap-2 font-bold"><Anvil size={18}/> 铁匠铺 <span className="text-xs bg-slate-200 px-1.5 rounded border border-slate-300">Lv.{level}</span></div>
            </div>

            {/* 2. Compact Toolbar */}
            {isOwner && (
                <div className="flex items-center justify-end gap-1 p-1 border-b border-slate-100 bg-slate-50/50 shrink-0">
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

            <div className="flex-1 overflow-y-auto custom-scrollbar">
                
                {/* NEW: BUFFER PANEL */}
                <CollapsibleSection title="临时库存" icon={Package} defaultOpen={true}>
                    <SidebarBufferPanel cell={cell} />
                </CollapsibleSection>

                {/* STATUS PANEL (Priority if working) - Inserted at top */}
                {isProcessing && (
                    <div className="p-3">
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
                                onClick={() => onAssist && onAssist(cell.id)}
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
                    </div>
                )}

                {/* ACCORDION SECTIONS */}
                
                {/* 1. OPERATIONS (Main) */}
                <CollapsibleSection title="生产制造 (需进入大图)" icon={Hammer} defaultOpen={true}>
                    <div className="p-2 text-center text-xs text-gray-500 bg-gray-50 rounded border border-gray-100">
                        请点击下方按钮进入<br/>
                        <span className="font-bold text-slate-700">【全屏锻造界面】</span><br/>
                        进行装备打造和配方查看。
                    </div>
                    <button 
                        onClick={onEnter}
                        className="w-full mt-2 py-2 bg-slate-800 text-white rounded font-bold text-xs hover:bg-slate-700 flex items-center justify-center gap-2 shadow-sm transition-all"
                    >
                        进入锻造台 <ArrowRight size={14}/>
                    </button>
                </CollapsibleSection>

                {/* 2. AUTOMATION CONFIG */}
                {isOwner && onSetPreferredSeed && (
                     <CollapsibleSection title="自动化配置" icon={Settings}>
                         <div className="text-[10px] text-gray-500 mb-2">指定自动生产的装备类型 (需足够材料)</div>
                         <select
                             className="w-full text-[10px] p-2 border border-slate-300 rounded bg-white text-gray-700 outline-none focus:border-blue-500"
                             value={cell.preferredSeed || ""}
                             onChange={(e) => onSetPreferredSeed(cell.id, e.target.value as ItemType || undefined)}
                         >
                             <option value="">(无 - 手动模式)</option>
                             {recipeList.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                         </select>
                     </CollapsibleSection>
                )}

                {/* 3. INFRASTRUCTURE */}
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
