
import React, { useState } from 'react';
import { CellData, ResourceState, RecipeDef, FoodTag, CellType, WorkerData, RoadLevel, ItemType } from '../../../types';
import { RECIPES, FOOD_TAGS } from '../../../data/recipes';
import { ITEMS } from '../../../data/items';
import { BUILDINGS } from '../../../data/gameData';
import { ChefHat, Flame, Utensils, AlertCircle, ArrowUpCircle, Move, Trash2, Zap, HelpCircle, UserPlus, X, Ban, Settings, Truck, Package } from 'lucide-react';
import { DynamicIcon } from '../../Icons';
import { Avatar } from '../Avatar';
import { SidebarInfrastructurePanel } from './SidebarInfrastructurePanel';
import { CollapsibleSection } from '../CollapsibleSection';
import { SidebarBufferPanel } from './SidebarBufferPanel';

interface SidebarKitchenProps {
    cell: CellData;
    resources: ResourceState;
    workers: WorkerData[]; 
    onAssignWorker: (cellId: string) => void; 
    onRemoveWorker?: (workerId: string) => void; 
    playerId: string; 
    onCraft: (recipeId: string) => void;
    onUpgrade?: () => void;
    onRelocate?: () => void;
    onDemolish?: () => void;
    onAssist?: (cellId: string) => void;
    onCancelCraft?: () => void; 
    onAddFuel?: () => void;
    onPaveRoad?: (cellId: string, level: RoadLevel) => void;
    onCancelInfrastructure?: (cellId: string) => void;
    onSetPreferredSeed?: (cellId: string, seed: ItemType | undefined) => void;
}

