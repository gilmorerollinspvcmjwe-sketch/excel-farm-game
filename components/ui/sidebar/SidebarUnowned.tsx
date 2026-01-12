
import React from 'react';
import { CellData, ResourceState, CellType } from '../../../types';
import { Lock, MapPin } from 'lucide-react';

interface SidebarUnownedProps {
    cell: CellData;
    grid: CellData[][];
    resources: ResourceState;
    playerId: string;
    onBuyLand: (x: number, y: number) => void;
    // We assume the parent passes filtered list of *selected unowned cells* if needed, 
    // but Sidebar receives just one 'cell' currently. 
    // We can infer batch from parent state if we had it, but standard Sidebar receives 'selectedCells'.
    // Let's rely on Sidebar passing `onBuyLand` which now handles batching in useEconomy, 
    // but the UI needs to show "Batch Buy".
    // Since Sidebar.tsx logic renders this component, we need to check if multiple are selected there.
    // However, SidebarUnowned is designed for single cell context usually.
    // Let's support an optional `selectedCount` prop.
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

    const LAND_COST = 100;
    const totalCost = LAND_COST * selectedCount;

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
                   disabled={resources.gold < totalCost}
                   className="w-full py-3 bg-[#217346] text-white rounded shadow-sm hover:bg-[#1a5c38] font-bold text-xs disabled:opacity-50 disabled:cursor-not-allowed flex flex-col items-center"
                >
                    <span className="flex items-center gap-1"><MapPin size={14}/> 批量购买 ({selectedCount})</span>
                    <span className="text-[10px] opacity-80">总价 ${totalCost}</span>
                </button>
            ) : (
                adjacentToOwned ? (
                    <button 
                       onClick={() => onBuyLand(cell.x, cell.y)}
                       disabled={resources.gold < LAND_COST}
                       className="w-full py-2 bg-[#217346] text-white rounded shadow-sm hover:bg-[#1a5c38] font-bold text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        购买地契 ($100)
                    </button>
                ) : (
                    <div className="text-xs text-red-500 bg-red-50 p-2 rounded">
                        必须先购买相邻的土地。
                    </div>
                )
            )}
            
            {selectedCount > 1 && (
                <div className="text-[10px] text-gray-400">
                    注：批量购买时，只有与现有领地相连（或形成连接链）的地块会被成功购买。
                </div>
            )}
       </div>
    );
};
