
import React from 'react';
import { CellData, VisibilityState, ResourceState } from '../../../types';
import { Eye } from 'lucide-react';

interface SidebarUnknownProps {
    cell: CellData;
    grid: CellData[][];
    resources: ResourceState;
    onExplore?: (x: number, y: number) => void;
}

export const SidebarUnknown: React.FC<SidebarUnknownProps> = ({ cell, grid, resources, onExplore }) => {
    const neighbors = [{dx:0, dy:1}, {dx:0, dy:-1}, {dx:1, dy:0}, {dx:-1, dy:0}];
    let adjacentToVisible = false;
    for (const n of neighbors) {
        const ny = cell.y + n.dy;
        const nx = cell.x + n.dx;
        if (grid[ny] && grid[ny][nx] && grid[ny][nx].visibility === VisibilityState.VISIBLE) {
            adjacentToVisible = true;
            break;
        }
    }

    return (
        <div className="p-4 space-y-4">
             <div className="text-sm text-gray-500 italic bg-gray-50 p-4 rounded-lg border border-gray-200 text-center">
                 <div className="font-bold mb-2 text-gray-700">未知区域</div>
                 <p className="text-xs">这片区域被迷雾覆盖。</p>
             </div>
             {onExplore && (
                 <button 
                    onClick={() => onExplore(cell.x, cell.y)} 
                    disabled={resources.stamina < 10 || !adjacentToVisible} 
                    className="w-full py-3 bg-indigo-600 text-white rounded shadow-md text-xs font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                 >
                     <Eye size={16} /> 派遣侦查 (消耗 10 体力)
                 </button>
             )}
             {!adjacentToVisible && <div className="text-center text-[10px] text-red-400">只能侦查可见区域周边的迷雾。</div>}
        </div>
    );
};
