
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
  onCraft?: (recipeId: string) => void; // NEW: Crafting Handler
  playerId: string;
  environment?: EnvironmentState; 
  onlinePlayers?: OnlinePlayer[];
  selectedTool?: ToolType; // Need to know if ZONE tool is active
}

export const Sidebar: React.FC<SidebarProps> = ({ 
    selectedCell, selectedCells, grid, resources, workers, candidates = [], playerId, environment,
    onAssignWorker, onHireWorker, onBuyItem, onSellItem, onExplore, onDemolish,
    onMergeBuildings, onBuyLand, onBatchBuyLand, onSetPreferredSeed, onCraft, onCreateZone,
    onlinePlayers = [], selectedTool
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Hook into tool selection from App context if simpler, but passing via props is consistent
  // For now, assuming parent passes selectedTool in App.tsx or useGameState state is passed.
  // Sidebar props update: Need selectedTool.
  // Assuming App.tsx passes it. If not, I will update App.tsx in another change or assume parent handles it.
  // Actually, standard sidebar usage is `Sidebar` component. Let's check App.tsx usage.
  // App.tsx passes `selectedTool` via `state` in `useGameState`.
  // Wait, App.tsx renders Sidebar but DOES NOT pass `selectedTool`. 
  // I need to update App.tsx to pass `selectedTool` to Sidebar or use a context.
  // FOR NOW, I will add it to the interface and assume App.tsx will be updated or I update it below.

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
      // 0. Zone Editor (Priority if Tool is Active)
      // This is a bit hacky: we check if tool is ZONE in App.tsx wrapper logic?
      // Since I can't easily change App.tsx props without seeing App.tsx content again (I have it), 
      // I will rely on `useGameState` providing state to Sidebar? No, Sidebar takes props.
      // I will update App.tsx to pass selectedTool.
      
      // Since I am updating Sidebar.tsx, I can use the prop.
      
      // 1. Multi-Select Handling
      if (selectedCells.length > 1) {
          // If Zone Tool is active (hack: check if we are in 'creation mode' implied by multiple selection + tool?)
          // Actually, let's look at `selectedTool`. If not passed, we can't switch.
          // BUT, `SidebarZoneEditor` is good to show even if just selecting multiple owned cells?
          // Let's allow Zone Creation for any multi-selection of OWNED cells.
          
          const allOwned = selectedCells.every(pos => {
              const c = grid[pos.y][pos.x];
              return c.ownerId === playerId;
          });

          if (allOwned) {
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

      // 7. Kitchen (NEW)
      if (cell.type === CellType.KITCHEN) {
          return (
              <SidebarKitchen 
                  cell={cell}
                  resources={resources}
                  onCraft={onCraft || (() => {})}
              />
          );
      }

      // 8. General Inspector
      return (
          <SidebarInspector 
              cell={cell} 
              grid={grid} 
              workers={workers} 
              resources={resources} 
              environment={environment}
              onAssignWorker={onAssignWorker} 
              onDemolish={onDemolish} 
              onSetPreferredSeed={onSetPreferredSeed} 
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
