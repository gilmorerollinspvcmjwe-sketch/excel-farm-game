
import { CellData, CellType, ItemType, ResourceState, TerrainType, BiomeType, SeasonalStats, WeatherType } from '../../types';
import { ITEMS } from '../../data/items';
import { RECIPES } from '../../data/recipes';
import { EQUIPMENT_DEFS } from '../../data/equipment';
import { TRAITS } from '../../data/traits';
import { createEquipmentInstance } from '../rpg/equipmentSystem';
import { ANIMAL_TAGS } from '../../data/animalTags'; // Import Animal Tags
import { ToolResult, addToInventory, deductStamina, createEffect, getRandomInt, consumeFromInventory } from './utils';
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
        const localTemp = cell.temperature || 20;

        // Check Freeze
        if (localTemp < 0) {
             return { success: false, newCell, newResources: resources, actionLog: "井水已冻结，无法打水。" };
        }
        // Check Extreme Heat
        // We can access weather implicitly via temp or assume we need to pass weather context if we want "HEAT_WAVE" specifically check.
        // For simplicity, rely on temp > 35 check if we assume heat wave causes this.
        // Or strictly check if water is gathered, user asked "Water dries up" in Big Drought.
        // Assuming > 35C is sufficient proxy for HEAT_WAVE effects on water.
        // But the prompt said "No fishing" in Heat Wave. Gathering should also fail?
        // Let's assume gathering is harder or impossible.
        if (localTemp > 40) { // Extreme heat in well?
             return { success: false, newCell, newResources: resources, actionLog: "井水已干涸。" };
        }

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
        const localTemp = cell.temperature || 20;

        // Check Temp
        if (localTemp < 0) {
            return { success: false, newCell, newResources: resources, actionLog: "冰层太厚，无法取水。" };
        } 
        
        // Heat Wave Check (Roughly > 35C in this system usually means Heat Wave + Desert/Summer)
        // If we want strict weather check, we'd need to pass environment.
        // For now, rely on temp.
        if (localTemp > 35) {
             return { success: false, newCell, newResources: resources, actionLog: "河床已干涸。" };
        }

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

