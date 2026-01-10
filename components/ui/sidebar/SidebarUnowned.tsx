
import React from 'react';
import { CellData, ResourceState, CellType } from '../../../types';
import { Lock } from 'lucide-react';

interface SidebarUnownedProps {
    cell: CellData;
    grid: CellData[][];
    resources: ResourceState;
    playerId: string;
    onBuyLand: (x: number, y: number) => void;
}

export const SidebarUnowned: React.FC<SidebarUnownedProps> = ({ cell, grid, resources, playerId, onBuyLand }) => {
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

    return (
       <div className="p-6 space-y-6 text-center">
            <div className="p-4 bg-gray-100 rounded-full mx-auto w-16 h-16 flex items-center justify-center">
                <Lock size={32} className="text-gray-400"/>
            </div>
            <div>
                <div className="font-bold text-gray-700">未开发土地</div>
                <div className="text-xs text-gray-500 mt-1">这块土地目前归市政所有。</div>
            </div>
            {adjacentToOwned ? (
                <button 
                   onClick={() => onBuyLand(cell.x, cell.y)}
                   disabled={resources.gold < 100}
                   className="w-full py-2 bg-[#217346] text-white rounded shadow-sm hover:bg-[#1a5c38] font-bold text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    购买地契 ($100)
                </button>
            ) : (
                <div className="text-xs text-red-500 bg-red-50 p-2 rounded">
                    必须先购买相邻的土地。
                </div>
            )}
       </div>
    );
};
