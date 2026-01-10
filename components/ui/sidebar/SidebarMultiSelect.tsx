
import React from 'react';
import { Maximize, Trash2 } from 'lucide-react';

interface SidebarMultiSelectProps {
    selectedCount: number;
    onDemolish: () => void;
    onMergeBuildings: () => void;
}

export const SidebarMultiSelect: React.FC<SidebarMultiSelectProps> = ({ selectedCount, onDemolish, onMergeBuildings }) => {
    return (
        <div className="p-4 space-y-4">
            <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg shadow-sm">
                <div className="font-bold text-blue-800 text-sm mb-2 flex items-center gap-2"><Maximize size={16}/> 批量操作</div>
                <div className="text-xs text-blue-600 mb-3 font-semibold">已选中 {selectedCount} 个地块</div>
                
                <button 
                  onClick={onDemolish}
                  className="w-full py-2 bg-red-100 text-red-600 border border-red-200 rounded text-xs hover:bg-red-200 flex items-center justify-center gap-2 mb-2 font-bold transition-colors"
                >
                    <Trash2 size={14}/> 批量拆除 (返还50%)
                </button>

                {selectedCount > 1 && (
                    <button
                      onClick={onMergeBuildings}
                      className="w-full py-2 bg-purple-100 text-purple-600 border border-purple-200 rounded text-xs hover:bg-purple-200 flex items-center justify-center gap-2 mb-2 font-bold transition-colors"
                    >
                        <Maximize size={14}/> 合并建筑 (效率+2%/格)
                    </button>
                )}
            </div>
        </div>
    );
};
