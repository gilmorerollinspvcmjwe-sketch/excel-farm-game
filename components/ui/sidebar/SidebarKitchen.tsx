
import React, { useState } from 'react';
import { CellData, ResourceState, RecipeDef, FoodTag, CellType, WorkerData } from '../../../types';
import { RECIPES, FOOD_TAGS } from '../../../data/recipes';
import { ITEMS } from '../../../data/items';
import { BUILDINGS } from '../../../data/gameData';
import { ChefHat, Flame, Utensils, AlertCircle, ArrowUpCircle, Move, Trash2, Zap, HelpCircle, Users, UserPlus, MinusCircle, UserMinus } from 'lucide-react';
import { DynamicIcon } from '../../Icons';
import { Avatar } from '../Avatar';

interface SidebarKitchenProps {
    cell: CellData;
    resources: ResourceState;
    workers: WorkerData[]; 
    onAssignWorker: (cellId: string) => void; 
    onRemoveWorker?: (workerId: string) => void; // Added
    playerId: string; 
    onCraft: (recipeId: string) => void;
    onUpgrade?: () => void;
    onRelocate?: () => void;
    onDemolish?: () => void;
    onAssist?: () => void;
}

export const SidebarKitchen: React.FC<SidebarKitchenProps> = ({ cell, resources, workers, onAssignWorker, onRemoveWorker, playerId, onCraft, onUpgrade, onRelocate, onDemolish, onAssist }) => {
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
        <div className="flex flex-col h-full bg-[#fffbf0]">
            {/* Header */}
            <div className="p-3 border-b border-orange-200 bg-orange-50 flex items-center justify-between text-orange-800 shrink-0">
                <div className="font-bold flex items-center gap-2">
                    <ChefHat size={18}/> 职工食堂
                </div>
                <div className="text-[10px] bg-white px-2 py-0.5 rounded-full border border-orange-100 shadow-sm">
                    {level}级
                </div>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col p-3 gap-3">
                {/* WORKER PANEL */}
                <div className="bg-white p-3 rounded-lg border border-orange-100 shadow-sm shrink-0">
                    <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-gray-700 flex items-center gap-1 text-xs"><Users size={12}/> 主厨分配</span>
                        <span className="text-[10px] text-gray-500">{assignedWorkers.length} / {workerCapacity}</span>
                    </div>
                    
                    <div className="space-y-2 mb-2">
                        {assignedWorkers.length > 0 ? (
                            assignedWorkers.map(w => (
                                <div key={w.id} className="flex justify-between items-center bg-orange-50 p-2 rounded border border-orange-200 shadow-sm">
                                    <div className="flex items-center gap-2">
                                        <Avatar worker={w} size={24} className="bg-white"/>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-orange-700 text-[10px]">{w.name}</span>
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
                            <div className="text-center text-gray-300 italic text-[10px] py-1">暂无主厨</div>
                        )}
                    </div>

                    <button 
                        onClick={() => onAssignWorker(cell.id)}
                        disabled={!isOwner || !canAddWorker || workers.filter(w => !w.assignedCellId).length === 0}
                        className={`w-full py-1.5 rounded text-[10px] border flex justify-center items-center gap-2 font-bold transition-all
                            ${isOwner && canAddWorker && workers.filter(w => !w.assignedCellId).length > 0 ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}
                        `}
                    >
                        <UserPlus size={12}/> {canAddWorker ? (isOwner ? `添加空闲员工` : '仅限主人操作') : '人手已满'}
                    </button>
                </div>

                {/* STATUS PANEL (Priority if working) */}
                {isProcessing ? (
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
                            onClick={onAssist}
                            disabled={resources.stamina < 5}
                            className="w-full py-2 bg-orange-600 text-white rounded font-bold text-xs hover:bg-orange-700 disabled:opacity-50 disabled:bg-gray-400 flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
                        >
                            <Zap size={14} className="fill-yellow-300 text-yellow-300"/> 加速烹饪 (-5⚡)
                        </button>
                    </div>
                ) : (
                    /* Recipe List */
                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
                        {recipeList.length > 0 ? (
                            recipeList.map(recipe => {
                                const affordable = canCraft(recipe);
                                const outputItem = ITEMS[recipe.outputItemId];
                                // Graceful fallback if item missing
                                const iconName = outputItem?.iconName || 'HelpCircle';
                                const itemName = outputItem?.name || recipe.outputItemId;

                                return (
                                    <div 
                                        key={recipe.id}
                                        onClick={() => setSelectedRecipeId(recipe.id)}
                                        className={`p-2 rounded-lg border cursor-pointer transition-all flex items-center gap-3
                                            ${selectedRecipeId === recipe.id 
                                                ? 'bg-orange-100 border-orange-400 shadow-sm' 
                                                : 'bg-white border-orange-100 hover:border-orange-300'
                                            }
                                            ${!affordable ? 'opacity-70 grayscale-[0.3]' : ''}
                                        `}
                                    >
                                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-orange-100 shadow-sm">
                                            {outputItem ? (
                                                <DynamicIcon name={iconName} size={20} className="text-orange-500"/>
                                            ) : (
                                                <HelpCircle size={20} className="text-gray-400"/>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="font-bold text-gray-800 text-xs truncate">{recipe.name}</div>
                                            <div className="text-[9px] text-gray-500 truncate">{recipe.description}</div>
                                        </div>
                                        {!affordable && <AlertCircle size={12} className="text-red-400"/>}
                                    </div>
                                );
                            })
                        ) : (
                            <div className="text-center text-gray-400 py-10 text-xs">暂无食谱，请通过研发或数据库加载解锁。</div>
                        )}
                    </div>
                )}

                {/* Details Panel (Only if not processing) */}
                {!isProcessing && (
                    <div className="bg-white border border-orange-200 rounded-lg p-3 shadow-sm h-[220px] flex flex-col shrink-0">
                        {selectedRecipe ? (
                            <>
                                <div className="flex justify-between items-start mb-3">
                                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                                        {RECIPES[selectedRecipe.id].name}
                                        {RECIPES[selectedRecipe.id].tags.includes(FoodTag.FANCY) && <span className="text-[9px] bg-purple-100 text-purple-600 px-1 rounded">高级</span>}
                                    </h3>
                                    <div className="text-[10px] font-mono text-gray-500">工时: {RECIPES[selectedRecipe.id].craftTime || 20}</div>
                                </div>

                                {/* Tags */}
                                <div className="flex flex-wrap gap-1 mb-3">
                                    {RECIPES[selectedRecipe.id].tags.map(getTagBadge)}
                                </div>

                                {/* Ingredients */}
                                <div className="flex-1 overflow-y-auto custom-scrollbar mb-2">
                                    <div className="text-[10px] font-bold text-gray-400 uppercase mb-1">所需食材</div>
                                    <div className="space-y-1">
                                        {RECIPES[selectedRecipe.id].inputs && RECIPES[selectedRecipe.id].inputs.map((input, idx) => {
                                            const stock = resources.inventory[input.item] || 0;
                                            const itemDef = ITEMS[input.item];
                                            return (
                                                <div key={idx} className="flex justify-between text-xs items-center p-1 bg-gray-50 rounded">
                                                    <span className="flex items-center gap-1">
                                                        <DynamicIcon name={itemDef?.iconName || 'Box'} size={10} />
                                                        {itemDef?.name || input.item}
                                                    </span>
                                                    <span className={`font-mono ${stock >= input.count ? 'text-green-600' : 'text-red-500'}`}>
                                                        {stock}/{input.count}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Action */}
                                <button 
                                    onClick={() => onCraft(selectedRecipe.id)}
                                    disabled={!canCraft(selectedRecipe)}
                                    className="w-full py-2 bg-orange-500 text-white rounded font-bold text-xs hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all"
                                >
                                    <Flame size={14} className={canCraft(selectedRecipe) ? "animate-pulse" : ""}/>
                                    开始烹饪
                                </button>
                            </>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                                <Utensils size={32} className="mb-2 opacity-20"/>
                                <div className="text-xs">请选择一道菜肴</div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Footer Actions */}
            <div className="border-t border-orange-200 p-4 bg-orange-50 shrink-0 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={onUpgrade}
                        disabled={isMaxLevel || !canAffordUpgrade}
                        className="py-2 bg-white border border-orange-300 text-orange-800 rounded font-bold text-[10px] hover:bg-orange-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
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
