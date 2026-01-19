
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
        if ((cell.manureCount || 0) > 0) {
            const amount = cell.manureCount || 0;
            const addRes = addToInventory(resources, ItemType.MANURE, amount);
            if (!addRes.success) return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };
            
            const newResources = deductStamina(addRes.newResources, staminaCost);
            newCell.manureCount = 0;
            effects.push(createEffect(cell.id, `+${amount} 粪便`));
            // Manure is technically husbandry byproduct
            statsUpdate.husbandryYield = amount;
            if(statsUpdate.itemProduction) statsUpdate.itemProduction[ItemType.MANURE] = amount;

            // Quest Trigger: HAVE MANURE
            const currentManure = newResources.inventory[ItemType.MANURE] || 0;
            const questEvents = [{ type: 'HAVE', targetId: ItemType.MANURE, amount: currentManure }] as any;

            return { success: true, newCell, newResources, actionLog: `清理了 ${amount} 堆粪便。`, effects, statsUpdate, questEvents };
        } else {
            return { success: false, newCell, newResources: resources, actionLog: "这里很干净，没有粪便。" };
        }
    }

    // SPECIAL: Gather Water from Well
    if (cell.type === CellType.WELL) {
        const amount = 2; // Manual gathering from Well
        const addRes = addToInventory(resources, ItemType.WATER, amount);
        if (!addRes.success) return { success: false, newCell, newResources: resources, actionLog: "仓库已满！" };

        const newResources = deductStamina(addRes.newResources, staminaCost);
        effects.push(createEffect(cell.id, `+${amount} 淡水`));
        
        // Quest Trigger: HAVE WATER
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

    // 1. Water Gathering (Infinite resource if on Water tile)
    if (cell.terrain === TerrainType.WATER) {
        droppedItem = ItemType.WATER;
        amount = 3; // Manual gathering from river is efficient
        actionDesc = "取水获得";
    }
    // 2. Resource Nodes (Finite)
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
        // Quality Check for Gathered Items (Simplified: 10% chance for Premium Berry)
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
        
        // Deduct resource amount ONLY if it's not Water
        if (cell.terrain !== TerrainType.WATER) {
            newCell.resourceAmount -= 1;
        }
        
        effects.push(createEffect(cell.id, `+${amount} ${ITEMS[droppedItem].name}`));
        
        // Stats
        if(statsUpdate.itemProduction) {
            statsUpdate.itemProduction[droppedItem] = amount;
        }
        statsUpdate.miningYield = amount; // Gathering counts as mining/foraging yield

        // Quest Trigger: HAVE Item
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
                
                // Update specific stats
                statsUpdate.fishingYield = fishItem.count;
                if (statsUpdate.itemProduction) {
                    statsUpdate.itemProduction[fishItem.item] = fishItem.count;
                }
                
                questEvents.push({ type: 'HARVEST', targetId: fishItem.item, amount: fishItem.count });
                // Also trigger HAVE check for consistency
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
            
            // --- Quality Roll Logic ---
            // Score = (Fertility * 100) + (Fertilizer * 80) + (Luck 0-100)
            const fertilityScore = (newCell.fertility || 1.0) * 100;
            const fertilizerBonus = (newCell.fertilizerTurns || 0) > 0 ? 80 : 0;
            const luckScore = Math.random() * 100;
            const totalScore = fertilityScore + fertilizerBonus + luckScore;
            
            // --- NEW LOOKUP LOGIC ---
            // Find all items that evolve FROM the current item (baseItem === current)
            const allItems = Object.values(ITEMS);
            const potentialUpgrades = allItems.filter(i => i.baseItem === harvestItem);
            
            const t3Item = potentialUpgrades.find(i => i.tier === 3 || i.rarity === 'LEGENDARY');
            const t2Item = potentialUpgrades.find(i => (i.tier === 2 || i.rarity === 'UNCOMMON' || i.rarity === 'RARE') && i !== t3Item);

            let finalItemId = harvestItem;
            let isPremium = false;
            let isElite = false;

            // Adjusted Thresholds
            // Max Score w/ Fert: ~100 + 80 + 100 = 280
            // Max Score w/o Fert: ~100 + 0 + 100 = 200
            if (t3Item && totalScore > 240) {
                finalItemId = t3Item.type;
                isElite = true;
            } else if (t2Item && totalScore > 160) {
                finalItemId = t2Item.type;
                isPremium = true;
            }

            const totalCount = baseCount * mergeSize;
            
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

            // Update specific stats
            statsUpdate.agricultureYield = totalCount;
            if (statsUpdate.itemProduction) {
                statsUpdate.itemProduction[finalItemId] = totalCount;
            }

            effects.push(createEffect(cell.id, `+${totalCount} ${itemName}`));
            
            questEvents.push({ type: 'HARVEST', targetId: finalItemId, amount: totalCount });
            // Also trigger HAVE check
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
                const productItem = itemDef.productItem;
                const count = (cell.productCount || 1) * mergeSize;
                if (productItem) {
                    // Animal Quality Logic (Lookup upgrades for product)
                    let finalProduct = productItem;
                    
                    const potentialUpgrades = Object.values(ITEMS).filter(i => i.baseItem === productItem);
                    const premiumProd = potentialUpgrades.find(i => i.rarity !== 'COMMON');
                    
                    let isPremium = false;
                    
                    if (premiumProd && (cell.happiness || 0) >= 90 && Math.random() < 0.4) {
                        finalProduct = premiumProd.type;
                        isPremium = true;
                    }

                    const addRes = addToInventory(resources, finalProduct, count);
                    if (!addRes.success) return { success: false, newCell, newResources: resources, actionLog: "仓库已满！无法收集产品。" };
                    const newResources = deductStamina(addRes.newResources, staminaCost);
                    newCell.productReady = false;
                    newCell.productCount = 0;
                    
                    const prodName = ITEMS[finalProduct].name;
                    if (isPremium) {
                        effects.push(createEffect(cell.id, `🌟 优选!`, 'RESOURCE'));
                    }
                    effects.push(createEffect(cell.id, `+${count} ${prodName}`));
                    
                    // Update specific stats
                    statsUpdate.husbandryYield = count;
                    if (statsUpdate.itemProduction) {
                        statsUpdate.itemProduction[finalProduct] = count;
                    }
                    
                    questEvents.push({ type: 'HARVEST', targetId: finalProduct, amount: count });
                    questEvents.push({ type: 'HAVE', targetId: finalProduct, amount: newResources.inventory[finalProduct] || 0 });

                    return { success: true, newCell, newResources, actionLog: `收集: ${prodName} x${count}`, effects, statsUpdate, questEvents };
                }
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
