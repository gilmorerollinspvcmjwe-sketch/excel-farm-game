
import { CellData, ResourceState, ToolType, ItemType, DisasterType, CellType } from '../../types';
import { ToolResult, STAMINA_COSTS, deductStamina } from './utils';
import * as FarmingActions from './farmingActions';
import * as HarvestActions from './harvestActions';
import * as InteractionActions from './interactionActions';
import * as ConstructionActions from './constructionActions';

// Helper to determine player manual efficiency based on inventory AND equipment vault
const getPlayerEfficiency = (resources: ResourceState): number => {
    let bestEff = 0.5; // Base penalty for bare hands

    // 1. Check Inventory (Legacy / Fallback for stackable tools if any)
    if ((resources.inventory[ItemType.IRON_TOOL] || 0) > 0) bestEff = Math.max(bestEff, 1.5);
    else if ((resources.inventory[ItemType.STONE_TOOL] || 0) > 0) bestEff = Math.max(bestEff, 1.25);
    else if ((resources.inventory[ItemType.WOODEN_TOOL] || 0) > 0) bestEff = Math.max(bestEff, 1.1);

    // 2. Check Equipment Vault (New Logic)
    // Scan all equipment for the highest efficiency value
    if (resources.equipment) {
        for (const equip of resources.equipment) {
            if (equip.efficiency && equip.efficiency > bestEff) {
                bestEff = equip.efficiency;
            }
        }
    }
    
    return bestEff;
};

export const handleToolAction = (
    cell: CellData, 
    tool: ToolType, 
    targetId: string | null, // can be seed ID or building ID
    resources: ResourceState,
    options: { ignoreStamina?: boolean, unlockedTechs?: string[], hasBase?: boolean, playerId?: string, workerTraits?: string[] } = {}
): ToolResult => {
    let staminaCost = STAMINA_COSTS[tool] || 0;
    
    // Manual Player Action Logic
    if (!options.ignoreStamina) {
        // Apply Global Tool Efficiency
        const efficiency = getPlayerEfficiency(resources);
        
        // Cost = Base / Efficiency. 
        // e.g. Base 10, Eff 0.5 -> 20. 
        // e.g. Base 10, Eff 1.5 -> 7.
        staminaCost = Math.ceil(staminaCost / efficiency);

        if (resources.stamina < staminaCost) {
            const toolMsg = efficiency < 1.0 ? "(未持有工具，效率低下)" : "";
            return { success: false, newCell: cell, newResources: resources, actionLog: `体力不足！需要 ${staminaCost} 点 ${toolMsg}` };
        }
    } else {
        // If ignoring stamina (Automation/Batch), cost is 0 here. 
        // Automation handles its own deduction logic in workerAutomation.ts
        staminaCost = 0;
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
            // NEW: Route to Assist if processing or infra task
            if (cell.processingData?.isWorking || cell.infrastructureTask || (cell.type === CellType.CONSTRUCTION)) {
                return InteractionActions.handleAssist(cell, resources, staminaCost);
            }
            // Pass targetId as selectedItem for aquaculture stocking
            return InteractionActions.handleInteract(cell, resources, staminaCost, options.workerTraits, targetId as ItemType | null);
        case ToolType.BUILD:
            // Handle Start Construction if empty
            if (cell.type === CellType.EMPTY && targetId) {
                return ConstructionActions.handleStartConstruction(cell, targetId as CellType, resources, options.unlockedTechs || [], options.hasBase, options.playerId);
            }
            // Handle Progress (Roads/Upgrades/Buildings)
            if (cell.infrastructureTask || (cell.type === CellType.CONSTRUCTION && cell.constructionData)) {
                return ConstructionActions.handleBuildProgress(cell, resources, staminaCost);
            }
            return { success: false, newCell: cell, newResources: resources };
        case ToolType.DESTROY:
            return ConstructionActions.handleDestroy(cell, resources, staminaCost);
        default:
            return { success: false, newCell: cell, newResources: resources };
    }
};
