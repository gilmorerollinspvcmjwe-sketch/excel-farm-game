
import React from 'react';
import { CellData, GamePhase, ResourceState, WorkerData, ZoneData, ZonePolicy, ToolType, EnvironmentState, OnlinePlayer, ItemType, CellType, VisibilityState } from '../../types';
import { BUILDINGS } from '../../data/gameData';
import { SidebarInspector } from './sidebar/SidebarInspector';
import { SidebarMarket } from './sidebar/SidebarMarket';
import { SidebarTavern } from './sidebar/SidebarTavern';
import { SidebarLibrary } from './sidebar/SidebarLibrary';
import { SidebarUnknown } from './sidebar/SidebarUnknown';
import { SidebarUnowned } from './sidebar/SidebarUnowned';
import { SidebarMultiSelect } from './sidebar/SidebarMultiSelect';
import { SidebarZoneEditor } from './sidebar/SidebarZoneEditor';
import { SidebarSmithy } from './sidebar/SidebarSmithy';
import { SidebarKitchen } from './sidebar/SidebarKitchen';
import { SidebarOperationsCenter } from './sidebar/SidebarOperationsCenter';

interface SidebarProps {
    selectedCell: { x: number; y: number } | null;
    selectedCells: { x: number; y: number }[];
    grid: CellData[][];
    zones: ZoneData[];
    gamePhase: GamePhase;
    resources: ResourceState;
    workers: WorkerData[];
    candidates: WorkerData[];
    onAssignWorker: (cellId: string) => void;
    onRecruitWorker: () => void;
    onHireWorker: (worker: WorkerData) => void;
    onInvestigateCandidate: (id: string) => void;
    onBuyItem: (item: ItemType, amount: number) => void;
    onSellItem: (item: ItemType, amount: number) => void;
    onExplore: (x: number, y: number) => void;
    onDemolish: () => void;
    onCreateZone: (name: string, color: string) => void;
    onUpdateZonePolicy: (zoneId: string, policy: ZonePolicy) => void;
    onMergeBuildings: () => void;
    onBuyLand: (x: number, y: number) => void;
    onBatchBuyLand: (cells: {x: number, y: number}[]) => void;
    onSetPreferredSeed: (cellId: string, seed: ItemType | undefined) => void;
    onCraft: (recipeId: string) => void;
    onSplit: (cellId: string) => void;
    onRenameAnimal: (cellId: string, name: string) => void;
    onTrainWorker: (workerId: string, bookItemId: string) => void;
    onAssignResident: (cellId: string, workerId: string) => void;
    onEvictResident: (workerId: string) => void;
    onRelocateStart: (cellId: string) => void;
    onUpgrade: (cellId: string) => void;
    onAssist: (cellId: string) => void;
    onOpenView: (view: string) => void;
    playerId: string;
    environment: EnvironmentState;
    onlinePlayers: OnlinePlayer[];
    selectedTool: ToolType;
    tavernRefreshCost: number;
    lastTavernRefreshDay: number;
    currentDay: number;
    onRemoveWorker?: (workerId: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = (props) => {
    const { 
        selectedCell, selectedCells, grid, resources, workers, gamePhase,
        playerId, selectedTool,
    } = props;

    // 1. Multi-Selection
    if (selectedCells.length > 1) {
        // Check if Zone Tool is active
        if (selectedTool === ToolType.ZONE) {
            return <SidebarZoneEditor selectedCount={selectedCells.length} onCreateZone={props.onCreateZone} />;
        }
        
        // Check if unowned selection (for batch buy)
        const allUnowned = selectedCells.every(pos => {
            const c = grid[pos.y][pos.x];
            return c.ownerId !== playerId;
        });

        if (allUnowned) {
             const first = grid[selectedCells[0].y][selectedCells[0].x];
             return (
                 <SidebarUnowned 
                    cell={first} 
                    grid={grid} 
                    resources={resources} 
                    playerId={playerId} 
                    onBuyLand={(x,y) => props.onBuyLand(x,y)} 
                    selectedCount={selectedCells.length}
                    onBatchBuy={() => props.onBatchBuyLand(selectedCells)}
                 />
             );
        }

        return <SidebarMultiSelect selectedCount={selectedCells.length} onDemolish={props.onDemolish} onMergeBuildings={props.onMergeBuildings} />;
    }

    // 2. Single Selection
    if (!selectedCell) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 p-8 text-center bg-gray-50">
                <div className="mb-4 text-6xl opacity-20">?</div>
                <p className="text-sm">请在地图上选择一个地块以查看详情。</p>
            </div>
        );
    }

    const cell = grid[selectedCell.y][selectedCell.x];

    // 3. Visibility Check
    if (cell.visibility === VisibilityState.HIDDEN) {
        return <SidebarUnknown cell={cell} grid={grid} resources={resources} onExplore={props.onExplore} />;
    }

