
import { CellData, ResourceState, ToolType, ItemType, DisasterType, CellType } from '../../types';
import { ToolResult, STAMINA_COSTS, deductStamina } from './utils';
import * as FarmingActions from './farmingActions';
import * as HarvestActions from './harvestActions';
import * as InteractionActions from './interactionActions';
import * as ConstructionActions from './constructionActions';

export const handleToolAction = (
    cell: CellData, 
    tool: ToolType, 
    targetId: string | null, // can be seed ID or building ID
    resources: ResourceState,
    options: { ignoreStamina?: boolean, unlockedTechs?: string[], hasBase?: boolean, playerId?: string, workerTraits?: string[] } = {}
): ToolResult => {
    const staminaCost = options.ignoreStamina ? 0 : (STAMINA_COSTS[tool] || 0);
    
    // Explicitly check ignoreStamina to avoid blocking AI when player stamina is 0
    if (!options.ignoreStamina && resources.stamina < staminaCost) {
        return { success: false, newCell: cell, newResources: resources, actionLog: "体力不足！请等待明天恢复。" };
    }

    if (cell.disasterType && cell.disasterType !== DisasterType.NONE) {
        if (tool === ToolType.INTERACT || tool === ToolType.DESTROY || tool === ToolType.WATER) {
            const newCell = { ...cell };
            if (cell.disasterType === DisasterType.FIRE) {
                 if (tool === ToolType.WATER || tool === ToolType.INTERACT) {
                     newCell.disasterDurability = (newCell.disasterDurability || 1) - 1;
                     const newResources = deductStamina(resources, staminaCost);
                     
                     if ((newCell.disasterDurability || 0) <= 0) {
                         newCell.disasterType = DisasterType.NONE;
                         return { success: true, newCell, newResources, actionLog: "火灾已扑灭！" };
                     } else {
                         return { success: true, newCell, newResources, actionLog: "正在灭火..." };
                     }
                 }
            }
            if (cell.disasterType === DisasterType.PEST) {
                 if (tool === ToolType.INTERACT || tool === ToolType.DESTROY) {
                     newCell.disasterType = DisasterType.NONE;
                     const newResources = deductStamina(resources, staminaCost);
                     return { success: true, newCell, newResources, actionLog: "害虫已清除。" };
                 }
            }
        }
    }

    switch (tool) {
        case ToolType.HOE:
            return FarmingActions.handleHoe(cell, resources, staminaCost);
        case ToolType.WATER:
            return FarmingActions.handleWater(cell, resources, staminaCost);
        case ToolType.FERTILIZE:
            return FarmingActions.handleFertilize(cell, resources, staminaCost);
        case ToolType.SEED:
            return FarmingActions.handleSeed(cell, resources, staminaCost, targetId);
        case ToolType.GATHER:
            return HarvestActions.handleGather(cell, resources, staminaCost);
        case ToolType.HARVEST:
            return HarvestActions.handleHarvest(cell, resources, staminaCost, options.workerTraits);
        case ToolType.FEED:
            return InteractionActions.handleFeed(cell, resources, staminaCost);
        case ToolType.INTERACT:
            // NEW: Route to Assist if processing
            if (cell.processingData?.isWorking) {
                return InteractionActions.handleAssist(cell, resources, staminaCost);
            }
            return InteractionActions.handleInteract(cell, resources, staminaCost, options.workerTraits);
        case ToolType.BUILD:
            // Handle Start Construction if empty
            if (cell.type === CellType.EMPTY && targetId) {
                return ConstructionActions.handleStartConstruction(cell, targetId as CellType, resources, options.unlockedTechs || [], options.hasBase, options.playerId);
            }
            return ConstructionActions.handleBuildProgress(cell, resources, staminaCost);
        case ToolType.DESTROY:
            return ConstructionActions.handleDestroy(cell, resources, staminaCost);
        default:
            return { success: false, newCell: cell, newResources: resources };
    }
};
