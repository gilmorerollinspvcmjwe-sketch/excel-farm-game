
import React, { useState } from 'react';
import { CellData, VisibilityState, GamePhase, CellType, ItemType, ResourceState, ZoneData, WorkerData, EnvironmentState, OnlinePlayer, ToolType, Merchant, RoadLevel, GameState } from '../../types';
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
import { SidebarSmithy } from './sidebar/SidebarSmithy';
import { SidebarOperationsCenter } from './sidebar/SidebarOperationsCenter';
import { SidebarTailor } from './sidebar/SidebarTailor';
import { SidebarWorkshop } from './sidebar/SidebarWorkshop';
import { SidebarLumberYard } from './sidebar/SidebarLumberYard'; // NEW
import { SidebarConsumerBuilding } from './sidebar/SidebarConsumerBuilding'; // NEW
import { BUILDINGS } from '../../data/gameData';
import { SheetView } from './SheetTabs';
import { VisitorData } from '../../type/visitor';

interface SidebarProps {
  selectedCell: { x: number; y: number } | null;
  selectedCells: { x: number; y: number }[];
  grid: CellData[][];
  zones: ZoneData[];
  gamePhase: GamePhase;
  resources: ResourceState;
  workers: any[];
  candidates?: WorkerData[]; 
  manualRefreshCount?: number; 
  merchant?: Merchant | null; 
  currentDay?: number;
  visitors?: VisitorData[];
  state: GameState; 
  onAssignWorker: (cellId: string) => void;
  onRemoveWorker?: (workerId: string) => void; 
  onRecruitWorker?: () => void;
  onHireWorker?: (candidate: WorkerData) => void; 
  onInvestigateCandidate?: (id: string) => void; 
  onBuyItem: (item: ItemType, amount: number) => void;
  onSellItem: (item: ItemType, amount: number) => void;
  onExplore?: (x: number, y: number) => void;
  onDevCheat?: () => void;
  onDemolish: () => void;
  onCreateZone: (name: string, color: string) => void;
  onUpdateZonePolicy: (id: string, policy: any) => void;
  onMergeBuildings: () => void;
  onBuyLand: (x: number, y: number) => void;
  onBatchBuyLand?: (cells: {x: number, y: number}[]) => void; 
  onSetPreferredSeed: (cellId: string, seed: ItemType | undefined) => void;
  onCraft?: (recipeId: string) => void; 
  onCancelCraft?: (cellId: string) => void; 
  onSplit?: (cellId: string) => void; 
  onRenameAnimal?: (cellId: string, name: string) => void; 
  onTrainWorker?: (workerId: string, bookItemId: string) => void;
  onAssignResident?: (cellId: string, workerId: string) => void;
  onEvictResident?: (workerId: string) => void;
  onRelocateStart?: (cellId: string) => void;
  onUpgrade?: (cellId: string) => void;
  onAssist?: (cellId: string) => void; 
  onAddFuel?: (cellId: string) => void;
  onPaveRoad?: (cellId: string, level: RoadLevel) => void; // New
  onCancelInfrastructure?: (cellId: string) => void; // New
  onOpenView?: (view: SheetView) => void;
  
  playerId: string;
  environment?: EnvironmentState; 
  onlinePlayers?: OnlinePlayer[];
  selectedTool?: ToolType; 
}

