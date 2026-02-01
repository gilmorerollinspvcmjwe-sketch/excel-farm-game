
import { CellData, CellType, ResourceState, DisasterType, HazardType, SeasonalStats, ItemCategory } from '../../types';
import { BUILDINGS, ITEMS } from '../../data/gameData';
import { ANIMAL_TAGS } from '../../data/animalTags';
import { ToolResult, deductStamina, createEffect, addToInventory, getRandomInt } from './utils';
import * as FishingSystem from '../fishingSystem';
import * as BuildingSystem from '../buildingSystem';
import { recalculateMaxPopulation } from '../workers/housingSystem';

export const handleStartConstruction = (cell: CellData, targetType: CellType, resources: ResourceState, unlockedTechs: string[], hasBase?: boolean, playerId?: string): ToolResult => {
    const def = BUILDINGS[targetType];
    if (!def) return { success: false, newCell: cell, newResources: resources, actionLog: "无效的建筑类型。" };

    // ONE CAMP LIMIT
    if (targetType === CellType.CAMP && hasBase) {
        return { success: false, newCell: cell, newResources: resources, actionLog: "你只能拥有一个农场主小屋（基地）。" };
    }

    if (!BuildingSystem.canAffordBuilding(targetType, resources)) {
        return { success: false, newCell: cell, newResources: resources, actionLog: `资源不足！需要 $${def.cost.gold}, 🪵${def.cost.wood}` };
    }

    const check = BuildingSystem.canBuildOnCell(targetType, cell, unlockedTechs);
    if (!check.allowed) {
        return { success: false, newCell: cell, newResources: resources, actionLog: check.reason };
    }

    const newResources = BuildingSystem.deductResourcesForBuilding(targetType, resources);
    const newCell: CellData = {
        ...cell,
        type: CellType.CONSTRUCTION,
        constructionData: {
            targetBuildingType: targetType,
            currentProgress: 0,
            totalDuration: def.buildTime || 1,
            mode: 'BUILD'
        }
    };

    const statsUpdate: Partial<SeasonalStats> = {};

    if (targetType === CellType.CAMP && !cell.ownerId && playerId) {
        newCell.ownerId = playerId;
    }

    if (newCell.constructionData!.totalDuration === 0) {
        newCell.type = targetType;
        newCell.constructionData = undefined;
        // Instant build handling for population
        if (def.popCapBonus) {
            newResources.maxPopulation += def.popCapBonus;
        }
        if (def.storageBonus) {
            newResources.storageCapacity += def.storageBonus;
        }
        statsUpdate.buildingsConstructed = 1;
        return { success: true, newCell, newResources, actionLog: `${def.name} 建造完成！`, statsUpdate };
    }

    return { success: true, newCell, newResources: deductStamina(newResources, 0), actionLog: `已下达建造指令: ${def.name}` };
};

