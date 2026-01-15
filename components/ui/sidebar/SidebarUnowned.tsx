
import React from 'react';
import { CellData, ResourceState, CellType } from '../../../types';
import { Lock, MapPin } from 'lucide-react';

interface SidebarUnownedProps {
    cell: CellData;
    grid: CellData[][];
    resources: ResourceState;
    playerId: string;
    onBuyLand: (x: number, y: number) => void;
    selectedCount?: number;
    onBatchBuy?: () => void;
}

export const SidebarUnowned: React.FC<SidebarUnownedProps> = ({ cell, grid, resources, playerId, onBuyLand, selectedCount = 1, onBatchBuy }) => {
    let adjacentToOwned = false;
    const neighbors = [{dx:0, dy:1}, {dx:0, dy:-1}, {dx:1, dy:0}, {dx:-1, dy:0}];
    for (const n of neighbors) {
        const ny = cell.y + n.dy;
        const nx = cell.x + n.dx;
        if (grid[ny] && grid[ny][nx] && grid[ny][nx].ownerId === playerId) {
            adjacentToOwned = true;
            break;
        }
    }

    // Dynamic Price Calculation
    // Logic must match useEconomy
    const base = grid.flat().find(c => c.type === CellType.CAMP && c.ownerId === playerId);
    
    // Calculate cost for single selected cell
    let singleCost = 100;
    if (base) {
        const dist = Math.abs(cell.x - base.x) + Math.abs(cell.y - base.y);
        singleCost = Math.floor(100 * Math.pow(1.5, Math.max(0, dist - 2)));
    }

    // Rough estimate for batch (assume similar distance for simplicity in UI, real cost calculated in backend)
    // If selectedCount > 1, we should ideally calculate all, but since we don't have the list here easily without passed props
    // We will just show "Estimated Total" based on the first cell roughly or show "Dynamic"
    const displayTotalCost = selectedCount * singleCost; 

    return (
       <div className="p-6 space-y-6 text-center">
            <div className="p-4 bg-gray-100 rounded-full mx-auto w-16 h-16 flex items-center justify-center">
                <Lock size={32} className="text-gray-400"/>
            </div>
            <div>
                <div className="font-bold text-gray-700">未开发土地 {selectedCount > 1 ? `(选中 ${selectedCount} 块)` : ''}</div>
                <div className="text-xs text-gray-500 mt-1">这块土地目前归市政所有。</div>
            </div>
            
            {selectedCount > 1 ? (
                <button 
                   onClick={onBatchBuy}
                   disabled={resources.gold < displayTotalCost} // Rough check
                   className="w-full py-3 bg-[#217346] text-white rounded shadow-sm hover:bg-[#1a5c38] font-bold text-xs disabled:opacity-50 disabled:cursor-not-allowed flex flex-col items-center"
                >
                    <span className="flex items-center gap-1"><MapPin size={14}/> 批量购买 ({selectedCount})</span>
                    <span className="text-[10px] opacity-80">预估总价 ~${displayTotalCost.toLocaleString()}</span>
                </button>
            ) : (
                adjacentToOwned ? (
                    <button 
                       onClick={() => onBuyLand(cell.x, cell.y)}
                       disabled={resources.gold < singleCost}
                       className="w-full py-2 bg-[#217346] text-white rounded shadow-sm hover:bg-[#1a5c38] font-bold text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        购买地契 (${singleCost.toLocaleString()})
                    </button>
                ) : (
                    <div className="text-xs text-red-500 bg-red-50 p-2 rounded">
                        必须先购买相邻的土地。
                    </div>
                )
            )}
            
            {base && (
                <div className="text-[10px] text-gray-400 bg-gray-50 p-2 rounded border border-gray-100 mt-2">
                    <div className="flex justify-between mb-1">
                        <span>距离基地:</span>
                        <span className="font-mono">{Math.abs(cell.x - base.x) + Math.abs(cell.y - base.y)} 格</span>
                    </div>
                    <div className="flex justify-between">
                        <span>地价系数:</span>
                        <span className="font-mono">x{Math.pow(1.5, Math.max(0, (Math.abs(cell.x - base.x) + Math.abs(cell.y - base.y)) - 2)).toFixed(1)}</span>
                    </div>
                </div>
            )}
            
            {selectedCount > 1 && (
                <div className="text-[10px] text-gray-400">
                    注：批量购买时，只有与现有领地相连的地块会被成功购买。价格随距离递增。
                </div>
            )}
       </div>
    );
};
