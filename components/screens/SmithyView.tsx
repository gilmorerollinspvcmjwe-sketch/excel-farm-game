
import React, { useState, useMemo } from 'react';
import { GameState, ItemType } from '../../types';
import { RECIPES } from '../../data/recipes';
import { ITEMS } from '../../data/items';
import { EQUIPMENT_DEFS } from '../../data/equipment';
import { Anvil, Hammer, Sword, Shield, Lock, ArrowRight, Check, Clock, Thermometer, Zap } from 'lucide-react';
import { DynamicIcon } from '../Icons';

interface SmithyViewProps {
    state: GameState;
    setState: React.Dispatch<React.SetStateAction<GameState>>;
    addLog: (message: string, options?: any) => void;
    onCraft: (recipeId: string) => void; // Use generic craft handler
}

export const SmithyView: React.FC<SmithyViewProps> = ({ state, setState, addLog, onCraft }) => {
    const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);

    // FIX: Filter by 'SMITHY' category instead of just checking output item existence in EQUIPMENT_DEFS.
    // Also remove useMemo with empty dependency to ensure we catch updates from configService.
    const equipRecipes = Object.values(RECIPES).filter(r => r.category === 'SMITHY');

    const selectedRecipe = selectedRecipeId ? RECIPES[selectedRecipeId] : null;
    const outputDef = selectedRecipe ? EQUIPMENT_DEFS[selectedRecipe.outputItemId] : null;

    const handleStartCraft = () => {
        if (!selectedRecipeId) return;
        // Delegate to main game loop handler which does resource check & starts operation
        onCraft(selectedRecipeId);
    };

    // Check if smithy exists
    const hasSmithy = useMemo(() => {
        return state.grid.flat().some(c => c.type === 'SMITHY' && c.ownerId === state.playerId);
    }, [state.grid, state.playerId]);

    if (!hasSmithy) {
        return (
            <div className="flex flex-col items-center justify-center h-full bg-[#f0f2f5] text-gray-400 select-none">
                <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mb-6 shadow-inner">
                    <Lock size={48} className="opacity-50"/>
                </div>
                <h2 className="text-2xl font-bold text-gray-600 mb-2">铁匠铺未建立</h2>
                <p className="max-w-md text-center text-sm mb-8">
                    你需要先在领地上建造 <span className="font-bold text-gray-700">铁匠铺 (Smithy)</span> 才能解锁装备打造功能。
                </p>
                <div className="p-4 bg-white rounded border border-dashed border-gray-300 transform rotate-1 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-100 rounded flex items-center justify-center text-slate-600"><Anvil size={20}/></div>
                        <div className="text-left">
                            <div className="font-bold text-gray-800 text-xs">铁匠铺图纸</div>
                            <div className="text-[10px] text-gray-500">需资源: 石头, 煤炭</div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-full bg-[#e3e4e6] font-sans">
            {/* LEFT: Recipe List */}
            <div className="w-[300px] bg-white border-r border-gray-300 flex flex-col">
                <div className="p-4 border-b border-gray-200 bg-slate-50">
                    <h2 className="font-bold text-slate-800 flex items-center gap-2"><Anvil size={18}/> 锻造列表</h2>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                    {equipRecipes.length > 0 ? (
                        equipRecipes.map(recipe => {
                            const equipDef = EQUIPMENT_DEFS[recipe.outputItemId];
                            const isSelected = selectedRecipeId === recipe.id;
                            // Fallback icon if equipment def is missing (e.g. data sync issue)
                            const iconName = equipDef?.iconName || 'HelpCircle';
                            
                            return (
                                <button
                                    key={recipe.id}
                                    onClick={() => setSelectedRecipeId(recipe.id)}
                                    className={`w-full flex items-center gap-3 p-3 rounded border text-left transition-all
                                        ${isSelected 
                                            ? 'bg-slate-100 border-slate-400 ring-1 ring-slate-300 shadow-sm' 
                                            : 'bg-white border-gray-200 hover:border-slate-300 hover:bg-slate-50'}
                                    `}
                                >
                                    <div className={`w-10 h-10 flex items-center justify-center rounded bg-white border ${isSelected ? 'border-slate-300' : 'border-gray-100'}`}>
                                        <DynamicIcon name={iconName} size={20} className="text-slate-700"/>
                                    </div>
                                    <div>
                                        <div className="font-bold text-sm text-gray-800">{equipDef?.name || recipe.outputItemId}</div>
                                        <div className="text-[10px] text-gray-500">{recipe.inputs.length} 种材料</div>
                                    </div>
                                </button>
                            );
                        })
                    ) : (
                        <div className="text-center text-gray-400 py-10 text-xs">暂无锻造图纸。</div>
                    )}
                </div>
            </div>

            {/* RIGHT: Crafting Area */}
            <div className="flex-1 flex flex-col p-8 items-center justify-center relative">
                {/* Background Decor */}
                <div className="absolute inset-0 opacity-5 pointer-events-none flex items-center justify-center">
                    <Hammer size={400} />
                </div>

                {selectedRecipe && outputDef ? (
                    <div className="bg-white p-8 rounded-xl shadow-xl border border-gray-300 w-full max-w-2xl relative z-10 flex flex-col gap-8 animate-in fade-in zoom-in-95">
                        
                        {/* Header */}
                        <div className="flex items-start justify-between border-b border-gray-100 pb-4">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 bg-slate-100 rounded-lg flex items-center justify-center border border-slate-200 shadow-inner">
                                    <DynamicIcon name={outputDef.iconName} size={32} className="text-slate-700"/>
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-slate-800">{outputDef.name}</h1>
                                    <div className="text-xs text-slate-500 mt-1">{outputDef.description}</div>
                                    <div className="flex gap-2 mt-2">
                                        <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 text-[10px] rounded font-bold">{outputDef.rarity}</span>
                                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-[10px] rounded font-bold">{outputDef.type}</span>
                                    </div>
                                </div>
                            </div>
                            
                            {/* Stats Preview */}
                            <div className="text-right text-xs space-y-1">
                                <div className="font-bold text-slate-400 uppercase tracking-wider mb-1">基础属性</div>
                                {outputDef.baseStats.atk && <div className="text-red-600 font-bold">攻击 +{outputDef.baseStats.atk}</div>}
                                {outputDef.baseStats.def && <div className="text-blue-600 font-bold">防御 +{outputDef.baseStats.def}</div>}
                                {outputDef.baseStats.spd && <div className="text-yellow-600 font-bold">速度 +{outputDef.baseStats.spd}</div>}
                                
                                {/* NEW: Efficiency & Warmth Display */}
                                {outputDef.efficiency && (
                                    <div className="text-green-600 font-bold flex items-center justify-end gap-1">
                                        <Zap size={10}/> 效率 {Math.round(outputDef.efficiency * 100)}%
                                    </div>
                                )}
                                {outputDef.warmth && (
                                    <div className="text-orange-600 font-bold flex items-center justify-end gap-1">
                                        <Thermometer size={10}/> 抗寒 +{outputDef.warmth}°C
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Ingredients */}
                        <div>
                            <h3 className="text-sm font-bold text-gray-500 uppercase mb-3 flex items-center gap-2">
                                所需材料
                            </h3>
                            <div className="grid grid-cols-2 gap-4">
                                {selectedRecipe.inputs.map((input, idx) => {
                                    const stock = state.resources.inventory[input.item] || 0;
                                    const hasEnough = stock >= input.count;
                                    const itemDef = ITEMS[input.item];

                                    return (
                                        <div key={idx} className={`flex items-center justify-between p-3 rounded border ${hasEnough ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                                            <div className="flex items-center gap-2">
                                                <DynamicIcon name={itemDef?.iconName || 'Box'} size={16} className={hasEnough ? "text-green-700" : "text-red-700"}/>
                                                <span className={`text-sm font-bold ${hasEnough ? "text-green-800" : "text-red-800"}`}>{itemDef?.name || input.item}</span>
                                            </div>
                                            <div className="text-xs font-mono">
                                                <span className={hasEnough ? "text-green-600" : "text-red-600 font-bold"}>{stock}</span>
                                                <span className="text-gray-400"> / {input.count}</span>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>

                        {/* Action */}
                        <div className="pt-4 border-t border-gray-100 flex justify-between items-center">
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                                <Clock size={14}/> 预计工时: <span className="font-bold text-slate-700">{selectedRecipe.craftTime || 60}</span> 点
                            </div>
                            <button 
                                onClick={handleStartCraft}
                                disabled={selectedRecipe.inputs.some(i => (state.resources.inventory[i.item] || 0) < i.count)}
                                className="px-8 py-3 bg-slate-800 text-white rounded-lg font-bold shadow-lg hover:bg-slate-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
                            >
                                <Hammer size={18}/>
                                下达锻造指令
                            </button>
                        </div>

                    </div>
                ) : (
                    <div className="text-center text-gray-400">
                        <ArrowRight size={48} className="mx-auto mb-4 opacity-20"/>
                        <p>请从左侧选择图纸进行打造</p>
                    </div>
                )}
            </div>
        </div>
    );
};
