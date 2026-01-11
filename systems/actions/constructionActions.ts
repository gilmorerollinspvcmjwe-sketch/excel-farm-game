
import { CellData, CellType, ResourceState, DisasterType } from '../../types';
import { BUILDINGS } from '../../data/gameData';
import { ToolResult, deductStamina } from './utils';
import * as FishingSystem from '../fishingSystem';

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

            // INIT FISHING DATA if needed
            if (targetDef.type === CellType.FISHING_HUT) {
                newCell.fishingData = FishingSystem.initializeFishingHut();
            }

            return { success: true, newCell, newResources, actionLog: `${targetDef.name} 建造完成！(手动)` };
        }
        return { success: true, newCell, newResources, actionLog: "推进了施工进度。" };
    } else {
        return { success: false, newCell, newResources: resources, actionLog: "请点击[施工现场]进行建造。" };
    }
};

export const handleDestroy = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    
    // Disaster Handling (Pest/Fire logic might be here or in handleToolAction, but DESTROY on Pest works)
    if (newCell.disasterType && newCell.disasterType !== DisasterType.NONE) {
         if (newCell.disasterType === DisasterType.PEST) {
             newCell.disasterType = DisasterType.NONE;
             return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "害虫已清除。" };
         }
         // Fire usually requires water, but destroy might work to remove the object entirely?
         // Sticking to existing logic: Destroy can clear burnt debris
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
    // Destroy fishing bait
    if (cell.type === CellType.FISHING_HUT && cell.fishingData && cell.fishingData.isFishing) {
        newCell.fishingData = FishingSystem.initializeFishingHut();
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "清除了诱饵。" };
    }
    
    return { success: false, newCell, newResources: resources };
};
