
import { CellData, CellType, ItemType, ResourceState, SoilState, ToolType, TerrainType } from '../../types';
import { ITEMS } from '../../data/items';
import { ToolResult, consumeFromInventory, deductStamina, createEffect, getRandomInt } from './utils';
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
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);

    // 1. FISHING HUT BAIT
    if (cell.type === CellType.FISHING_HUT && itemDef.category === 'BAIT') {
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

    // 2. CROPS WITH BIOME RESTRICTIONS
    let plantedCrop: ItemType | null = null;
    
    // Mapping Seeds to Crops
    const seedToCrop: Record<string, ItemType> = {
        [ItemType.WHEAT_SEED]: ItemType.WHEAT,
        [ItemType.CORN_SEED]: ItemType.CORN,
        [ItemType.CARROT_SEED]: ItemType.CARROT,
        [ItemType.YUCCA_SEED]: ItemType.YUCCA,
        [ItemType.PEPPER_SEED]: ItemType.FIRE_PEPPER,
        [ItemType.LOTUS_SEED]: ItemType.SNOW_LOTUS,
        [ItemType.FROZEN_SEED]: ItemType.FROZEN_FRUIT,
    };

    plantedCrop = seedToCrop[selectedSeed] || null;

    if (plantedCrop) {
        if (cell.type === CellType.FARM && cell.soilState === SoilState.TILLED && !cell.item) {
            
            // --- BIOME CHECK ---
            const terrain = cell.terrain;
            const cropName = ITEMS[plantedCrop].name;

            // Plains Only
            if ((plantedCrop === ItemType.WHEAT || plantedCrop === ItemType.CORN || plantedCrop === ItemType.CARROT) && terrain !== TerrainType.PLAINS) {
                return { success: false, newCell, newResources: resources, actionLog: `${cropName} 只能种植在平原(Plains)地形。` };
            }
            // Desert Only
            if ((plantedCrop === ItemType.YUCCA || plantedCrop === ItemType.FIRE_PEPPER) && terrain !== TerrainType.DESERT) {
                return { success: false, newCell, newResources: resources, actionLog: `${cropName} 只能在荒漠(Desert)生长。` };
            }
            // Snow Only
            if ((plantedCrop === ItemType.SNOW_LOTUS || plantedCrop === ItemType.FROZEN_FRUIT) && terrain !== TerrainType.SNOW) {
                return { success: false, newCell, newResources: resources, actionLog: `${cropName} 只能在雪地(Snow)生长。` };
            }

            const cost = 1 * mergeSize;
            const consumeRes = consumeFromInventory(resources, selectedSeed, cost);
            if (!consumeRes.success) {
                return { success: false, newCell, newResources: resources, actionLog: `库存不足: ${itemDef.name} (需要 ${cost})。` };
            }
            
            const newResources = deductStamina(consumeRes.newResources, staminaCost);
            newCell.item = plantedCrop;
            newCell.growth = 0;
            newCell.currentStage = 0;
            newCell.witheringCount = 0;
            
            // QUEST TRIGGER
            const questEvents = [{ type: 'PLANT', targetId: plantedCrop, amount: 1 }] as any;

            return { success: true, newCell, newResources, actionLog: `种植了: ${ITEMS[plantedCrop].name}`, questEvents };
        }
        return { success: false, newCell, newResources: resources, actionLog: "作物需要种在耕过的空地上。" };
    } 
    // 3. ANIMALS (Initialize State)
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
                
                newCell.animalState = {
                    age: 0,
                    maxAge: maxAge,
                    health: 100,
                    sickness: null,
                    name: itemDef.name
                };

                // QUEST TRIGGER
                const questEvents = [{ type: 'PLANT', targetId: selectedSeed, amount: 1 }] as any;

                return { success: true, newCell, newResources, actionLog: `放置了: ${itemDef.name}`, questEvents };
            }
            return { success: false, newCell, newResources: resources, actionLog: "动物需要养在空闲的[畜棚]里。" };
    }

    return { success: false, newCell, newResources: resources };
};
