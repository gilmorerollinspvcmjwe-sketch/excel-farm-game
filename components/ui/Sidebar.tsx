
import React, { useState } from 'react';
import { CellData, VisibilityState, GamePhase, CellType, ItemType, ResourceState, ZoneData, WorkerData, EnvironmentState, OnlinePlayer, ToolType } from '../../types';
import { Info, ChevronRight, ChevronLeft, Pickaxe } from 'lucide-react';
import { SidebarUnknown } from './sidebar/SidebarUnknown';
import { SidebarUnowned } from './sidebar/SidebarUnowned';
import { SidebarMarket } from './sidebar/SidebarMarket';
import { SidebarTavern } from './sidebar/SidebarTavern';
import { SidebarMultiSelect } from './sidebar/SidebarMultiSelect';
import { SidebarInspector } from './sidebar/SidebarInspector';
import { SidebarKitchen } from './sidebar/SidebarKitchen';
import { SidebarZoneEditor } from './sidebar/SidebarZoneEditor';
import { SidebarLibrary } from './sidebar/SidebarLibrary';

interface SidebarProps {
  selectedCell: { x: number; y: number } | null;
  selectedCells: { x: number; y: number }[];
  grid: CellData[][];
  zones: ZoneData[];
  gamePhase: GamePhase;
  resources: ResourceState;
  workers: any[];
  candidates?: WorkerData[]; 
  onAssignWorker: (cellId: string) => void;
  onRecruitWorker?: () => void;
  onHireWorker?: (id: string) => void;
  onBuyItem: (item: ItemType, amount: number) => void;
  onSellItem: (item: ItemType, amount: number) => void;
  onExplore?: (x: number, y: number) => void;
  onDemolish: () => void;
  onCreateZone: (name: string, color: string) => void;
  onUpdateZonePolicy: (id: string, policy: any) => void;
  onMergeBuildings: () => void;
  onBuyLand: (x: number, y: number) => void;
  onBatchBuyLand?: (cells: {x: number, y: number}[]) => void; 
  onSetPreferredSeed: (cellId: string, seed: ItemType | undefined) => void;
  onCraft?: (recipeId: string) => void; 
  onSplit?: (cellId: string) => void; 
  onRenameAnimal?: (cellId: string, name: string) => void; 
  onTrainWorker?: (workerId: string, bookItemId: string) => void;
  playerId: string;
  environment?: EnvironmentState; 
  onlinePlayers?: OnlinePlayer[];
  selectedTool?: ToolType; 
}

