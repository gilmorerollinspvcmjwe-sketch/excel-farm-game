
import { CellData, CellType, ResourceState, DisasterType, HazardType, SeasonalStats } from '../../types';
import { BUILDINGS } from '../../data/gameData';
import { ToolResult, deductStamina } from './utils';
import * as FishingSystem from '../fishingSystem';
import * as BuildingSystem from '../buildingSystem';

export const handleStartConstruction = (cell: CellData, targetType: CellType, resources: ResourceState, unlockedTechs: string[], hasBase?: boolean, playerId?: string): ToolResult => {
    const def = BUILDINGS[targetType];
    if (!def) return { success: false, newCell: cell, newResources: resources, actionLog: "无效的建筑类型。" };

    // ONE CAMP LIMIT
    if (targetType === CellType.CAMP && hasBase) {
        return { success: false, newCell: cell, newResources: resources, actionLog: "你只能拥有一个农场主小屋（基地）。" };
    }

    // 1. Check Affordability
    if (!BuildingSystem.canAffordBuilding(targetType, resources)) {
        return { success: false, newCell: cell, newResources: resources, actionLog: `资源不足！需要 $${def.cost.gold}, 🪵${def.cost.wood}` };
    }

    // 2. Check Placement
    const check = BuildingSystem.canBuildOnCell(targetType, cell, unlockedTechs);
    if (!check.allowed) {
        return { success: false, newCell: cell, newResources: resources, actionLog: check.reason };
    }

    // 3. Start Construction
    const newResources = BuildingSystem.deductResourcesForBuilding(targetType, resources);
    const newCell: CellData = {
        ...cell,
        type: CellType.CONSTRUCTION,
        constructionData: {
            targetBuildingType: targetType,
            currentProgress: 0,
            totalDuration: def.buildTime || 1
        }
    };

    const statsUpdate: Partial<SeasonalStats> = {};

    // Special Logic: If building CAMP (initial spawn), CLAIM the land if unowned
    if (targetType === CellType.CAMP && !cell.ownerId && playerId) {
        newCell.ownerId = playerId;
    }

    // Special: Instant build for buildTime 0
    if (newCell.constructionData!.totalDuration === 0) {
        newCell.type = targetType;
        newCell.constructionData = undefined;
        if (targetType === CellType.CAMP) {
            newResources.maxPopulation += 1;
            newResources.storageCapacity += 50;
        }
        statsUpdate.buildingsConstructed = 1;
        return { success: true, newCell, newResources, actionLog: `${def.name} 建造完成！`, statsUpdate };
    }

    return { success: true, newCell, newResources: deductStamina(newResources, 0), actionLog: `已下达建造指令: ${def.name}` };
};

export const handleBuildProgress = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    
    if (cell.type === CellType.CONSTRUCTION && cell.constructionData) {
        newCell.constructionData = { ...cell.constructionData, currentProgress: cell.constructionData.currentProgress + 1 };
        let newResources = deductStamina(resources, staminaCost);
        
        if (newCell.constructionData.currentProgress >= newCell.constructionData.totalDuration) {
            const targetType = newCell.constructionData.targetBuildingType;
            const targetDef = BUILDINGS[targetType];
            newCell.type = targetType;
            newCell.constructionData = undefined;
            newCell.workerId = null; 

            if (targetDef.storageBonus) newResources.storageCapacity += targetDef.storageBonus;
            if (targetDef.type === CellType.HOUSE) newResources.maxPopulation += 2;
            if (targetDef.type === CellType.CAMP) newResources.maxPopulation += 1;

            if (targetDef.type === CellType.FISHING_HUT) {
                newCell.fishingData = FishingSystem.initializeFishingHut();
            }

            return { success: true, newCell, newResources, actionLog: `${targetDef.name} 建造完成！(手动)`, statsUpdate: { buildingsConstructed: 1 } };
        }
        return { success: true, newCell, newResources, actionLog: "推进了施工进度。" };
    } else {
        return { success: false, newCell, newResources: resources, actionLog: "请点击[施工现场]进行建造。" };
    }
};

export const handleDestroy = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    let newCell = { ...cell };
    const extraCells: CellData[] = [];
    
    // PROTECT CAMP
    if (newCell.type === CellType.CAMP) {
        return { success: false, newCell, newResources: resources, actionLog: "无法拆除主基地！" };
    }

    // Handle Merge Destruction: If it's a master merged cell, we need to clear all members
    if (newCell.mergeData && newCell.mergeData.isMaster) {
        const width = newCell.mergeData.width;
        const height = newCell.mergeData.height;
        const startX = newCell.x;
        const startY = newCell.y;

        // Reset Master
        newCell = {
            ...newCell,
            type: CellType.EMPTY,
            mergeData: undefined,
            workerId: null,
            constructionData: undefined
        };

        // Generate updates for members (skipping 0,0 which is newCell)
        for (let dy = 0; dy < height; dy++) {
            for (let dx = 0; dx < width; dx++) {
                if (dx === 0 && dy === 0) continue;
                // We construct a "patch" cell. The hook logic will merge this into the grid.
                // We need to know the original cell to keep other props, but here we just return a skeleton 
                // with coordinates and the properties we want to force-change.
                // Wait, ToolResult needs full CellData usually. 
                // Since we don't have access to the full grid here to clone members, 
                // we will rely on the `useGridInteraction` logic to apply these changes intelligently 
                // or we pass a flag. 
                // BETTER APPROACH: We return partial updates and let the hook apply them to the actual grid cells.
                // However, TS expects CellData. We can reconstruct a minimal valid CellData with correct X,Y.
                extraCells.push({
                    ...newCell, // Inherit empty properties
                    id: `temp-${startX + dx}-${startY + dy}`, // Temporary ID, will be overwritten by grid index
                    x: startX + dx,
                    y: startY + dy,
                    type: CellType.EMPTY,
                    mergeData: undefined
                } as CellData);
            }
        }
        return { 
            success: true, 
            newCell, 
            extraCells,
            newResources: deductStamina(resources, staminaCost), 
            actionLog: `已拆除 ${width}x${height} 的联合建筑。`, 
            statsUpdate: { buildingsDemolished: 1 } 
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

    if (cell.item && !cell.readyToHarvest && !cell.productReady) {
        newCell.item = undefined;
        newCell.growth = 0;
        newCell.currentStage = 0;
        newCell.witheringCount = 0;
        newCell.readyToHarvest = false;
        newCell.productReady = false;
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "强制铲除了目标。" };
    }
    
    if (cell.type === CellType.FISHING_HUT && cell.fishingData && cell.fishingData.isFishing) {
        newCell.fishingData = FishingSystem.initializeFishingHut();
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "清除了诱饵。" };
    }

    if (cell.type !== CellType.EMPTY) {
        newCell.type = CellType.EMPTY;
        newCell.constructionData = undefined;
        newCell.workerId = null;
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "已拆除建筑。", statsUpdate: { buildingsDemolished: 1 } };
    }
    
    return { success: false, newCell, newResources: resources };
};