    // 4. Ownership Check
    if (cell.ownerId !== playerId) {
        return <SidebarUnowned cell={cell} grid={grid} resources={resources} playerId={playerId} onBuyLand={(x,y) => props.onBuyLand(x,y)} />;
    }

    // 5. Specific Buildings
    switch (cell.type) {
        case CellType.MARKET:
            return (
                <SidebarMarket 
                    resources={resources} 
                    onBuyItem={props.onBuyItem} 
                    onSellItem={props.onSellItem}
                    onUpgrade={() => props.onUpgrade(cell.id)}
                    onRelocate={() => props.onRelocateStart(cell.id)}
                    onDemolish={props.onDemolish}
                    level={cell.level}
                />
            );
        case CellType.TAVERN:
            const tavernDef = BUILDINGS[CellType.TAVERN];
            const level = cell.level || 1;
            let upgradeCost = undefined;
            if (tavernDef) {
                 upgradeCost = tavernDef.upgradeCosts ? tavernDef.upgradeCosts[level-1] : { gold: (tavernDef.cost.gold)*(level+1), wood: (tavernDef.cost.wood)*(level+1) };
            }
            
            const daysPassed = (props.currentDay || 0) - (props.lastTavernRefreshDay || 0);
            const daysUntil = Math.max(0, 7 - daysPassed);
            const isRefreshDay = daysPassed >= 7 || props.lastTavernRefreshDay === 0;

            return (
                <SidebarTavern 
                    candidates={props.candidates}
                    resources={resources}
                    onHireWorker={props.onHireWorker}
                    onInvestigateCandidate={props.onInvestigateCandidate}
                    onUpgrade={() => props.onUpgrade(cell.id)}
                    tavernLevel={level}
                    upgradeCost={upgradeCost}
                    onDemolish={props.onDemolish}
                    onRelocate={() => props.onRelocateStart(cell.id)}
                    onRefreshCandidates={props.onRecruitWorker}
                    refreshCost={props.tavernRefreshCost}
                    isRefreshDay={isRefreshDay}
                    daysUntil={daysUntil}
                />
            );
        case CellType.LIBRARY:
            return <SidebarLibrary workers={workers} resources={resources} onTrainWorker={props.onTrainWorker} />;
        case CellType.SMITHY:
            return (
                <SidebarSmithy 
                    cell={cell}
                    resources={resources}
                    workers={workers}
                    playerId={playerId}
                    onAssignWorker={props.onAssignWorker}
                    onRemoveWorker={props.onRemoveWorker}
                    onUpgrade={() => props.onUpgrade(cell.id)}
                    onRelocate={() => props.onRelocateStart(cell.id)}
                    onDemolish={props.onDemolish}
                    onEnter={() => props.onOpenView('SMITHY')}
                    onAssist={() => props.onAssist(cell.id)}
                />
            );
        case CellType.KITCHEN:
            return (
                <SidebarKitchen
                    cell={cell}
                    resources={resources}
                    workers={workers}
                    playerId={playerId}
                    onAssignWorker={props.onAssignWorker}
                    onRemoveWorker={props.onRemoveWorker}
                    onCraft={props.onCraft}
                    onUpgrade={() => props.onUpgrade(cell.id)}
                    onRelocate={() => props.onRelocateStart(cell.id)}
                    onDemolish={props.onDemolish}
                    onAssist={() => props.onAssist(cell.id)}
                />
            );
        case CellType.OPERATIONS_CENTER:
            return (
                <SidebarOperationsCenter 
                    cell={cell} 
                    resources={resources} 
                    onUpgrade={() => props.onUpgrade(cell.id)} 
                    onRelocate={() => props.onRelocateStart(cell.id)} 
                    onDemolish={props.onDemolish} 
                    onEnter={() => props.onOpenView('EXPLORATION')}
                />
            );
        default:
            return (
                <SidebarInspector 
                    cell={cell} 
                    grid={grid} 
                    workers={workers} 
                    resources={resources} 
                    environment={props.environment} 
                    zones={props.zones} 
                    playerId={playerId}
                    onAssignWorker={props.onAssignWorker} 
                    onDemolish={props.onDemolish} 
                    onSetPreferredSeed={props.onSetPreferredSeed} 
                    onSplit={props.onSplit} 
                    onUpdateZonePolicy={props.onUpdateZonePolicy} 
                    onRenameAnimal={props.onRenameAnimal} 
                    onAssignResident={props.onAssignResident} 
                    onEvictResident={props.onEvictResident} 
                    onRelocateStart={props.onRelocateStart} 
                    onUpgrade={() => props.onUpgrade(cell.id)} 
                    onAssist={() => props.onAssist(cell.id)}
                    onRemoveWorker={props.onRemoveWorker}
                />
            );
    }
};