export const handleHarvest = (cell: CellData, resources: ResourceState, staminaCost: number, workerTraits?: string[]): ToolResult => {
    // ... (No changes needed here, keeping logic same) ...
    const newCell = { ...cell };
    const effects = [];
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);
    const statsUpdate: Partial<SeasonalStats> = { itemProduction: {} };
    const questEvents: any[] = [];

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

    // ... (Rest of function preserved for existing harvest logic) ...
    const craftBuildings = [
        CellType.SMITHY, CellType.TAILOR, CellType.WORKSHOP, 
        CellType.MILL, CellType.BREWERY, CellType.KITCHEN
    ];

    if (craftBuildings.includes(cell.type as any) && cell.productReady && cell.processingData) {
        const recipeId = cell.processingData.recipeId;
        const recipe = RECIPES[recipeId];
        
        if (recipe) {
             let success = false;
             let newResources = { ...resources };
             let logMsg = "";

            if (EQUIPMENT_DEFS[recipe.outputItemId]) {
                const equip = createEquipmentInstance(recipe.outputItemId);
                if (equip) {
                    if (newResources.equipment.length >= 50) {
                        return { success: false, newCell, newResources: resources, actionLog: "装备库已满，无法收取。" };
                    }
                    newResources = deductStamina(newResources, staminaCost);
                    newResources.equipment = [...newResources.equipment, equip];
                    logMsg = `获得了 ${EQUIPMENT_DEFS[recipe.outputItemId].name}！`;
                    effects.push(createEffect(cell.id, `✨ 装备打造`, 'RESOURCE'));
                    success = true;
                }
            } else if (ITEMS[recipe.outputItemId]) {
                const count = 1; 
                const addRes = addToInventory(newResources, recipe.outputItemId, count);
                
                if (addRes.success) {
                    newResources = deductStamina(addRes.newResources, staminaCost);
                    logMsg = `获得了 ${ITEMS[recipe.outputItemId].name}！`;
                    effects.push(createEffect(cell.id, `+${count} ${ITEMS[recipe.outputItemId].name}`));
                    
                    if (statsUpdate.itemProduction) {
                        statsUpdate.itemProduction[recipe.outputItemId] = count;
                    }
                    success = true;
                } else {
                     return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };
                }
            }

            if (success) {
                let canRepeat = true;
                
                for (const input of recipe.inputs) {
                    const stock = newResources.inventory[input.item] || 0;
                    if (stock < input.count) {
                        canRepeat = false;
                        break;
                    }
                }

                if (canRepeat) {
                    let tempRes = { ...newResources };
                    let consumeAllSuccess = true;
                    for (const input of recipe.inputs) {
                        const consumeRes = consumeFromInventory(tempRes, input.item, input.count);
                        if (consumeRes.success) {
                            tempRes = consumeRes.newResources;
                        } else {
                            consumeAllSuccess = false;
                            break;
                        }
                    }
                    
                    if (consumeAllSuccess) {
                        newResources = tempRes;
                        newCell.processingData = {
                            ...cell.processingData,
                            currentProgress: 0,
                            isWorking: true 
                        };
                        newCell.productReady = false;
                        newCell.productCount = 0;
                        logMsg += " (自动续产中...)";
                    } else {
                        canRepeat = false;
                    }
                }

                if (!canRepeat) {
                    newCell.productReady = false;
                    newCell.productCount = 0;
                    newCell.processingData = undefined;
                    logMsg += " (原料不足停止)";
                }

                return {
                    success: true,
                    newCell,
                    newResources,
                    actionLog: logMsg,
                    effects,
                    statsUpdate
                };
            }
        }
        
        newCell.productReady = false;
        newCell.processingData = undefined;
        return { success: false, newCell, newResources: resources, actionLog: "制造出现异常，产物已丢失。" };
    }

    if (cell.item) {
        const itemDef = ITEMS[cell.item];
        
        if (itemDef.isAnimal && cell.processingData?.recipeId === 'SLAUGHTER' && cell.productReady) {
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

            newCell.item = undefined;
            newCell.growth = 0;
            newCell.currentStage = 0;
            newCell.witheringCount = 0;
            newCell.readyToHarvest = false;
            newCell.productReady = false;
            newCell.animalState = undefined;
            newCell.processingData = undefined;
            newCell.manureCount = 0; 

            let actionLog = slaughterLog.length > 0 
                ? `宰杀处理: ${slaughterLog.join(', ')}` 
                : "宰杀完成。";
            
            if (slaughterLog.length === 0) {
                actionLog = "宰杀完成，但没有获得有价值的部位。";
            }

            return {
                success: true,
                newCell,
                newResources: deductStamina(newResources, staminaCost),
                actionLog,
                effects,
                statsUpdate
            };
        }

        if (!itemDef.isAnimal && cell.readyToHarvest) {
            
            if (Math.random() < failChance) {
                newCell.item = undefined;
                newCell.growth = 0;
                newCell.readyToHarvest = false;
                return { success: true, newCell, newResources: deductStamina(resources, staminaCost), actionLog: "非酋时刻：收割时不仅没出货，还把农具弄坏了（假的）。什么也没得到。" };
            }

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
                            let luckyMult = (Math.random() < doubleDropChance) ? 2 : 1;
                            
                            const count = Math.ceil(getRandomInt(rule.min, rule.max) * countMult * luckyMult);
                            const res = addToInventory(newResources, rule.itemId, count);
                            if (res.success) {
                                newResources = res.newResources;
                                dropLog.push(`${ITEMS[rule.itemId].name} x${count}`);
                                if (luckyMult > 1) effects.push(createEffect(cell.id, `🍀`));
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
