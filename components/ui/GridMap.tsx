
import React from 'react';
import { CellData, GamePhase, VisibilityState } from '../../types';
import { Cell } from './Cell';

interface GridMapProps {
  grid: CellData[][];
  selectedCell: { x: number; y: number } | null;
  gamePhase: GamePhase;
  onCellClick: (x: number, y: number) => void;
  onSpawnSelect: (x: number, y: number) => void;
}

export const GridMap: React.FC<GridMapProps> = ({ grid, selectedCell, gamePhase, onCellClick, onSpawnSelect }) => {
  return (
    <div className="flex-1 overflow-auto bg-gray-500 relative" id="grid-container">
      {/* Headers */}
      <div className="sticky top-0 left-0 z-30 flex">
        <div className="w-10 h-6 bg-[#f3f2f1] border-r border-b border-gray-300 flex-shrink-0 shadow-sm z-40"></div>
        {grid.length > 0 && grid[0].map((_, i) => (
          <div key={i} className="w-24 h-6 bg-[#f3f2f1] border-r border-b border-gray-300 flex items-center justify-center text-xs font-semibold text-gray-600 flex-shrink-0 shadow-sm">
            {String.fromCharCode(65 + i)}
          </div>
        ))}
      </div>
      {/* Rows */}
      <div className="relative">
        {grid.map((row, r) => (
          <div key={r} className="flex h-16">
            <div className="sticky left-0 w-10 bg-[#f3f2f1] border-r border-b border-gray-300 flex items-center justify-center text-xs font-semibold text-gray-600 flex-shrink-0 z-20 shadow-sm">
              {r + 1}
            </div>
            {row.map((cell, c) => {
              const isSelected = selectedCell?.x === c && selectedCell?.y === r;
              const canInteract = gamePhase === GamePhase.PLAYING || (gamePhase === GamePhase.SPAWN_SELECTION && cell.visibility === VisibilityState.VISIBLE);
              
              const handleClick = () => {
                if (!canInteract) return;
                if (gamePhase === GamePhase.SPAWN_SELECTION) {
                    onSpawnSelect(c, r);
                } else {
                    onCellClick(c, r);
                }
              };

              return (
                <div key={cell.id} className="w-24 flex-shrink-0">
                  <Cell 
                    cell={cell} 
                    isSelected={isSelected} 
                    onClick={handleClick} 
                    canInteract={canInteract}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
