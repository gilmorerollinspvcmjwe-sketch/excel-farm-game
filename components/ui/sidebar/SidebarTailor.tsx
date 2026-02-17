
import React, { useState } from 'react';
import { CellData, ResourceState, CellType, WorkerData, RoadLevel, ItemType } from '../../../types';
import { RECIPES } from '../../../data/recipes';
import { ITEMS } from '../../../data/items';
import { EQUIPMENT_DEFS } from '../../../data/equipment';
import { BUILDINGS } from '../../../data/gameData';
import { Scissors, ArrowUpCircle, Move, Trash2, Zap, Clock, UserPlus, Shirt, X, Thermometer, Ban, Flame, Settings, Truck, Package } from 'lucide-react';
import { Avatar } from '../Avatar';
import { DynamicIcon } from '../../Icons';
import { SidebarInfrastructurePanel } from './SidebarInfrastructurePanel';
import { CollapsibleSection } from '../CollapsibleSection';
import { SidebarBufferPanel } from './SidebarBufferPanel';

interface SidebarTailorProps {
    cell: CellData;
    resources: ResourceState;
    workers: WorkerData[];
    onAssignWorker: (cellId: string) => void;
    onRemoveWorker?: (workerId: string) => void;
    playerId: string;
    onUpgrade?: () => void;
    onRelocate?: () => void;
    onDemolish?: () => void;
    onCraft: (recipeId: string) => void;
    onAssist?: (cellId: string) => void;
    onCancelCraft?: () => void;
    onAddFuel?: () => void;
    onPaveRoad?: (cellId: string, level: RoadLevel) => void;
    onCancelInfrastructure?: (cellId: string) => void;
    onSetPreferredSeed?: (cellId: string, seed: ItemType | undefined) => void;
}