export const SidebarKitchen: React.FC<SidebarKitchenProps> = ({ cell, resources, workers, onAssignWorker, onRemoveWorker, playerId, onCraft, onUpgrade, onRelocate, onDemolish, onAssist, onCancelCraft, onAddFuel, onPaveRoad, onCancelInfrastructure, onSetPreferredSeed }) => {
    const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);

    const recipeList = Object.values(RECIPES).filter(r => r.category === 'KITCHEN');
    const selectedRecipe = selectedRecipeId ? RECIPES[selectedRecipeId] : null;

    const level = cell.level || 1;
    const def = BUILDINGS[CellType.KITCHEN];
    const isMaxLevel = level >= 3;

    // Calculate Upgrade Cost
    let upgradeCost = { gold: 0, wood: 0 };
    if (def) {
        if (def.upgradeCosts && def.upgradeCosts[level - 1]) {
            upgradeCost = def.upgradeCosts[level - 1];
        } else {
            upgradeCost = { 
                gold: (def.cost.gold || 500) * (level + 1), 
                wood: (def.cost.wood || 200) * (level + 1)
            };
        }
    }
    const canAffordUpgrade = resources.gold >= upgradeCost.gold && resources.wood >= upgradeCost.wood;

    const getTagBadge = (tagId: FoodTag) => {
        const def = FOOD_TAGS[tagId];
        if (!def) return null;
        let colorClass = "bg-gray-100 text-gray-600";
        if (tagId === FoodTag.SPICY) colorClass = "bg-red-100 text-red-600";
        if (tagId === FoodTag.SWEET) colorClass = "bg-pink-100 text-pink-600";
        if (tagId === FoodTag.HOT) colorClass = "bg-orange-100 text-orange-600";
        if (tagId === FoodTag.COLD) colorClass = "bg-blue-100 text-blue-600";
        if (tagId === FoodTag.FANCY) colorClass = "bg-purple-100 text-purple-600";
        return (
            <span key={tagId} className={`text-[9px] px-1.5 py-0.5 rounded border border-transparent ${colorClass}`}>
                {def.name}
            </span>
        );
    };

    const canCraft = (recipe: RecipeDef) => {
        if (!recipe.inputs) return false;
        for (const input of recipe.inputs) {
            if ((resources.inventory[input.item] || 0) < input.count) return false;
        }
        return true;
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
        <div className="flex flex-col h-full bg-[#fffbf0]">
            {/* 1. Header */}
            <div className="p-3 border-b border-orange-200 bg-orange-50 flex items-center justify-between text-orange-800 shrink-0">
                <div className="font-bold flex items-center gap-2">
                    <ChefHat size={18}/> 职工食堂
                </div>
                <div className="text-[10px] bg-white px-2 py-0.5 rounded-full border border-orange-100 shadow-sm">
                    {level}级
                </div>
            </div>

            {/* 2. Admin Toolbar */}
            {isOwner && (
                <div className="flex items-center justify-end gap-1 p-1 border-b border-orange-100 bg-orange-50/50 shrink-0">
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
                        className={`p-1.5 rounded transition-all flex items-center gap-1 ${isMaxLevel ? 'text-gray-300' : (canAffordUpgrade ? 'text-orange-600 hover:bg-white hover:shadow-sm' : 'text-gray-400')}`}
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

            {/* 3. Worker Row */}
            <div className="flex items-center gap-2 p-2 border-b border-orange-100 bg-white overflow-x-auto no-scrollbar shrink-0 min-h-[50px]">
                {assignedWorkers.length > 0 ? (
                    assignedWorkers.map(w => (
                        <div key={w.id} className="relative group shrink-0">
                            <Avatar worker={w} size={32} className="bg-orange-50 border border-orange-100"/>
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
                    <span className="text-[10px] text-gray-300 italic pl-1">暂无主厨</span>
                )}

                {isOwner && canAddWorker && (
                    <button 
                        onClick={() => onAssignWorker(cell.id)}
                        className="w-8 h-8 rounded-full border-2 border-dashed border-orange-200 flex items-center justify-center text-orange-300 hover:border-orange-400 hover:text-orange-500 hover:bg-orange-50 transition-all shrink-0"
                        title="指派主厨"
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

                {/* Status Panel (Priority) */}
                {isProcessing && (
                   <div className="p-3">
                        <div className="bg-white border-2 border-orange-300 rounded-lg p-4 shadow-md animate-in fade-in zoom-in-95">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center animate-pulse">
                                    <Flame size={20} className="text-orange-600"/>
                                </div>
                                <div>
                                    <div className="font-bold text-gray-800 text-sm">正在烹饪...</div>
                                    <div className="text-[10px] text-gray-500">大厨正在努力工作中</div>
                                </div>
                            </div>
                            
                            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden mb-2">
                                <div className="h-full bg-orange-500 transition-all duration-300" style={{width: `${progress}%`}}></div>
                            </div>
                            <div className="text-right text-[10px] font-mono text-gray-500 mb-4">{progress}%</div>

                            <button 
                                onClick={() => onAssist && onAssist(cell.id)}
                                disabled={resources.stamina < 5}
                                className="w-full py-2 bg-orange-600 text-white rounded font-bold text-xs hover:bg-orange-700 disabled:opacity-50 disabled:bg-gray-400 flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
                            >
                                <Zap size={14} className="fill-yellow-300 text-yellow-300"/> 加速烹饪 (-5⚡)
                            </button>

                            {onCancelCraft && (
                                <button
                                    onClick={onCancelCraft}
                                    className="w-full mt-2 py-1 bg-white border border-red-200 text-red-500 rounded text-[10px] font-bold hover:bg-red-50 flex items-center justify-center gap-1 transition-all"
                                >
                                    <Ban size={12}/> 取消
                                </button>
                            )}
                        </div>
                   </div>
                )}

                {/* 1. RECIPES */}
                {!isProcessing && (
                    <CollapsibleSection title="今日菜单" icon={Utensils} defaultOpen={true}>
                         <div className="space-y-1 pr-1">
                            {recipeList.length > 0 ? (
                                recipeList.map(recipe => {
                                    const affordable = canCraft(recipe);
                                    const outputItem = ITEMS[recipe.outputItemId];
                                    const iconName = outputItem?.iconName || 'HelpCircle';
                                    const isSelected = selectedRecipeId === recipe.id;

                                    return (
                                        <button 
                                            key={recipe.id}
                                            onClick={() => setSelectedRecipeId(recipe.id)}
                                            className={`w-full p-2 rounded-lg border text-left flex items-center gap-3 transition-all
                                                ${isSelected 
                                                    ? 'bg-orange-100 border-orange-400 ring-1 ring-orange-200 shadow-sm z-10' 
                                                    : 'bg-white border-orange-100 hover:border-orange-300 hover:bg-orange-50'
                                                }
                                                ${!affordable ? 'opacity-60' : ''}
                                            `}
                                        >
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center border shadow-sm shrink-0 ${isSelected ? 'bg-white border-orange-200' : 'bg-orange-50 border-orange-100'}`}>
                                                {outputItem ? (
                                                    <DynamicIcon name={iconName} size={16} className="text-orange-500"/>
                                                ) : (
                                                    <HelpCircle size={16} className="text-gray-400"/>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="font-bold text-gray-800 text-xs truncate">{recipe.name}</div>
                                                <div className="text-[9px] text-gray-500 truncate">{recipe.description}</div>
                                            </div>
                                            {!affordable && <AlertCircle size={12} className="text-red-400 shrink-0"/>}
                                        </button>
                                    );
                                })
                            ) : (
                                <div className="text-center text-gray-400 py-4 text-xs">暂无食谱。</div>
                            )}
                        </div>

                         {/* Selected Details Footer */}
                         {selectedRecipe && (
                            <div className="bg-white border-t border-orange-200 pt-3 mt-3">
                                <div className="flex flex-wrap gap-1 mb-2">
                                    {RECIPES[selectedRecipe.id].tags.map(getTagBadge)}
                                </div>
                                
                                <div className="grid grid-cols-2 gap-2 mb-3">
                                    {selectedRecipe.inputs.map((input, idx) => {
                                        const stock = resources.inventory[input.item] || 0;
                                        const itemDef = ITEMS[input.item];
                                        return (
                                            <div key={idx} className={`flex justify-between items-center text-[10px] p-1 rounded border ${stock >= input.count ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                                                <span className="truncate">{itemDef?.name}</span>
                                                <span className={`font-mono font-bold ${stock >= input.count ? 'text-green-600' : 'text-red-500'}`}>
                                                    {stock}/{input.count}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>

                                <button 
                                    onClick={() => onCraft(selectedRecipe.id)}
                                    disabled={!canCraft(selectedRecipe)}
                                    className="w-full py-2 bg-orange-500 text-white rounded-lg font-bold text-xs hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all"
                                >
                                    <Flame size={14} className={canCraft(selectedRecipe) ? "animate-pulse" : ""}/>
                                    开始烹饪 ({RECIPES[selectedRecipe.id].craftTime || 20}s)
                                </button>
                            </div>
                        )}
                    </CollapsibleSection>
                )}

                {/* 2. AUTOMATION */}
                {isOwner && onSetPreferredSeed && (
                     <CollapsibleSection title="自动化配置" icon={Settings}>
                         <div className="text-[10px] text-gray-500 mb-2">指定自动烹饪的菜品 (需足够材料)</div>
                         <select
                             className="w-full text-[10px] p-2 border border-orange-200 rounded bg-white text-gray-700 outline-none focus:border-orange-500"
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
