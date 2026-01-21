
import { CellData, CellType, ItemType, ResourceState, TerrainType, BiomeType, SeasonalStats } from '../../types';
import { ITEMS } from '../../data/items';
import { ToolResult, addToInventory, deductStamina, createEffect, getRandomInt } from './utils';
import * as FishingSystem from '../fishingSystem';

export const getPotentialDrops = (cell: CellData): { item: ItemType; chance: string }[] => {
    // This function can be expanded for UI tooltips
    return [];
};

export const handleGather = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const effects = [];
    const statsUpdate: Partial<SeasonalStats> = { itemProduction: {} };
    
    // SPECIAL: Gather Manure from Barn
    if (cell.type === CellType.BARN) {
        // FIX: Strict check for manure count to prevent double dipping
        const manureCount = Math.max(0, cell.manureCount || 0);
        
        if (manureCount > 0) {
            const addRes = addToInventory(resources, ItemType.MANURE, manureCount);
            if (!addRes.success) return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };
            
            const newResources = deductStamina(addRes.newResources, staminaCost);
            newCell.manureCount = 0; // Clear immediately
            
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
    
    // --- GATHER LOGIC ---
    let droppedItem: ItemType | null = null;
    let amount = 1; 
    let chance = Math.random();
    let actionDesc = "采集获得";

    if (cell.terrain === TerrainType.WATER) {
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
            if (ITEMS[premId] && Math.random() < 0.1) {
                droppedItem = premId;
            }
        }

        const addRes = addToInventory(resources, droppedItem, amount);
        if (!addRes.success) {
            return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };
        }
        const newResources = deductStamina(addRes.newResources, staminaCost);
        
        if (cell.terrain !== TerrainType.WATER) {
            newCell.resourceAmount -= 1;
        }
        
        effects.push(createEffect(cell.id, `+${amount} ${ITEMS[droppedItem].name}`));
        
        if(statsUpdate.itemProduction) {
            statsUpdate.itemProduction[droppedItem] = amount;
        }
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

export const handleHarvest = (cell: CellData, resources: ResourceState, staminaCost: number): ToolResult => {
    const newCell = { ...cell };
    const effects = [];
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);
    const statsUpdate: Partial<SeasonalStats> = { itemProduction: {} };
    const questEvents: any[] = [];

    // 1. FISHING HUT HARVEST
    if (cell.type === CellType.FISHING_HUT) {
        const fishRes = FishingSystem.harvestFish(newCell);
        if (fishRes.success) {
            const fishItem = fishRes.items[0];
            const addRes = addToInventory(resources, fishItem.item, fishItem.count);
            if (addRes.success) {
                const newResources = deductStamina(addRes.newResources, staminaCost);
                effects.push(createEffect(cell.id, `+${fishItem.count} ${ITEMS[fishItem.item].name}`));
                statsUpdate.fishingYield = fishItem.count;
                if (statsUpdate.itemProduction) {
                    statsUpdate.itemProduction[fishItem.item] = fishItem.count;
                }
                questEvents.push({ type: 'HARVEST', targetId: fishItem.item, amount: fishItem.count });
                questEvents.push({ type: 'HAVE', targetId: fishItem.item, amount: newResources.inventory[fishItem.item] || 0 });

                return { success: true, newCell: fishRes.newCell, newResources, actionLog: fishRes.message, effects, statsUpdate, questEvents };
            } else {
                return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };
            }
        } else {
                return { success: false, newCell, newResources: resources, actionLog: fishRes.message };
        }
    }

    // 2. CROPS & ANIMALS
    if (cell.item) {
        const itemDef = ITEMS[cell.item];
        if (!itemDef.isAnimal && cell.readyToHarvest) {
            const harvestItem = itemDef.harvestItem || cell.item;
            const baseCount = getRandomInt(itemDef.harvestMin || 1, itemDef.harvestMax || 1);
            
            const fertilityScore = (newCell.fertility || 1.0) * 100;
            const fertilizerBonus = (newCell.fertilizerTurns || 0) > 0 ? 80 : 0;
            const luckScore = Math.random() * 100;
            const totalScore = fertilityScore + fertilizerBonus + luckScore;
            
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
            if (statsUpdate.itemProduction) {
                statsUpdate.itemProduction[finalItemId] = totalCount;
            }

            effects.push(createEffect(cell.id, `+${totalCount} ${itemName}`));
            
            questEvents.push({ type: 'HARVEST', targetId: finalItemId, amount: totalCount });
            questEvents.push({ type: 'HAVE', targetId: finalItemId, amount: newResources.inventory[finalItemId] || 0 });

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

        if (itemDef.isAnimal) {
            if (cell.productReady) {
                let dropLog = [];
                let newResources = { ...resources };
                const countMult = mergeSize; 

                if (itemDef.lootTable) {
                    const dailyDrops = itemDef.lootTable.filter(l => l.mode === 'DAILY');
                    for (const rule of dailyDrops) {
                        if (Math.random() <= rule.chance) {
                            const count = getRandomInt(rule.min, rule.max) * countMult;
                            const res = addToInventory(newResources, rule.itemId, count);
                            if (res.success) {
                                newResources = res.newResources;
                                dropLog.push(`${ITEMS[rule.itemId].name} x${count}`);
                                effects.push(createEffect(cell.id, `+${count} ${ITEMS[rule.itemId].name}`));
                                statsUpdate.husbandryYield = (statsUpdate.husbandryYield || 0) + count;
                                if(statsUpdate.itemProduction) {
                                    statsUpdate.itemProduction[rule.itemId] = (statsUpdate.itemProduction[rule.itemId] || 0) + count;
                                }
                                questEvents.push({ type: 'HARVEST', targetId: rule.itemId, amount: count });
                            }
                        }
                    }
                } else if (itemDef.productItem) {
                    const count = (cell.productCount || 1) * countMult;
                    const res = addToInventory(newResources, itemDef.productItem, count);
                    if (res.success) {
                        newResources = res.newResources;
                        dropLog.push(`${ITEMS[itemDef.productItem].name} x${count}`);
                        effects.push(createEffect(cell.id, `+${count} ${ITEMS[itemDef.productItem].name}`));
                        statsUpdate.husbandryYield = count;
                    }
                }

                if (dropLog.length === 0) {
                    return { success: false, newCell, newResources: resources, actionLog: "什么也没产出 (仓库满或概率失败)。" };
                }

                const finalRes = deductStamina(newResources, staminaCost);
                newCell.productReady = false;
                newCell.productCount = 0;
                
                return { success: true, newCell, newResources: finalRes, actionLog: `收集: ${dropLog.join(', ')}`, effects, statsUpdate, questEvents };
            } else {
                return { success: false, newCell, newResources: resources, actionLog: "还没有产出 (需等待成熟/快乐值)。" };
            }
        }

        if (cell.witheringCount >= 3) {
            newCell.item = undefined;
            newCell.growth = 0;
            newCell.witheringCount = 0;
            newCell.readyToHarvest = false;
            newCell.productReady = false;
            return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "清理了残骸。" };
        }
        return { success: false, newCell, newResources: resources };
    }
    return { success: false, newCell, newResources: resources };
};
