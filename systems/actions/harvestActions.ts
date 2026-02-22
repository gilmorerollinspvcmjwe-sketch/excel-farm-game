
import { CellData, CellType, ItemType, ResourceState, TerrainType, BiomeType, SeasonalStats, WeatherType } from '../../types';
import { ITEMS } from '../../data/items';
import { RECIPES } from '../../data/recipes';
import { EQUIPMENT_DEFS } from '../../data/equipment';
import { TRAITS } from '../../data/traits';
import { createEquipmentInstance } from '../rpg/equipmentSystem';
import { ANIMAL_TAGS } from '../../data/animalTags'; 
import { ToolResult, addToInventory, deductStamina, createEffect, getRandomInt, consumeFromInventory } from './utils';
import * as FishingSystem from '../fishingSystem';
import * as AquacultureSystem from '../aquacultureSystem';

export const getPotentialDrops = (cell: CellData): { item: ItemType; chance: string }[] => {
    return [];
};

export const handleGather = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const effects = [];
    const statsUpdate: Partial<SeasonalStats> = { itemProduction: {} };
    
    // SPECIAL: Gather Manure from Barn
    if (cell.type === CellType.BARN) {
        const manureCount = Math.max(0, cell.manureCount || 0);
        
        if (manureCount > 0) {
            const addRes = addToInventory(resources, ItemType.MANURE, manureCount);
            if (!addRes.success) return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };
            
            const newResources = deductStamina(addRes.newResources, staminaCost);
            newCell.manureCount = 0; 
            
            effects.push(createEffect(cell.id, `+${manureCount} 粪便`));
            statsUpdate.husbandryYield = manureCount;
            if(statsUpdate.itemProduction) statsUpdate.itemProduction[ItemType.MANURE] = manureCount;

            const currentManure = newResources.inventory[ItemType.MANURE] || 0;
            const questEvents = [{ type: 'HAVE', targetId: ItemType.MANURE, amount: currentManure }] as any;

            return { success: true, newCell, newResources: newResources, actionLog: `清理了 ${manureCount} 堆粪便。`, effects, statsUpdate, questEvents };
        } else {
            return { success: false, newCell, newResources: resources, actionLog: "这里很干净，没有粪便。" };
        }
    }

    // SPECIAL: Gather Water from Well
    if (cell.type === CellType.WELL) {
        const localTemp = cell.temperature || 20;
        if (localTemp < 0) return { success: false, newCell, newResources: resources, actionLog: "井水已冻结，无法打水。" };
        if (localTemp > 40) return { success: false, newCell, newResources: resources, actionLog: "井水已干涸。" };

        const amount = 2; 
        const addRes = addToInventory(resources, ItemType.WATER, amount);
        if (!addRes.success) return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };

        const newResources = deductStamina(addRes.newResources, staminaCost);
        effects.push(createEffect(cell.id, `+${amount} 淡水`));
        
        const currentWater = newResources.inventory[ItemType.WATER] || 0;
        const questEvents = [{ type: 'HAVE', targetId: ItemType.WATER, amount: currentWater }] as any;

        return { success: true, newCell, newResources, actionLog: "从水井中打水。", effects, questEvents };
    }

    if (cell.type !== CellType.EMPTY && cell.type !== CellType.CAMP) {
            return { success: false, newCell, newResources: resources, actionLog: "无法在已有建筑上采集资源。" };
    }
    
    // --- GATHER LOGIC (Wild) ---
    let droppedItem: ItemType | null = null;
    let amount = 1; 
    let chance = Math.random();
    let actionDesc = "采集获得";

    if (cell.terrain === TerrainType.WATER) {
        const localTemp = cell.temperature || 20;
        if (localTemp < 0) return { success: false, newCell, newResources: resources, actionLog: "冰层太厚，无法取水。" };
        if (localTemp > 35) return { success: false, newCell, newResources: resources, actionLog: "河床已干涸。" };

        droppedItem = ItemType.WATER;
        amount = 3; 
        actionDesc = "取水获得";
    }
    else if (cell.resourceAmount <= 0) {
        return { success: false, newCell, newResources: resources, actionLog: "该地块资源已枯竭。" };
    }
    else if (cell.terrain === TerrainType.MOUNTAIN) {
        if (chance < 0.7) droppedItem = ItemType.STONE;
        else if (chance < 0.9) droppedItem = ItemType.COAL;
        else droppedItem = ItemType.IRON_ORE;
    } else if (cell.biome === BiomeType.FOREST) {
        if (chance < 0.8) droppedItem = ItemType.WOOD;
        else if (chance < 0.9) droppedItem = ItemType.BERRY;
        else droppedItem = ItemType.HERB;
    } else if (cell.terrain === TerrainType.PLAINS) {
            if (chance < 0.6) droppedItem = ItemType.FIBER;
            else droppedItem = ItemType.BERRY;
    }

    if (droppedItem) {
        if (droppedItem === ItemType.BERRY) {
            const premId = `${ItemType.BERRY}_PREM`;
            if (ITEMS[premId] && Math.random() < 0.1) droppedItem = premId;
        }

        const addRes = addToInventory(resources, droppedItem, amount);
        if (!addRes.success) return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };
        
        const newResources = deductStamina(addRes.newResources, staminaCost);
        if (cell.terrain !== TerrainType.WATER) newCell.resourceAmount -= 1;
        
        effects.push(createEffect(cell.id, `+${amount} ${ITEMS[droppedItem].name}`));
        
        if(statsUpdate.itemProduction) statsUpdate.itemProduction[droppedItem] = amount;
        statsUpdate.miningYield = amount; 

        const currentTotal = newResources.inventory[droppedItem] || 0;
        const questEvents = [{ type: 'HAVE', targetId: droppedItem, amount: currentTotal }] as any;

        return { 
            success: true, 
            newCell, 
            newResources, 
            actionLog: `${actionDesc}: ${ITEMS[droppedItem].name} x${amount} ${cell.terrain !== TerrainType.WATER ? `(剩余: ${newCell.resourceAmount})` : ''}`,
            effects,
            statsUpdate,
            questEvents
        };
    }
    
    return { success: false, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "什么也没找到。" };
};