export const SidebarTailor: React.FC<SidebarTailorProps> = ({ cell, resources, workers, onAssignWorker, onRemoveWorker, playerId, onUpgrade, onRelocate, onDemolish, onCraft, onAssist, onCancelCraft, onAddFuel, onPaveRoad, onCancelInfrastructure, onSetPreferredSeed }) => {
    const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);

    // Filter recipes for TAILOR category
    const tailorRecipes = Object.values(RECIPES).filter(r => r.category === 'TAILOR');

    const selectedRecipe = selectedRecipeId ? RECIPES[selectedRecipeId] : null;
    const outputItemDef = selectedRecipe ? ITEMS[selectedRecipe.outputItemId] : null;
    const outputEquipDef = selectedRecipe ? EQUIPMENT_DEFS[selectedRecipe.outputItemId] : null;
    
    const outputName = outputEquipDef?.name || outputItemDef?.name || selectedRecipe?.outputItemId;
    const outputIcon = outputEquipDef?.iconName || outputItemDef?.iconName || 'HelpCircle';
    const outputDesc = outputEquipDef?.description || outputItemDef?.description;

    const def = BUILDINGS[CellType.TAILOR];
    const level = cell.level || 1;
    const isMaxLevel = level >= 3;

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

    const handleStartCraft = () => {
        if (!selectedRecipeId) return;
        onCraft(selectedRecipeId);
    };

    const isProcessing = cell.processingData?.isWorking;
    const progress = cell.processingData 
        ? Math.floor((cell.processingData.currentProgress / cell.processingData.maxProgress) * 100) 
        : 0;

    const assignedWorkerIds = cell.workerIds || (cell.workerId ? [cell.workerId] : []);
    const assignedWorkers = assignedWorkerIds.map(id => workers.find(w => w.id === id)).filter(Boolean) as WorkerData[];
    
    const mergeSize = cell.mergeData ? (cell.mergeData.width * cell.mergeData.height) : 1;
    const workerCapacity = (def?.workerCapacity || 1) * mergeSize;
    const canAddWorker = assignedWorkers.length < workerCapacity;
    const isOwner = playerId && cell.ownerId === playerId;

    return (
        <div className="flex flex-col h-full bg-[#fdf2f8]">
            {/* 1. Header */}
            <div className="p-3 border-b border-pink-200 bg-pink-50 flex items-center justify-between text-pink-900 shadow-sm shrink-0">
                <div className="flex items-center gap-2 font-bold"><Scissors size={18}/> 裁缝铺 <span className="text-xs bg-pink-200 px-1.5 rounded border border-pink-300">Lv.{level}</span></div>
            </div>

            {/* 2. Compact Toolbar */}
            {isOwner && (
                <div className="flex items-center justify-end gap-1 p-1 border-b border-pink-100 bg-pink-50/50 shrink-0">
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
                        className={`p-1.5 rounded transition-all flex items-center gap-1 ${isMaxLevel ? 'text-gray-300' : (canAffordUpgrade ? 'text-pink-700 hover:bg-white hover:shadow-sm' : 'text-gray-400')}`}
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
            <div className="flex items-center gap-2 p-2 border-b border-pink-100 bg-white overflow-x-auto no-scrollbar shrink-0 min-h-[50px]">
                {assignedWorkers.length > 0 ? (
                    assignedWorkers.map(w => (
                        <div key={w.id} className="relative group shrink-0">
                            <Avatar worker={w} size={32} className="bg-pink-50 border border-pink-100"/>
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
                    <span className="text-[10px] text-gray-300 italic pl-1">暂无裁缝</span>
                )}

                {isOwner && canAddWorker && (
                    <button 
                        onClick={() => onAssignWorker(cell.id)}
                        className="w-8 h-8 rounded-full border-2 border-dashed border-pink-200 flex items-center justify-center text-pink-300 hover:border-pink-400 hover:text-pink-500 hover:bg-pink-50 transition-all shrink-0"
                        title="指派裁缝"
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

                {/* PROCESSING STATUS */}
                {isProcessing && (
                   <div className="p-3">
                        <div className="bg-white border-2 border-pink-300 rounded-lg p-4 shadow-md animate-in fade-in zoom-in-95">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center animate-pulse">
                                    <Scissors size={20} className="text-pink-600"/>
                                </div>
                                <div>
                                    <div className="font-bold text-gray-800 text-sm">正在缝制...</div>
                                    <div className="text-[10px] text-gray-500">裁缝正在穿针引线</div>
                                </div>
                            </div>
                            
                            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden mb-2">
                                <div className="h-full bg-pink-500 transition-all duration-300" style={{width: `${progress}%`}}></div>
                            </div>
                            <div className="text-right text-[10px] font-mono text-gray-500 mb-4">{progress}%</div>

                            <button 
                                onClick={() => onAssist && onAssist(cell.id)}
                                disabled={resources.stamina < 5}
                                className="w-full py-2 bg-pink-600 text-white rounded font-bold text-xs hover:bg-pink-700 disabled:opacity-50 disabled:bg-gray-400 flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
                            >
                                <Zap size={14} className="fill-yellow-300 text-yellow-300"/> 协助缝制 (-5⚡)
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

                {/* 1. CRAFTING */}
                {!isProcessing && (
                     <CollapsibleSection title="缝纫清单" icon={Shirt} defaultOpen={true}>
                         <div className="space-y-1 pr-1">
                             {tailorRecipes.length > 0 ? (
                                tailorRecipes.map(recipe => {
                                    const isSelected = selectedRecipeId === recipe.id;
                                    const rOutDef = EQUIPMENT_DEFS[recipe.outputItemId] || ITEMS[recipe.outputItemId];
                                    const rIcon = rOutDef?.iconName || 'HelpCircle';
                                    
                                    return (
                                        <button
                                            key={recipe.id}
                                            onClick={() => setSelectedRecipeId(recipe.id)}
                                            className={`w-full flex items-center gap-3 p-2 rounded-lg border text-left transition-all
                                                ${isSelected 
                                                    ? 'bg-pink-50 border-pink-300 ring-1 ring-pink-200 shadow-sm z-10' 
                                                    : 'bg-white border-gray-100 hover:border-pink-200 hover:bg-pink-50'}
                                            `}
                                        >
                                            <div className={`w-8 h-8 flex items-center justify-center rounded bg-white border shrink-0 ${isSelected ? 'border-pink-200' : 'border-gray-100'}`}>
                                                <DynamicIcon name={rIcon} size={16} className="text-gray-600"/>
                                            </div>
                                            <div>
                                                <div className="font-bold text-xs text-gray-800">{rOutDef?.name || recipe.outputItemId}</div>
                                                <div className="text-[9px] text-gray-400 truncate w-40">{recipe.description}</div>
                                            </div>
                                        </button>
                                    );
                                })
                            ) : (
                                <div className="text-center text-gray-400 py-4 text-xs">暂无裁缝配方。</div>
                            )}
                        </div>

                        {/* Selected Detail */}
                        {selectedRecipe && (
                            <div className="bg-white border-t border-pink-200 pt-3 mt-3">
                                {outputEquipDef?.warmth && (
                                     <div className="mb-2 flex justify-end">
                                        <span className="inline-flex items-center gap-1 text-[9px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-bold border border-orange-200">
                                             <Thermometer size={10}/> 抗寒 +{outputEquipDef.warmth}°
                                        </span>
                                     </div>
                                )}

                                <div className="text-[10px] font-bold text-gray-400 uppercase mb-2">所需材料</div>
                                <div className="grid grid-cols-2 gap-2 mb-3">
                                    {selectedRecipe.inputs.map((input, idx) => {
                                        const stock = resources.inventory[input.item] || 0;
                                        const hasEnough = stock >= input.count;
                                        const itemDef = ITEMS[input.item];
                                        return (
                                            <div key={idx} className={`flex justify-between items-center text-[10px] p-1 rounded border ${hasEnough ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                                                <span className="truncate">{itemDef?.name || input.item}</span>
                                                <span className={`font-mono ${hasEnough ? 'text-green-600' : 'text-red-500'}`}>
                                                    {stock}/{input.count}
                                                </span>
                                            </div>
                                        )
                                    })}
                                </div>

                                <button 
                                    onClick={handleStartCraft}
                                    disabled={selectedRecipe.inputs.some(i => (resources.inventory[i.item] || 0) < i.count)}
                                    className="w-full py-2 bg-pink-600 text-white rounded-lg font-bold text-xs hover:bg-pink-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all"
                                >
                                    <Shirt size={14}/>
                                    开始缝制 ({selectedRecipe.craftTime || 60}s)
                                </button>
                            </div>
                        )}
                    </CollapsibleSection>
                )}

                 {/* 2. AUTOMATION */}
                 {isOwner && onSetPreferredSeed && (
                     <CollapsibleSection title="自动化配置" icon={Settings}>
                         <div className="text-[10px] text-gray-500 mb-2">指定自动缝纫的物品 (需足够材料)</div>
                         <select
                             className="w-full text-[10px] p-2 border border-pink-200 rounded bg-white text-gray-700 outline-none focus:border-pink-500"
                             value={cell.preferredSeed || ""}
                             onChange={(e) => onSetPreferredSeed(cell.id, e.target.value as ItemType || undefined)}
                         >
                             <option value="">(无 - 手动模式)</option>
                             {tailorRecipes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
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