export const handleBuildProgress = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const extraCells: CellData[] = [];
    
    if (cell.type === CellType.CONSTRUCTION && cell.constructionData) {
        newCell.constructionData = { ...cell.constructionData, currentProgress: cell.constructionData.currentProgress + 1 };
        let newResources = deductStamina(resources, staminaCost);
        
        // Finalization logic allows manual progress
        if (newCell.constructionData.currentProgress >= newCell.constructionData.totalDuration) {
            const data = newCell.constructionData;
            
            if (data.mode === 'DEMOLISH') {
                 // Finalize Demolish
                 newCell.type = CellType.EMPTY;
                 newCell.constructionData = undefined;
                 
                 // Handle Merged Demolition Cleanup (Manual Finish)
                 if (newCell.mergeData && newCell.mergeData.isMaster) {
                     const { width, height } = newCell.mergeData;
                     const startX = newCell.x;
                     const startY = newCell.y;
                     
                     // Clear Master
                     newCell.mergeData = undefined; 
                     newCell.level = 1;

                     // Generate Updates for Neighbors
                     for (let dy = 0; dy < height; dy++) {
                         for (let dx = 0; dx < width; dx++) {
                             if (dx === 0 && dy === 0) continue; // Skip master
                             
                             // We don't have the full grid here, but we can return partial updates via extraCells.
                             // The system handling ToolResult must apply these by ID or coord.
                             // Since we know the coords relative to master:
                             extraCells.push({
                                 ...newCell, // Inherit basic props (ownerId etc)
                                 id: `temp_neighbor_${Date.now()}_${dx}_${dy}`, // ID will be resolved by grid lookup in useGridInteraction usually, or we assume coords
                                 x: startX + dx,
                                 y: startY + dy,
                                 type: CellType.EMPTY,
                                 mergeData: undefined,
                                 workerId: null,
                                 workerIds: [],
                                 residentIds: [],
                                 item: undefined,
                                 constructionData: undefined
                             } as CellData);
                         }
                     }
                 }

                 return { 
                     success: true, 
                     newCell, 
                     newResources, 
                     extraCells, // Return neighbors to clear
                     actionLog: "拆除完成！", 
                     statsUpdate: { buildingsDemolished: 1 } 
                 };

            } else if (data.mode === 'UPGRADE') {
                 newCell.type = data.targetBuildingType; // Restore original type
                 newCell.level = (newCell.level || 1) + 1;
                 newCell.constructionData = undefined;
                 newCell.isPaused = false;
                 
                 const def = BUILDINGS[data.targetBuildingType];
                 if (def) {
                     if (def.popCapBonus) newResources.maxPopulation += def.popCapBonus;
                     if (def.storageBonus) newResources.storageCapacity += def.storageBonus;
                     if (def.type === CellType.BARN) newCell.troughCapacity = (newCell.troughCapacity || 20) + 20;
                 }
                 
                 return { success: true, newCell, newResources, actionLog: "升级完成！" };
            } else {
                const targetType = data.targetBuildingType;
                const targetDef = BUILDINGS[targetType];
                newCell.type = targetType;
                newCell.constructionData = undefined;
                newCell.workerId = null; 

                if (targetDef.type === CellType.FISHING_HUT) {
                    newCell.fishingData = FishingSystem.initializeFishingHut();
                }
                if (targetDef.residentCapacity) {
                    newCell.residentIds = [];
                }

                // If not relocate, we add bonuses. (Relocate handles restoring bonuses in growthSystem usually, but for manual finish here:
                // Relocate clears source immediately, so we need to add back bonuses now)
                if (targetDef.storageBonus) newResources.storageCapacity += targetDef.storageBonus;
                if (targetDef.popCapBonus) newResources.maxPopulation += targetDef.popCapBonus;

                const action = data.mode === 'RELOCATE' ? '搬迁' : '建造';
                return { success: true, newCell, newResources, actionLog: `${targetDef.name} ${action}完成！`, statsUpdate: { buildingsConstructed: 1 } };
            }
        }
        return { success: true, newCell, newResources, actionLog: "推进了施工进度。" };
    } else {
        return { success: false, newCell, newResources: resources, actionLog: "请点击[施工现场]进行建造。" };
    }
};