export const handleHarvest = (cell: CellData, resources: ResourceState, staminaCost: number, workerTraits?: string[]): ToolResult => {
    const newCell = { ...cell };
    const effects = [];
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);
    const statsUpdate: Partial<SeasonalStats> = { itemProduction: {} };
    const questEvents: any[] = [];

    // Worker Bonus Logic
    let doubleDropChance = 0;
    let failChance = 0;
    let isBotanist = false;

    if (workerTraits) {
        workerTraits.forEach(tid => {
            const t = TRAITS[tid];
            if (t && t.effects) {
                if (t.effects.doubleDropChance) doubleDropChance += t.effects.doubleDropChance;
                if (t.effects.failureChance) failChance += t.effects.failureChance;
            }
            if (tid === 'BOTANIST') isBotanist = true;
        });
    }

    // --- 1. SLAUGHTER SPECIAL CASE ---
    // (Handled first because it transforms the cell completely and logic differs from standard pickup)
    if (cell.item && ITEMS[cell.item]?.isAnimal && cell.processingData?.recipeId === 'SLAUGHTER' && cell.productReady) {
        const itemDef = ITEMS[cell.item];
        let slaughterLog: string[] = [];
        let newResources = { ...resources };
        const tags = itemDef.animalTags || [];
        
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
            newResources.satisfaction = Math.max(0, newResources.satisfaction + moodPenalty);
            slaughterLog.push(`(心理阴影: 满意度 ${moodPenalty})`);
        }

        const dropTable = itemDef.lootTable?.filter(r => r.mode === 'SLAUGHTER');
        if (dropTable) {
            dropTable.forEach(rule => {
                if (Math.random() < rule.chance) {
                    const count = Math.ceil(getRandomInt(rule.min, rule.max) * yieldMult * mergeSize);
                    const res = addToInventory(newResources, rule.itemId, count);
                    if (res.success) {
                        newResources = res.newResources;
                        slaughterLog.push(`${ITEMS[rule.itemId].name} x${count}`);
                        effects.push(createEffect(cell.id, `+${count} ${ITEMS[rule.itemId].name}`));
                        
                        if(statsUpdate.itemProduction) {
                            statsUpdate.itemProduction[rule.itemId] = (statsUpdate.itemProduction[rule.itemId] || 0) + count;
                        }
                        statsUpdate.husbandryYield = (statsUpdate.husbandryYield || 0) + count;
                    }
                }
            });
        }
        
        // Clear everything (Animal is dead)
        newCell.item = undefined;
        newCell.growth = 0;
        newCell.currentStage = 0;
        newCell.readyToHarvest = false;
        newCell.productReady = false;
        newCell.animalState = undefined;
        newCell.processingData = undefined;
        newCell.manureCount = 0; 
        newCell.outputSlots = undefined; // Clear any slots just in case

        const actionLog = slaughterLog.length > 0 ? `宰杀处理: ${slaughterLog.join(', ')}` : "宰杀完成。";
        return { success: true, newCell, newResources: deductStamina(newResources, staminaCost), actionLog, effects, statsUpdate };
    }

    // --- 2. GENERIC OUTPUT SLOTS HARVEST (Animals, Machines, Fishing) ---
    if (cell.outputSlots && cell.outputSlots.length > 0) {
        let collectedLog: string[] = [];
        let newResources = { ...resources };
        let hasSpace = true;
        let collectedAll = true;
        const remainingSlots = [];

        for (const slot of cell.outputSlots) {
            if (!hasSpace) {
                remainingSlots.push(slot);
                collectedAll = false;
                continue;
            }
            
            const addRes = addToInventory(newResources, slot.item, slot.count);
            if (addRes.success) {
                newResources = addRes.newResources;
                collectedLog.push(`${ITEMS[slot.item].name} x${slot.count}`);
                effects.push(createEffect(cell.id, `+${slot.count} ${ITEMS[slot.item].name}`));
                
                // Update stats based on category
                const itemDef = ITEMS[slot.item];
                const cat = itemDef.category;
                
                if (statsUpdate.itemProduction) {
                    statsUpdate.itemProduction[slot.item] = (statsUpdate.itemProduction[slot.item] || 0) + slot.count;
                }
                
                if (cat === 'PRODUCT' || cat === 'ANIMAL') statsUpdate.husbandryYield = (statsUpdate.husbandryYield || 0) + slot.count;
                // Fishing yield includes fishing buildings and aquaculture
                const isFishingRelated = cat === 'FOOD' && (cell.type === CellType.FISHING_HUT || 
                    [CellType.CRAB_TRAP, CellType.FISHING_NET, CellType.LONGLINE].includes(cell.type as any));
                const isAquaculture = cell.aquacultureData?.readyToHarvest;
                if (isFishingRelated || isAquaculture) statsUpdate.fishingYield = (statsUpdate.fishingYield || 0) + slot.count;
                
                questEvents.push({ type: 'HARVEST', targetId: slot.item, amount: slot.count });
            } else {
                hasSpace = false;
                remainingSlots.push(slot); // Failed to add, keep in slot
                collectedAll = false;
            }
        }

        // Update cell state
        newCell.outputSlots = remainingSlots;
        
        // ONLY RESET IF FULLY CLEARED
        if (remainingSlots.length === 0) {
            newCell.productReady = false;
            newCell.productCount = 0; // Legacy

            // Type-Specific Resets
            if (cell.type === CellType.FISHING_HUT || [CellType.CRAB_TRAP, CellType.FISHING_NET, CellType.LONGLINE].includes(cell.type as any)) {
                // Clear fishing result state
                if (newCell.fishingData) {
                    newCell.fishingData = {
                        ...newCell.fishingData,
                        caughtItem: null,
                        catchTimer: 0,
                        isFishing: false,
                        activeBait: null
                    };
                }
            } else if (AquacultureSystem.isAquacultureBuilding(cell.type)) {
                // Reset aquaculture data after harvest
                newCell.aquacultureData = AquacultureSystem.initializeAquaculture();
                newCell.productReady = false;
                newCell.productCount = 0;
                newCell.outputSlots = [];
            } else if (cell.type === CellType.BARN && cell.item) {
                 // For animals, cycle resets upon full harvest
                 newCell.growth = 0; 
            }
        }
        
        if (collectedLog.length > 0) {
            // Use different message for fishing buildings vs others
            const isFishingBuilding = FishingSystem.isFishingBuilding(cell.type);
            const actionLog = isFishingBuilding 
                ? `捕获了 ${collectedLog.join(', ')}` + (!collectedAll ? " (背包已满)" : "")
                : `收集: ${collectedLog.join(', ')}` + (!collectedAll ? " (背包已满)" : "");
            return {
                success: true,
                newCell,
                newResources: deductStamina(newResources, staminaCost),
                actionLog,
                effects,
                statsUpdate,
                questEvents
            };
        } else {
            return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };
        }
    }

    // --- 3. CROP HARVEST (Standard Farm) ---
    // Crops do not use outputSlots yet, they use readyToHarvest state on the cell itself
    if (cell.type === CellType.FARM && cell.item && !ITEMS[cell.item].isAnimal && cell.readyToHarvest) {
        
        if (Math.random() < failChance) {
            newCell.item = undefined;
            newCell.growth = 0;
            newCell.readyToHarvest = false;
            return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "收割失败：作物意外损毁。" };
        }

        const itemDef = ITEMS[cell.item];
        const harvestItem = itemDef.harvestItem || cell.item;
        const baseCount = getRandomInt(itemDef.harvestMin || 1, itemDef.harvestMax || 1);
        
        const fertilityScore = (newCell.fertility || 1.0) * 100;
        const fertilizerBonus = (newCell.fertilizerTurns || 0) > 0 ? 80 : 0;
        const luckScore = Math.random() * 100;
        const totalScore = fertilityScore + fertilizerBonus + luckScore;
        
        // Quality Upgrade Logic (Common -> Premium -> Elite)
        // ... (Keep existing logic)
        const allItems = Object.values(ITEMS);
        const potentialUpgrades = allItems.filter(i => i.baseItem === harvestItem);
        const t3Item = potentialUpgrades.find(i => i.tier === 3 || i.rarity === 'LEGENDARY');
        const t2Item = potentialUpgrades.find(i => (i.tier === 2 || i.rarity === 'UNCOMMON' || i.rarity === 'RARE') && i !== t3Item);

        let finalItemId = harvestItem;
        let totalCount = baseCount * mergeSize;
        let isPremium = false;
        let isElite = false;

        if (t3Item && totalScore > 240) {
            const chance = 0.05 + (mergeSize - 1) * 0.005;
            if (Math.random() < chance) {
                finalItemId = t3Item.type;
                isElite = true;
                totalCount = 1 + Math.floor(mergeSize / 4);
            } else if (t2Item) {
                finalItemId = t2Item.type;
                isPremium = true;
                totalCount = Math.max(1, Math.floor((baseCount * mergeSize) * 0.5));
            }
        } else if (t2Item && totalScore > 160) {
            finalItemId = t2Item.type;
            isPremium = true;
            totalCount = Math.max(1, Math.floor((baseCount * mergeSize) * 0.5));
        }

        if (Math.random() < doubleDropChance) {
            totalCount *= 2;
            effects.push(createEffect(cell.id, `🍀 双倍!`, 'RESOURCE'));
        }

        if (isBotanist && Math.random() < 0.2) {
            totalCount += 1;
            effects.push(createEffect(cell.id, `🌿 植物学`, 'RESOURCE'));
        }

        const addRes = addToInventory(resources, finalItemId, totalCount);
        if (!addRes.success) return { success: false, newCell, newResources: resources, actionLog: "仓库已满！无法收获。" };
        
        const newResources = deductStamina(addRes.newResources, staminaCost);
        
        let itemName = ITEMS[finalItemId].name;
        let msg = `收获: ${itemName} x${totalCount}`;
        
        if (isElite) {
            msg = `👑 获得传说级作物: ${itemName} x${totalCount}!`;
            effects.push(createEffect(cell.id, `👑 传说!`, 'RESOURCE'));
            statsUpdate.tier3Crops = totalCount;
        } else if (isPremium) {
            msg = `✨ 获得优选作物: ${itemName} x${totalCount}!`;
            effects.push(createEffect(cell.id, `🌟 优选!`, 'RESOURCE'));
            statsUpdate.tier2Crops = totalCount;
        } else {
            statsUpdate.tier1Crops = totalCount;
        }

        statsUpdate.agricultureYield = totalCount;
        if (statsUpdate.itemProduction) statsUpdate.itemProduction[finalItemId] = totalCount;

        effects.push(createEffect(cell.id, `+${totalCount} ${itemName}`));
        questEvents.push({ type: 'HARVEST', targetId: finalItemId, amount: totalCount });

        if (itemDef.regrows) {
            newCell.readyToHarvest = false;
            newCell.currentStage = (itemDef.maxStages || 2) - 1; 
            const stagePercent = 100 / (itemDef.maxStages || 1);
            newCell.growth = newCell.currentStage * stagePercent;
            msg += " (再生长)";
        } else {
            newCell.item = undefined;
            newCell.growth = 0;
            newCell.currentStage = 0;
            newCell.readyToHarvest = false;
        }
        return { success: true, newCell, newResources, actionLog: msg, effects, statsUpdate, questEvents };
    }

    if (cell.witheringCount >= 3) {
        newCell.item = undefined;
        newCell.growth = 0;
        newCell.witheringCount = 0;
        newCell.readyToHarvest = false;
        newCell.productReady = false;
        return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "清理了枯萎的残骸。" };
    }

    return { success: false, newCell, newResources: resources };
};