export const Sidebar: React.FC<SidebarProps> = ({ 
    selectedCell, selectedCells, grid, resources, workers, candidates = [], playerId, environment,
    onAssignWorker, onHireWorker, onBuyItem, onSellItem, onExplore, onDemolish, zones,
    onMergeBuildings, onBuyLand, onBatchBuyLand, onSetPreferredSeed, onCraft, onCreateZone, onUpdateZonePolicy, onSplit, onRenameAnimal, onTrainWorker,
    onlinePlayers = [], selectedTool
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  if (isCollapsed) {
      return (
          <div className="w-8 bg-gray-100 border-l border-gray-300 flex flex-col items-center py-4 cursor-pointer hover:bg-gray-200 transition-colors z-30 h-full shadow-md" onClick={() => setIsCollapsed(false)}>
              <Info size={16} className="text-gray-500"/>
              <div className="flex-1"></div>
              <ChevronLeft size={16} className="text-gray-400"/>
          </div>
      );
  }

  const renderContent = () => {
      // 1. Multi-Select Handling
      if (selectedCells.length > 1) {
          
          const allOwned = selectedCells.every(pos => {
              const c = grid[pos.y][pos.x];
              return c.ownerId === playerId;
          });

          // Only show Zone Editor if Zone Tool is active
          if (allOwned && selectedTool === ToolType.ZONE) {
               return (
                   <SidebarZoneEditor 
                       selectedCount={selectedCells.length} 
                       onCreateZone={onCreateZone} 
                   />
               );
          }

          const allUnowned = selectedCells.every(pos => {
              const c = grid[pos.y][pos.x];
              return c.ownerId !== playerId && c.type === CellType.EMPTY && c.visibility === VisibilityState.VISIBLE;
          });

          if (allUnowned) {
              const firstCell = grid[selectedCells[0].y][selectedCells[0].x];
              return (
                  <SidebarUnowned 
                      cell={firstCell} 
                      grid={grid} 
                      resources={resources} 
                      playerId={playerId} 
                      onBuyLand={onBuyLand}
                      selectedCount={selectedCells.length}
                      onBatchBuy={() => onBatchBuyLand && onBatchBuyLand(selectedCells)}
                  />
              );
          }

          return (
              <SidebarMultiSelect 
                  selectedCount={selectedCells.length} 
                  onDemolish={onDemolish} 
                  onMergeBuildings={onMergeBuildings} 
              />
          );
      }

      // 2. No Selection
      if (!selectedCell) {
          return (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 p-6 text-center space-y-4">
                <div className="p-4 bg-gray-50 rounded-full border border-gray-100">
                    <Pickaxe size={32} className="opacity-20"/>
                </div>
                <div>
                    <div className="font-bold text-sm mb-1 text-gray-600">无选择</div>
                    <div className="text-xs">选择一个单元格以查看属性。</div>
                </div>
            </div>
          );
      }

      const cell = grid[selectedCell.y][selectedCell.x];

      // 3. Unknown Area
      if (cell.visibility === VisibilityState.HIDDEN) {
          return (
              <SidebarUnknown 
                  cell={cell} 
                  grid={grid} 
                  resources={resources} 
                  onExplore={onExplore} 
              />
          );
      }

      // 4. Unowned Area
      if (cell.ownerId !== playerId && cell.type === CellType.EMPTY) {
          return (
              <SidebarUnowned 
                  cell={cell} 
                  grid={grid} 
                  resources={resources} 
                  playerId={playerId} 
                  onBuyLand={onBuyLand} 
              />
          );
      }

      // 5. Market
      if (cell.type === CellType.MARKET) {
          return (
              <SidebarMarket 
                  resources={resources} 
                  onBuyItem={onBuyItem} 
                  onSellItem={onSellItem} 
              />
          );
      }

      // 6. Tavern
      if (cell.type === CellType.TAVERN) {
          return (
              <SidebarTavern 
                  candidates={candidates} 
                  resources={resources} 
                  onHireWorker={onHireWorker} 
              />
          );
      }

      // 7. Kitchen
      if (cell.type === CellType.KITCHEN) {
          return (
              <SidebarKitchen 
                  cell={cell}
                  resources={resources}
                  onCraft={onCraft || (() => {})}
              />
          );
      }

      // 8. Library (NEW)
      if (cell.type === CellType.LIBRARY) {
          return (
              <SidebarLibrary 
                  workers={workers}
                  resources={resources}
                  onTrainWorker={onTrainWorker || (() => {})}
              />
          );
      }

      // 9. General Inspector
      return (
          <SidebarInspector 
              cell={cell} 
              grid={grid} 
              workers={workers} 
              resources={resources} 
              environment={environment}
              zones={zones} // PASS ZONES
              onAssignWorker={onAssignWorker} 
              onDemolish={onDemolish} 
              onSetPreferredSeed={onSetPreferredSeed} 
              onSplit={onSplit}
              onUpdateZonePolicy={onUpdateZonePolicy} // PASS HANDLER
              onRenameAnimal={onRenameAnimal}
              playerId={playerId} 
          />
      );
  };

  return (
    <div className="w-[320px] bg-white border-l border-gray-300 flex flex-col shadow-xl z-30 h-full transition-all duration-300">
      {/* Title */}
      <div className="p-2 bg-[#f3f2f1] border-b border-gray-300 font-bold text-gray-700 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2"><Info size={16} className="text-[#217346]"/> 检查器</div>
          <button onClick={() => setIsCollapsed(true)} className="hover:bg-gray-200 p-1 rounded"><ChevronRight size={16} /></button>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col custom-scrollbar bg-white">
          {renderContent()}
      </div>
    </div>
  );
};
