
import { CellData, CellType, ItemType, ResourceState, SoilState, ToolType, TerrainType } from '../../types';
import { ITEMS } from '../../data/items';
import { ToolResult, consumeFromInventory, deductStamina, createEffect, getRandomInt, generateAnimalName } from './utils';
import * as FishingSystem from '../fishingSystem';

export const handleHoe = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    if (cell.type === CellType.FARM) {
        if (cell.soilState === SoilState.UNTILLED) {
            newCell.soilState = SoilState.TILLED;
            return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "土地已耕作。" };
        } else {
            return { success: false, newCell, newResources: resources, actionLog: "这块地已经耕过了。" };
        }
    }
    return { success: false, newCell, newResources: resources, actionLog: "只能在[农田]上耕作。" };
};

export const handleWater = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);

    if (cell.type === CellType.FARM) {
        if (cell.soilState === SoilState.TILLED) {
            if (!cell.isWatered) {
                // CONSUME WATER RESOURCE
                const waterCost = 1 * mergeSize;
                const consumeRes = consumeFromInventory(resources, ItemType.WATER, waterCost);
                
                if (!consumeRes.success) {
                    return { success: false, newCell, newResources: resources, actionLog: "没有淡水了！请去河边采集或建造水井。" };
                }

                newCell.isWatered = true;
                const newResources = deductStamina(consumeRes.newResources, staminaCost);
                
                // QUEST TRIGGER
                const questEvents = [{ type: 'WATER_FARM', targetId: 'FARM', amount: 1 }] as any;

                return { 
                    success: true, 
                    newCell, 
                    newResources, 
                    actionLog: "浇水成功。",
                    questEvents
                };
            }
            return { success: false, newCell, newResources: resources, actionLog: "土地已经湿润了。" };
        }
        return { success: false, newCell, newResources: resources, actionLog: "请先耕地再浇水。" };
    }
    return { success: false, newCell, newResources: resources };
};

export const handleFertilize = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);

    if (cell.type === CellType.FARM) {
        const cost = 1 * mergeSize;
        const consumeRes = consumeFromInventory(resources, ItemType.FERTILIZER, cost);
        if (!consumeRes.success) {
            return { success: false, newCell, newResources: resources, actionLog: `化肥不足 (需要 ${cost})，请去集市购买。` };
        }
        
        const newResources = deductStamina(consumeRes.newResources, staminaCost);
        newCell.fertilizerTurns = (newCell.fertilizerTurns || 0) + 3;
        const effects = [createEffect(cell.id, `⚡ 施肥`, 'RESOURCE')];
        return { success: true, newCell, newResources, actionLog: "施肥成功！土地肥力在3天内提升。", effects };
    }
    return { success: false, newCell, newResources: resources, actionLog: "只能给[农田]施肥。" };
};

export const handleSeed = (cell: CellData, resources: ResourceState, staminaCost: number, selectedSeed: ItemType | null): ToolResult => {
    if (!selectedSeed) return { success: false, newCell: cell, newResources: resources };
    
    const newCell = { ...cell };
    const itemDef = ITEMS[selectedSeed];
    if (!itemDef) return { success: false, newCell: cell, newResources: resources, actionLog: "无效的种子。" };

    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);

    // 1. FISHING BUILDING BAIT (Use baitConfig if available or check category)
    if (FishingSystem.isFishingBuilding(cell.type) && (itemDef.category === 'BAIT' || itemDef.baitConfig)) {
            const cost = 1 * mergeSize; // Scale bait cost
            const consumeRes = consumeFromInventory(resources, selectedSeed, cost);
            if (!consumeRes.success) {
                return { success: false, newCell, newResources: resources, actionLog: `诱饵不足: ${itemDef.name} (需要 ${cost})` };
            }

            const fishRes = FishingSystem.applyBait(newCell, selectedSeed);
            if (fishRes.success) {
                const newResources = deductStamina(consumeRes.newResources, staminaCost);
                const effects = [createEffect(cell.id, `🪱 下饵`, 'EMOJI')];
                
                // QUEST TRIGGER
                const questEvents = [{ type: 'ACTION', targetId: 'BAIT', amount: 1 }] as any;

                return { success: true, newCell: fishRes.newCell, newResources, actionLog: fishRes.message, effects, questEvents };
            } else {
                return { success: false, newCell, newResources: resources, actionLog: fishRes.message };
            }
    }

    // 2. CROPS (Use plantConfig)
    if (itemDef.plantConfig) {
        if (cell.type === CellType.FARM && cell.soilState === SoilState.TILLED && !cell.item) {
            
            // --- BIOME CHECK ---
            const terrain = cell.terrain;
            const allowed = itemDef.plantConfig.allowedTerrains || [];
            
            // If allowedTerrains is defined and not empty, check it
            if (allowed.length > 0 && !allowed.includes(terrain)) {
                return { success: false, newCell, newResources: resources, actionLog: `${itemDef.name} 只能种植在 ${allowed.join(', ')} 地形。` };
            }

            const cost = 1 * mergeSize;
            const consumeRes = consumeFromInventory(resources, selectedSeed, cost);
            if (!consumeRes.success) {
                return { success: false, newCell, newResources: resources, actionLog: `库存不足: ${itemDef.name} (需要 ${cost})。` };
            }
            
            const newResources = deductStamina(consumeRes.newResources, staminaCost);
            newCell.item = itemDef.plantConfig.resultItemId; // Use result from config
            newCell.growth = 0;
            newCell.currentStage = 0;
            newCell.witheringCount = 0;
            
            // QUEST TRIGGER
            const questEvents = [{ type: 'PLANT', targetId: newCell.item, amount: 1 }] as any;

            const plantedName = ITEMS[newCell.item]?.name || newCell.item;
            return { success: true, newCell, newResources, actionLog: `种植了: ${plantedName}`, questEvents };
        }
        return { success: false, newCell, newResources: resources, actionLog: "作物需要种在耕过的空地上。" };
    } 
    // 3. ANIMALS (Legacy isAnimal check)
    else if (itemDef.isAnimal) {
            if (cell.type === CellType.BARN && !cell.item) {
                const cost = 1 * mergeSize;
                const consumeRes = consumeFromInventory(resources, selectedSeed, cost);
                if (!consumeRes.success) {
                    return { success: false, newCell, newResources: resources, actionLog: `库存不足: ${itemDef.name} (需要 ${cost})。` };
                }

                const newResources = deductStamina(consumeRes.newResources, staminaCost);
                newCell.item = selectedSeed;
                newCell.growth = 0; 
                newCell.currentStage = 0;
                newCell.happiness = 100;
                newCell.fedToday = false;
                newCell.interactedToday = false;
                newCell.manureCount = 0;
                
                // NEW: Initialize Animal State
                const maxAge = itemDef.lifespan 
                    ? getRandomInt(itemDef.lifespan.min, itemDef.lifespan.max) 
                    : 100;
                
                // 生成可爱的动物名字
                const animalName = generateAnimalName(itemDef.name);
                
                newCell.animalState = {
                    age: 0,
                    maxAge: maxAge,
                    health: 100,
                    sickness: null,
                    name: animalName
                };

                // QUEST TRIGGER
                const questEvents = [{ type: 'PLANT', targetId: selectedSeed, amount: 1 }] as any;

                return { success: true, newCell, newResources, actionLog: `放置了: ${itemDef.name}`, questEvents };
            }
            return { success: false, newCell, newResources: resources, actionLog: "动物需要养在空闲的[畜棚]里。" };
    }

    return { success: false, newCell, newResources: resources };
};