export const Sidebar: React.FC<SidebarProps> = ({ 
    selectedCell, selectedCells, grid, resources, workers, candidates = [], manualRefreshCount = 0, merchant = null, currentDay = 1, playerId, environment,
    onAssignWorker, onHireWorker, onInvestigateCandidate, onBuyItem, onSellItem, onExplore, onDemolish, zones,
    onMergeBuildings, onBuyLand, onBatchBuyLand, onSetPreferredSeed, onCraft, onCancelCraft, onCreateZone, onUpdateZonePolicy, onSplit, onRenameAnimal, onTrainWorker,
    onAssignResident, onEvictResident, onRelocateStart, onUpgrade, onAssist, onAddFuel, onPaveRoad, onCancelInfrastructure, onOpenView, onRemoveWorker, onRecruitWorker,
    onlinePlayers = [], selectedTool, visitors = [], state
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
                  cell={cell}
                  resources={resources} 
                  merchant={merchant} 
                  currentDay={currentDay}
                  onBuyItem={onBuyItem} 
                  onSellItem={onSellItem} 
                  onUpgrade={() => onUpgrade && onUpgrade(cell.id)}
                  onRelocate={() => onRelocateStart && onRelocateStart(cell.id)}
                  onDemolish={onDemolish}
                  onAddFuel={() => onAddFuel && onAddFuel(cell.id)}
                  onPaveRoad={(cellId, level) => onPaveRoad && onPaveRoad(cellId, level)}
                  onCancelInfrastructure={(cellId) => onCancelInfrastructure && onCancelInfrastructure(cellId)}
                  onAssist={() => onAssist && onAssist(cell.id)}
                  playerId={playerId}
                  level={cell.level || 1}
              />
          );
      }

      // 6. Tavern
      if (cell.type === CellType.TAVERN) {
          const def = BUILDINGS[CellType.TAVERN];
          const level = cell.level || 1;
          
          let nextCost = { gold: 0, wood: 0 };
          if (def) {
              if (def.upgradeCosts && def.upgradeCosts[level - 1]) {
                  nextCost = def.upgradeCosts[level - 1];
              } else {
                  nextCost = { 
                      gold: def.cost.gold * (level + 1), 
                      wood: def.cost.wood * (level + 1)
                  };
              }
          }

          return (
              <SidebarTavern 
                  cell={cell}
                  candidates={candidates} 
                  resources={resources} 
                  manualRefreshCount={manualRefreshCount}
                  onRecruitWorker={onRecruitWorker}
                  onHireWorker={onHireWorker} 
                  onInvestigateCandidate={onInvestigateCandidate}
                  onUpgrade={() => onUpgrade && onUpgrade(cell.id)}
                  tavernLevel={level}
                  upgradeCost={nextCost}
                  onDemolish={onDemolish}
                  onRelocate={() => onRelocateStart && onRelocateStart(cell.id)}
                  onAddFuel={() => onAddFuel && onAddFuel(cell.id)}
                  onPaveRoad={(cellId, level) => onPaveRoad && onPaveRoad(cellId, level)}
                  onCancelInfrastructure={(cellId) => onCancelInfrastructure && onCancelInfrastructure(cellId)}
                  onAssist={() => onAssist && onAssist(cell.id)}
                  playerId={playerId}
              />
          );
      }

      // 7. Kitchen
      if (cell.type === CellType.KITCHEN) {
          return (
              <SidebarKitchen 
                  cell={cell}
                  resources={resources}
                  workers={workers}
                  onAssignWorker={onAssignWorker}
                  onRemoveWorker={onRemoveWorker}
                  playerId={playerId}
                  onCraft={onCraft || (() => {})}
                  onUpgrade={() => onUpgrade && onUpgrade(cell.id)}
                  onRelocate={() => onRelocateStart && onRelocateStart(cell.id)}
                  onDemolish={onDemolish}
                  onAssist={() => onAssist && onAssist(cell.id)}
                  onCancelCraft={() => onCancelCraft && onCancelCraft(cell.id)}
                  onAddFuel={() => onAddFuel && onAddFuel(cell.id)}
                  onPaveRoad={(cellId, level) => onPaveRoad && onPaveRoad(cellId, level)}
                  onCancelInfrastructure={(cellId) => onCancelInfrastructure && onCancelInfrastructure(cellId)}
                  onSetPreferredSeed={onSetPreferredSeed} // Added
              />
          );
      }

      // 8. Library
      if (cell.type === CellType.LIBRARY) {
          return (
              <SidebarLibrary 
                  cell={cell}
                  workers={workers}
                  resources={resources}
                  onTrainWorker={onTrainWorker || (() => {})}
                  onUpgrade={() => onUpgrade && onUpgrade(cell.id)}
                  onRelocate={() => onRelocateStart && onRelocateStart(cell.id)}
                  onDemolish={onDemolish}
                  onAddFuel={() => onAddFuel && onAddFuel(cell.id)}
                  playerId={playerId}
                  onPaveRoad={(cellId, level) => onPaveRoad && onPaveRoad(cellId, level)}
                  onCancelInfrastructure={(cellId) => onCancelInfrastructure && onCancelInfrastructure(cellId)}
                  onAssist={() => onAssist && onAssist(cell.id)}
              />
          );
      }

      // 9. Smithy
      if (cell.type === CellType.SMITHY) {
          return (
              <SidebarSmithy 
                  cell={cell}
                  resources={resources}
                  workers={workers}
                  onAssignWorker={onAssignWorker}
                  onRemoveWorker={onRemoveWorker}
                  playerId={playerId}
                  onUpgrade={() => onUpgrade && onUpgrade(cell.id)}
                  onRelocate={() => onRelocateStart && onRelocateStart(cell.id)}
                  onDemolish={onDemolish}
                  onEnter={() => onOpenView && onOpenView('SMITHY')}
                  onAssist={() => onAssist && onAssist(cell.id)}
                  onCancelCraft={() => onCancelCraft && onCancelCraft(cell.id)}
                  onAddFuel={() => onAddFuel && onAddFuel(cell.id)}
                  onPaveRoad={(cellId, level) => onPaveRoad && onPaveRoad(cellId, level)}
                  onCancelInfrastructure={(cellId) => onCancelInfrastructure && onCancelInfrastructure(cellId)}
                  onSetPreferredSeed={onSetPreferredSeed} // Added
              />
          );
      }

      // 10. Operations Center
      if (cell.type === CellType.OPERATIONS_CENTER) {
          return (
              <SidebarOperationsCenter 
                  cell={cell}
                  resources={resources}
                  onUpgrade={() => onUpgrade && onUpgrade(cell.id)}
                  onRelocate={() => onRelocateStart && onRelocateStart(cell.id)}
                  onDemolish={onDemolish}
                  onEnter={() => onOpenView && onOpenView('EXPLORATION')}
                  onAddFuel={() => onAddFuel && onAddFuel(cell.id)}
                  onPaveRoad={(cellId, level) => onPaveRoad && onPaveRoad(cellId, level)}
                  onCancelInfrastructure={(cellId) => onCancelInfrastructure && onCancelInfrastructure(cellId)}
                  onAssist={() => onAssist && onAssist(cell.id)}
                  playerId={playerId}
              />
          );
      }

      // 11. Tailor
      if (cell.type === CellType.TAILOR) {
          return (
              <SidebarTailor
                  cell={cell}
                  resources={resources}
                  workers={workers}
                  onAssignWorker={onAssignWorker}
                  onRemoveWorker={onRemoveWorker}
                  playerId={playerId}
                  onCraft={onCraft || (() => {})}
                  onUpgrade={() => onUpgrade && onUpgrade(cell.id)}
                  onRelocate={() => onRelocateStart && onRelocateStart(cell.id)}
                  onDemolish={onDemolish}
                  onAssist={() => onAssist && onAssist(cell.id)}
                  onCancelCraft={() => onCancelCraft && onCancelCraft(cell.id)}
                  onAddFuel={() => onAddFuel && onAddFuel(cell.id)}
                  onPaveRoad={(cellId, level) => onPaveRoad && onPaveRoad(cellId, level)}
                  onCancelInfrastructure={(cellId) => onCancelInfrastructure && onCancelInfrastructure(cellId)}
                  onSetPreferredSeed={onSetPreferredSeed} // Added
              />
          );
      }

      // 12. Workshop
      if (cell.type === CellType.WORKSHOP) {
          return (
              <SidebarWorkshop
                  cell={cell}
                  resources={resources}
                  workers={workers}
                  onAssignWorker={onAssignWorker}
                  onRemoveWorker={onRemoveWorker}
                  playerId={playerId}
                  onCraft={onCraft || (() => {})}
                  onUpgrade={() => onUpgrade && onUpgrade(cell.id)}
                  onRelocate={() => onRelocateStart && onRelocateStart(cell.id)}
                  onDemolish={onDemolish}
                  onAssist={() => onAssist && onAssist(cell.id)}
                  onCancelCraft={() => onCancelCraft && onCancelCraft(cell.id)}
                  onAddFuel={() => onAddFuel && onAddFuel(cell.id)}
                  onPaveRoad={(cellId, level) => onPaveRoad && onPaveRoad(cellId, level)}
                  onCancelInfrastructure={(cellId) => onCancelInfrastructure && onCancelInfrastructure(cellId)}
                  onSetPreferredSeed={onSetPreferredSeed} // Added
              />
          );
      }

      // 13. Lumber Yard (NEW)
      if (cell.type === CellType.LUMBER_YARD) {
          return (
              <SidebarLumberYard
                  cell={cell}
                  resources={resources}
                  workers={workers}
                  onAssignWorker={onAssignWorker}
                  onRemoveWorker={onRemoveWorker}
                  playerId={playerId}
                  onCraft={onCraft || (() => {})}
                  onUpgrade={() => onUpgrade && onUpgrade(cell.id)}
                  onRelocate={() => onRelocateStart && onRelocateStart(cell.id)}
                  onDemolish={onDemolish}
                  onAssist={() => onAssist && onAssist(cell.id)}
                  onCancelCraft={() => onCancelCraft && onCancelCraft(cell.id)}
                  onAddFuel={() => onAddFuel && onAddFuel(cell.id)}
                  onPaveRoad={(cellId, level) => onPaveRoad && onPaveRoad(cellId, level)}
                  onCancelInfrastructure={(cellId) => onCancelInfrastructure && onCancelInfrastructure(cellId)}
                  onSetPreferredSeed={onSetPreferredSeed} // Added
              />
          );
      }

      // 14. Consumer Buildings (Hotels, Restaurants, Shops)
      const consumerBuildingTypes = [
          'HOTEL_1', 'HOTEL_2', 'HOTEL_3',
          'RESTAURANT', 'SNACK_STAND', 'TAVERN',
          'EQUIPMENT_SHOP', 'SOUVENIR_SHOP'
      ];
      if (consumerBuildingTypes.includes(cell.type)) {
          return (
              <SidebarConsumerBuilding
                  cell={cell}
                  state={state}
                  resources={resources}
                  visitors={visitors}
                  onRestock={(buildingId, items) => {}}
                  onSetAutoRestock={(buildingId, enabled) => {}}
                  onSetRestockThreshold={(buildingId, threshold) => {}}
                  onUpgrade={() => onUpgrade && onUpgrade(cell.id)}
                  onDemolish={onDemolish}
                  onRelocate={() => onRelocateStart && onRelocateStart(cell.id)}
                  onAddFuel={() => onAddFuel && onAddFuel(cell.id)}
                  onPaveRoad={(cellId, level) => onPaveRoad && onPaveRoad(cellId, level)}
                  onCancelInfrastructure={(cellId) => onCancelInfrastructure && onCancelInfrastructure(cellId)}
                  onAssist={(cellId) => onAssist && onAssist(cellId)}
                  playerId={playerId}
              />
          );
      }

      // 15. General Inspector
      return (
          <SidebarInspector 
              cell={cell} 
              grid={grid} 
              workers={workers} 
              resources={resources} 
              environment={environment}
              zones={zones} 
              onAssignWorker={onAssignWorker}
              onRemoveWorker={onRemoveWorker} 
              onDemolish={onDemolish} 
              onSetPreferredSeed={onSetPreferredSeed} 
              onSplit={onSplit}
              onUpdateZonePolicy={onUpdateZonePolicy} 
              onRenameAnimal={onRenameAnimal}
              onAssignResident={onAssignResident}
              onEvictResident={onEvictResident}
              onRelocateStart={onRelocateStart}
              onUpgrade={onUpgrade}
              onAssist={() => onAssist && onAssist(cell.id)}
              onAddFuel={() => onAddFuel && onAddFuel(cell.id)}
              onPaveRoad={(level) => onPaveRoad && onPaveRoad(cell.id, level)} 
              onCancelInfrastructure={() => onCancelInfrastructure && onCancelInfrastructure(cell.id)} // Pass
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
