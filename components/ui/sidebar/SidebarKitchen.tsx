
import React, { useState, useMemo } from 'react';
import { CellData, ResourceState, RecipeDef, FoodTag } from '../../../types';
import { RECIPES, FOOD_TAGS } from '../../../data/recipes';
import { ITEMS } from '../../../data/items';
import { ChefHat, Flame, Utensils, AlertCircle } from 'lucide-react';
import { DynamicIcon } from '../../Icons';

interface SidebarKitchenProps {
    cell: CellData;
    resources: ResourceState;
    onCraft: (recipeId: string) => void;
}

export const SidebarKitchen: React.FC<SidebarKitchenProps> = ({ cell, resources, onCraft }) => {
    const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);

    const recipeList = useMemo(() => Object.values(RECIPES), []);
    const selectedRecipe = selectedRecipeId ? RECIPES[selectedRecipeId] : null;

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
        for (const input of recipe.inputs) {
            if ((resources.inventory[input.item] || 0) < input.count) return false;
        }
        return true;
    };

    return (
        <div className="flex flex-col h-full bg-[#fffbf0]">
            {/* Header */}
            <div className="p-3 border-b border-orange-200 bg-orange-50 flex items-center justify-between text-orange-800">
                <div className="font-bold flex items-center gap-2">
                    <ChefHat size={18}/> 职工食堂
                </div>
                <div className="text-[10px] bg-white px-2 py-0.5 rounded-full border border-orange-100 shadow-sm">
                    Lv.1
                </div>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col p-3 gap-3">
                {/* Recipe List */}
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
                    {recipeList.length > 0 ? (
                        recipeList.map(recipe => {
                            const affordable = canCraft(recipe);
                            const outputItem = ITEMS[recipe.outputItemId];
                            if (!outputItem) return null;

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
                                        <DynamicIcon name={outputItem.iconName || 'Utensils'} size={20} className="text-orange-500"/>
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
                        <div className="text-center text-gray-400 py-10 text-xs">暂无食谱，请通过研发解锁。</div>
                    )}
                </div>

                {/* Details Panel */}
                <div className="bg-white border border-orange-200 rounded-lg p-3 shadow-sm h-[220px] flex flex-col">
                    {selectedRecipe ? (
                        <>
                            <div className="flex justify-between items-start mb-3">
                                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                                    {RECIPES[selectedRecipe.id].name}
                                    {RECIPES[selectedRecipe.id].tags.includes(FoodTag.FANCY) && <span className="text-[9px] bg-purple-100 text-purple-600 px-1 rounded">高级</span>}
                                </h3>
                                <div className="text-[10px] font-mono text-gray-500">耗时: 瞬时</div>
                            </div>

                            {/* Tags */}
                            <div className="flex flex-wrap gap-1 mb-3">
                                {RECIPES[selectedRecipe.id].tags.map(getTagBadge)}
                            </div>

                            {/* Ingredients */}
                            <div className="flex-1 overflow-y-auto custom-scrollbar mb-2">
                                <div className="text-[10px] font-bold text-gray-400 uppercase mb-1">所需食材</div>
                                <div className="space-y-1">
                                    {RECIPES[selectedRecipe.id].inputs.map((input, idx) => {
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
            </div>
        </div>
    );
};
