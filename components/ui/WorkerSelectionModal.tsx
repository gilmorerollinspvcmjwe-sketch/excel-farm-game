
import React, { useMemo } from 'react';
import { WorkerData, BuildingCategory, CellType } from '../../types';
import { Avatar } from './Avatar';
import { calculateCombatStats } from '../../systems/rpg/rpgSystem';
import { BUILDINGS } from '../../data/gameData';
import { User, Shield, Hammer, Zap, Utensils, X, Check } from 'lucide-react';

interface WorkerSelectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (workerId: string) => void;
    workers: WorkerData[]; // List of idle workers
    targetBuildingType?: CellType;
}

export const WorkerSelectionModal: React.FC<WorkerSelectionModalProps> = ({ isOpen, onClose, onSelect, workers, targetBuildingType }) => {
    if (!isOpen) return null;

    // Determine relevant stats based on building type
    const def = targetBuildingType ? BUILDINGS[targetBuildingType] : null;
    let relevantStat: 'str' | 'dex' | 'vit' | 'int' = 'str';
    let statLabel = '力量';

    if (def) {
        if (def.category === BuildingCategory.FOOD || def.type === CellType.KITCHEN) {
            relevantStat = 'dex';
            statLabel = '技巧 (效率)';
        } else if (def.category === BuildingCategory.INDUSTRY) {
            relevantStat = 'str';
            statLabel = '力量 (效率)';
        }
    }

    const sortedWorkers = useMemo(() => {
        return [...workers].sort((a, b) => {
            // Sort by relevant stat descending
            const statA = calculateCombatStats(a.rpg || {} as any).attributes[relevantStat];
            const statB = calculateCombatStats(b.rpg || {} as any).attributes[relevantStat];
            return statB - statA;
        });
    }, [workers, relevantStat]);

    return (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center animate-in fade-in">
            <div className="bg-white w-[500px] max-h-[600px] rounded-xl shadow-2xl flex flex-col border border-gray-300 animate-in zoom-in-95 overflow-hidden">
                
                {/* Header */}
                <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                    <div>
                        <h3 className="font-bold text-gray-800 text-lg">指派员工</h3>
                        <div className="text-xs text-gray-500 mt-1">选择最适合此岗位的员工</div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors"><X size={20} className="text-gray-500"/></button>
                </div>

                {/* Worker List */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar bg-gray-100/50">
                    {sortedWorkers.length === 0 ? (
                        <div className="text-center py-10 text-gray-400 italic">
                            没有空闲员工可供分配。
                        </div>
                    ) : (
                        sortedWorkers.map(w => {
                            const stats = calculateCombatStats(w.rpg || {} as any);
                            const mainVal = stats.attributes[relevantStat];
                            const isHigh = mainVal >= 10;
                            
                            return (
                                <button 
                                    key={w.id} 
                                    onClick={() => onSelect(w.id)}
                                    className="w-full bg-white border border-gray-200 rounded-xl p-3 flex items-center gap-4 hover:border-indigo-400 hover:shadow-md transition-all text-left group"
                                >
                                    <Avatar worker={w} size={48} className="bg-gray-50 border border-gray-100 group-hover:border-indigo-200"/>
                                    
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <div className="font-bold text-sm text-gray-800 flex items-center gap-2">
                                                    {w.name} 
                                                    <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded font-mono">Lv.{w.rpg?.level || 1}</span>
                                                </div>
                                                <div className="text-[10px] text-gray-500 mt-0.5 flex items-center gap-2">
                                                    <span>{w.gender}</span>
                                                    <span>•</span>
                                                    <span>{w.rarity}</span>
                                                </div>
                                            </div>
                                            
                                            {/* Key Stat Badge */}
                                            <div className={`flex flex-col items-end ${isHigh ? 'text-indigo-600' : 'text-gray-500'}`}>
                                                <span className="text-[9px] font-bold uppercase">{statLabel}</span>
                                                <span className="text-lg font-black font-mono">{mainVal}</span>
                                            </div>
                                        </div>
                                        
                                        {/* Secondary Stats */}
                                        <div className="flex gap-3 mt-2 text-[10px] text-gray-400 font-mono border-t border-gray-50 pt-2">
                                            <span className="flex items-center gap-1" title="体力"><Zap size={10} className="text-green-500"/> {w.stamina}/{w.maxStamina}</span>
                                            <span className="flex items-center gap-1" title="饱食度"><Utensils size={10} className="text-orange-500"/> {w.satiety.toFixed(0)}</span>
                                        </div>
                                    </div>
                                    
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity text-indigo-500">
                                        <Check size={20}/>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>

                <div className="p-4 bg-white border-t border-gray-200 text-right">
                    <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 font-bold hover:bg-gray-100 rounded-lg transition-colors">
                        取消
                    </button>
                </div>
            </div>
        </div>
    );
};
