
import { CellData, CellType, ResourceState, DisasterType, HazardType, SeasonalStats, ItemCategory } from '../../types';
import { BUILDINGS, ITEMS } from '../../data/gameData';
import { ANIMAL_TAGS } from '../../data/animalTags';
import { ToolResult, deductStamina, createEffect, addToInventory, getRandomInt } from './utils';
import * as FishingSystem from '../fishingSystem';
import * as BuildingSystem from '../buildingSystem';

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
            totalDuration: def.buildTime || 1
        }
    };

    const statsUpdate: Partial<SeasonalStats> = {};

    if (targetType === CellType.CAMP && !cell.ownerId && playerId) {
        newCell.ownerId = playerId;
    }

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
    
    if (newCell.type === CellType.CAMP) {
        return { success: false, newCell, newResources: resources, actionLog: "无法拆除主基地！" };
    }

    if (newCell.mergeData && newCell.mergeData.isMaster) {
        const width = newCell.mergeData.width;
        const height = newCell.mergeData.height;
        const startX = newCell.x;
        const startY = newCell.y;

        newCell = {
            ...newCell,
            type: CellType.EMPTY,
            mergeData: undefined,
            workerId: null,
            constructionData: undefined,
            item: undefined, 
            fishingData: undefined,
            processingData: undefined,
            animalState: undefined
        };

        for (let dy = 0; dy < height; dy++) {
            for (let dx = 0; dx < width; dx++) {
                if (dx === 0 && dy === 0) continue;
                extraCells.push({
                    ...newCell, 
                    id: `temp-${startX + dx}-${startY + dy}`, 
                    x: startX + dx,
                    y: startY + dy,
                    type: CellType.EMPTY,
                    mergeData: undefined,
                    item: undefined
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

    // --- SLAUGHTER / DESTROY ITEM ---
    if (cell.item && !cell.readyToHarvest && !cell.productReady) {
        const itemDef = ITEMS[cell.item];
        let slaughterLog = [];
        let effects = [];
        let newResources = { ...resources };
        let statsUpdate: Partial<SeasonalStats> = { husbandryYield: 0, itemProduction: {} };
        const tags = itemDef.animalTags || [];

        // SLAUGHTER LOGIC
        if (itemDef.isAnimal || itemDef.category === ItemCategory.ANIMAL) {
            let yieldMult = 1.0;
            let moodPenalty = 0;

            tags.forEach(t => {
                const def = ANIMAL_TAGS[t];
                if (def && def.effects) {
                    if (def.effects.slaughter_yield_mult) yieldMult *= def.effects.slaughter_yield_mult;
                    if (def.effects.slaughter_mood_penalty) moodPenalty += def.effects.slaughter_mood_penalty;
                }
            });

            if (moodPenalty < 0) {
                newResources.satisfaction = Math.max(0, newResources.satisfaction + moodPenalty); // penalty is negative
                slaughterLog.push(`(心理阴影: 满意度 ${moodPenalty})`);
            }

            const dropTable = itemDef.lootTable?.filter(r => r.mode === 'SLAUGHTER');
            if (dropTable) {
                dropTable.forEach(rule => {
                    if (Math.random() <= rule.chance) {
                        const count = Math.ceil(getRandomInt(rule.min, rule.max) * yieldMult);
                        const res = addToInventory(newResources, rule.itemId, count);
                        if (res.success) {
                            newResources = res.newResources;
                            slaughterLog.push(`${ITEMS[rule.itemId].name} x${count}`);
                            effects.push(createEffect(cell.id, `🔪 +${count} ${ITEMS[rule.itemId].name}`));
                            // Stats
                            if (statsUpdate.itemProduction) {
                                statsUpdate.itemProduction[rule.itemId] = (statsUpdate.itemProduction[rule.itemId] || 0) + count;
                            }
                            statsUpdate.husbandryYield = (statsUpdate.husbandryYield || 0) + count;
                        }
                    }
                });
            }
        }

        newCell.item = undefined;
        newCell.growth = 0;
        newCell.currentStage = 0;
        newCell.witheringCount = 0;
        newCell.readyToHarvest = false;
        newCell.productReady = false;
        newCell.animalState = undefined; 

        const actionLog = slaughterLog.length > 0 
            ? `宰杀处理: ${slaughterLog.join(', ')}` 
            : "强制铲除了目标。";

        return { 
            success: true, 
            newCell, 
            newResources: deductStamina(newResources, staminaCost), 
            actionLog,
            effects,
            statsUpdate
        };
    }
    
    if (cell.type === CellType.FISHING_HUT && cell.fishingData && cell.fishingData.isFishing) {
        newCell.fishingData = FishingSystem.initializeFishingHut();
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "清除了诱饵。" };
    }

    if (cell.type !== CellType.EMPTY) {
        newCell.type = CellType.EMPTY;
        newCell.constructionData = undefined;
        newCell.workerId = null;
        newCell.item = undefined;
        newCell.fishingData = undefined;
        newCell.processingData = undefined;
        newCell.animalState = undefined;
        
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "已拆除建筑。", statsUpdate: { buildingsDemolished: 1 } };
    }
    
    return { success: false, newCell, newResources: resources };
};