export const handleDestroy = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    let newCell = { ...cell };
    const bDef = BUILDINGS[cell.type];
    let newResources = { ...resources };
    
    if (newCell.type === CellType.CAMP) {
        return { success: false, newCell, newResources: resources, actionLog: "无法拆除主基地！" };
    }

    if (newCell.mergeData && newCell.mergeData.isMaster) {
        const width = newCell.mergeData.width;
        const height = newCell.mergeData.height;
        const mergeSize = width * height;

        // START MERGE DEMOLITION (Time-Based)
        newCell.type = CellType.CONSTRUCTION;
        // Note: We keep mergeData so the cell renders as a big construction site.
        
        // Clear contents
        newCell.item = undefined;
        newCell.workerId = null;
        newCell.workerIds = [];
        newCell.residentIds = [];
        newCell.fishingData = undefined;
        newCell.processingData = undefined;
        newCell.animalState = undefined;
        newCell.productReady = false;
        newCell.productCount = 0;

        const baseBuildTime = bDef?.buildTime || 2;
        const demolishTime = Math.ceil(baseBuildTime / 2) * mergeSize;

        newCell.constructionData = {
            targetBuildingType: CellType.EMPTY,
            currentProgress: 0,
            totalDuration: demolishTime,
            mode: 'DEMOLISH'
        };

        // Deduct Bonuses Immediately (Scaled)
        if (bDef) {
            if (bDef.storageBonus) newResources.storageCapacity -= (bDef.storageBonus * mergeSize);
            if (bDef.popCapBonus) newResources.maxPopulation -= (bDef.popCapBonus * mergeSize);
        }

        return { 
            success: true, 
            newCell, 
            newResources: deductStamina(newResources, staminaCost), 
            actionLog: `开始拆除联合建筑 (需 ${demolishTime} 周期)...`, 
        };
    }

    if (newCell.disasterType && newCell.disasterType !== DisasterType.NONE) {
         if (newCell.disasterType === DisasterType.PEST) {
             newCell.disasterType = DisasterType.NONE;
             return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "害虫已清除。" };
         }
    }

    if (newCell.hazardType && newCell.hazardType !== HazardType.NONE) {
        newCell.hazardType = HazardType.NONE;
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "清理了环境障碍。" };
    }

    // --- SLAUGHTER / DESTROY ITEM ---
    if (cell.item && !cell.readyToHarvest && !cell.productReady) {
        const itemDef = ITEMS[cell.item];
        
        // NEW: Slaughter Logic
        if (itemDef.isAnimal && cell.type === CellType.BARN) {
            // FIX: If already processing, do NOT block demolish.
            // Instead, skip the slaughter start block and fall through to item clearing (Cancel/Kill).
            if (!cell.processingData?.isWorking) {
                // Scale workload by merge size
                const mergeSize = cell.mergeData ? (cell.mergeData.width * cell.mergeData.height) : 1;
                const baseWorkload = itemDef.slaughterWorkload || 20; 
                const workload = baseWorkload * mergeSize;

                newCell.processingData = {
                    recipeId: 'SLAUGHTER',
                    currentProgress: 0,
                    maxProgress: workload,
                    outputItem: cell.item, // Placeholder, output logic in harvestActions
                    isWorking: true
                };
                
                return {
                    success: true,
                    newCell,
                    newResources: deductStamina(newResources, staminaCost),
                    actionLog: `开始宰杀处理: ${itemDef.name} x${mergeSize} (需 ${workload} 工时)...`
                };
            }
            // If isWorking is true, we fall through to the logic below, which clears the item and stops processing.
        }

        // Standard Crop Destruction / Animal Cancellation (Instant)
        newCell.item = undefined;
        newCell.growth = 0;
        newCell.currentStage = 0;
        newCell.witheringCount = 0;
        newCell.readyToHarvest = false;
        newCell.productReady = false;
        newCell.animalState = undefined;
        newCell.processingData = undefined; // Ensure processing is cleared
        
        return { 
            success: true, 
            newCell, 
            newResources: deductStamina(newResources, staminaCost), 
            actionLog: "铲除了目标。"
        };
    }
    
    if (cell.type === CellType.FISHING_HUT && cell.fishingData && cell.fishingData.isFishing) {
        newCell.fishingData = FishingSystem.initializeFishingHut();
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "清除了诱饵。" };
    }

    if (cell.type !== CellType.EMPTY) {
        // START DEMOLITION (Time-Based)
        newCell.type = CellType.CONSTRUCTION; 
        // FIX: Ensure contents are cleared when demolishing a building
        newCell.item = undefined;
        newCell.processingData = undefined;
        newCell.animalState = undefined;
        newCell.productReady = false;
        newCell.productCount = 0;
        newCell.fishingData = undefined;
        
        // Duration = BuildTime / 2
        const baseBuildTime = bDef?.buildTime || 2;
        const demolishTime = Math.ceil(baseBuildTime / 2);

        newCell.constructionData = {
            targetBuildingType: CellType.EMPTY, // Target is emptiness
            currentProgress: 0,
            totalDuration: demolishTime,
            mode: 'DEMOLISH'
        };
        
        if (bDef) {
            if (bDef.storageBonus) newResources.storageCapacity -= bDef.storageBonus;
            if (bDef.popCapBonus) newResources.maxPopulation -= bDef.popCapBonus;
        }
        
        return { success: true, newCell, newResources: deductStamina(newResources, staminaCost), actionLog: `开始拆除工程 (需 ${demolishTime} 周期)...` };
    }
    
    return { success: false, newCell, newResources: resources };
};
