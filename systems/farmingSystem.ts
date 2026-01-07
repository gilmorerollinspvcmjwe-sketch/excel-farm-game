
import { CellData, CellType, ItemType, ResourceState, SoilState, ToolType, TerrainType, BiomeType } from '../types';
import { ITEMS } from '../data/items';
import * as WorkerSystem from './workerSystem';

export interface ToolResult {
    newCell: CellData;
    newResources: ResourceState;
    actionLog?: string;
    success: boolean;
}

// Stamina Costs
const STAMINA_COSTS: Record<ToolType, number> = {
    [ToolType.CURSOR]: 0,
    [ToolType.HOE]: 3,
    [ToolType.WATER]: 2,
    [ToolType.SEED]: 2,
    [ToolType.FEED]: 2,
    [ToolType.FERTILIZE]: 2,
    [ToolType.GATHER]: 4,
    [ToolType.INTERACT]: 1,
    [ToolType.HARVEST]: 3,
    [ToolType.DESTROY]: 5
};

const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const addToInventory = (resources: ResourceState, item: ItemType, amount: number): { success: boolean, newResources: ResourceState } => {
    const currentUsed = resources.storageUsed;
    if (currentUsed + amount > resources.storageCapacity) {
        return { success: false, newResources: resources };
    }
    
    // Legacy support: Sync WOOD with top level
    let newWood = resources.wood;
    if (item === ItemType.WOOD) {
        newWood += amount;
    }

    const newInventory = { ...resources.inventory };
    newInventory[item] = (newInventory[item] || 0) + amount;
    
    return {
        success: true,
        newResources: {
            ...resources,
            wood: newWood,
            inventory: newInventory,
            storageUsed: currentUsed + amount
        }
    };
};

const consumeFromInventory = (resources: ResourceState, item: ItemType, amount: number): { success: boolean, newResources: ResourceState } => {
    const currentCount = resources.inventory[item] || 0;
    if (currentCount < amount) return { success: false, newResources: resources };

    const newInventory = { ...resources.inventory };
    newInventory[item] = currentCount - amount;
    if (newInventory[item] === 0) delete newInventory[item];

    return {
        success: true,
        newResources: {
            ...resources,
            inventory: newInventory,
            storageUsed: resources.storageUsed - amount
        }
    };
};

// Helper to determine what can drop from a cell
export const getPotentialDrops = (cell: CellData): { item: ItemType; chance: string }[] => {
    const drops: { item: ItemType; chance: string }[] = [];

    if (cell.terrain === TerrainType.MOUNTAIN) {
        drops.push({ item: ItemType.STONE, chance: "高" });
        drops.push({ item: ItemType.COAL, chance: "中" });
        drops.push({ item: ItemType.IRON_ORE, chance: "低" });
    } else if (cell.biome === BiomeType.FOREST && cell.terrain !== TerrainType.WATER) {
        drops.push({ item: ItemType.WOOD, chance: "高" });
        drops.push({ item: ItemType.BERRY, chance: "低" });
        drops.push({ item: ItemType.HERB, chance: "低" });
    } else if (cell.terrain === TerrainType.PLAINS) {
        drops.push({ item: ItemType.FIBER, chance: "中" });
        drops.push({ item: ItemType.BERRY, chance: "中" });
    }
    return drops;
};

export const handleToolAction = (
    cell: CellData, 
    tool: ToolType, 
    selectedSeed: ItemType | null, 
    resources: ResourceState
): ToolResult => {
    let newCell = { ...cell };
    let newResources = { ...resources };
    
    // Check Stamina
    const staminaCost = STAMINA_COSTS[tool] || 0;
    if (resources.stamina < staminaCost) {
        return { success: false, newCell, newResources, actionLog: "体力不足！请等待明天恢复。" };
    }

    // Wrap resources to deduct stamina on success
    const deductStamina = (res: ResourceState) => {
        return { ...res, stamina: res.stamina - staminaCost };
    };
    
    // 0. GATHER (Manual Resource Collection)
    if (tool === ToolType.GATHER) {
        if (cell.type !== CellType.EMPTY && cell.type !== CellType.CAMP) {
             return { success: false, newCell, newResources, actionLog: "无法在已有建筑上采集资源。" };
        }
        if (cell.resourceAmount <= 0) {
            return { success: false, newCell, newResources, actionLog: "该地块资源已枯竭。" };
        }

        // Determine drop based on terrain/biome logic
        // We replicate the logic from getPotentialDrops but with random rolls
        let droppedItem: ItemType | null = null;
        let amount = 1;
        let chance = Math.random();

        if (cell.terrain === TerrainType.MOUNTAIN) {
            if (chance < 0.7) droppedItem = ItemType.STONE;
            else if (chance < 0.9) droppedItem = ItemType.COAL;
            else droppedItem = ItemType.IRON_ORE;
        } else if (cell.biome === BiomeType.FOREST && cell.terrain !== TerrainType.WATER) {
            if (chance < 0.8) droppedItem = ItemType.WOOD;
            else if (chance < 0.9) droppedItem = ItemType.BERRY;
            else droppedItem = ItemType.HERB;
        } else if (cell.terrain === TerrainType.PLAINS) {
             if (chance < 0.6) droppedItem = ItemType.FIBER;
             else droppedItem = ItemType.BERRY;
        } else if (cell.terrain === TerrainType.WATER) {
            return { success: false, newCell, newResources, actionLog: "你需要工具才能在水中作业。" };
        }

        if (droppedItem) {
            const addRes = addToInventory(newResources, droppedItem, amount);
            if (!addRes.success) {
                return { success: false, newCell, newResources, actionLog: "仓库已满！" };
            }
            newResources = deductStamina(addRes.newResources);
            newCell.resourceAmount -= 1;
            
            return { 
                success: true, 
                newCell, 
                newResources, 
                actionLog: `采集获得: ${ITEMS[droppedItem].name} x${amount} (剩余储量: ${newCell.resourceAmount})` 
            };
        }
        
        return { success: false, newCell, newResources: deductStamina(newResources), actionLog: "什么也没找到。" };
    }

    // 1. HOE
    if (tool === ToolType.HOE) {
        if (cell.type === CellType.FARM) {
            if (cell.soilState === SoilState.UNTILLED) {
                newCell.soilState = SoilState.TILLED;
                return { success: true, newCell, newResources: deductStamina(newResources), actionLog: "土地已耕作。" };
            } else {
                return { success: false, newCell, newResources, actionLog: "这块地已经耕过了。" };
            }
        }
        return { success: false, newCell, newResources, actionLog: "只能在[农田]上耕作。" };
    }

    // 2. WATER
    if (tool === ToolType.WATER) {
        if (cell.type === CellType.FARM) {
            if (cell.soilState === SoilState.TILLED) {
                if (!cell.isWatered) {
                    newCell.isWatered = true;
                    return { success: true, newCell, newResources: deductStamina(newResources), actionLog: "浇水成功。" };
                }
                return { success: false, newCell, newResources, actionLog: "土地已经湿润了。" };
            }
            return { success: false, newCell, newResources, actionLog: "请先耕地再浇水。" };
        }
        return { success: false, newCell, newResources };
    }

    // 3. FERTILIZE
    if (tool === ToolType.FERTILIZE) {
        if (cell.type === CellType.FARM) {
            // Check inventory
            const consumeRes = consumeFromInventory(newResources, ItemType.FERTILIZER, 1);
            if (!consumeRes.success) {
                return { success: false, newCell, newResources, actionLog: "没有化肥了，请去集市购买。" };
            }
            
            newResources = deductStamina(consumeRes.newResources);
            newCell.fertilizerTurns = (newCell.fertilizerTurns || 0) + 3; // Stacks or adds
            return { success: true, newCell, newResources, actionLog: "施肥成功！土地肥力在3天内提升。" };
        }
        return { success: false, newCell, newResources, actionLog: "只能给[农田]施肥。" };
    }

    // 4. SEED (Planting / Placing Animals)
    if (tool === ToolType.SEED && selectedSeed) {
        const itemDef = ITEMS[selectedSeed];
        
        // --- Crop Logic ---
        let plantedCrop: ItemType | null = null;
        if (selectedSeed === ItemType.WHEAT_SEED) plantedCrop = ItemType.WHEAT;
        if (selectedSeed === ItemType.CORN_SEED) plantedCrop = ItemType.CORN;
        if (selectedSeed === ItemType.CARROT_SEED) plantedCrop = ItemType.CARROT;

        if (plantedCrop) {
            if (cell.type === CellType.FARM && cell.soilState === SoilState.TILLED && !cell.item) {
                // Check Inventory for Seed
                const consumeRes = consumeFromInventory(newResources, selectedSeed, 1);
                if (!consumeRes.success) {
                    return { success: false, newCell, newResources, actionLog: `库存不足: ${itemDef.name}。请去集市购买。` };
                }
                
                newResources = deductStamina(consumeRes.newResources);
                newCell.item = plantedCrop;
                newCell.growth = 0;
                newCell.currentStage = 0;
                newCell.witheringCount = 0;
                return { success: true, newCell, newResources, actionLog: `种植了: ${ITEMS[plantedCrop].name}` };
            }
            return { success: false, newCell, newResources, actionLog: "作物需要种在耕过的空地上。" };
        } 
        
        // --- Animal Logic ---
        else if (itemDef.isAnimal) {
             if (cell.type === CellType.BARN && !cell.item) {
                 const consumeRes = consumeFromInventory(newResources, selectedSeed, 1);
                 if (!consumeRes.success) {
                     return { success: false, newCell, newResources, actionLog: `库存不足: ${itemDef.name}。请去集市购买。` };
                 }

                 newResources = deductStamina(consumeRes.newResources);
                 newCell.item = selectedSeed;
                 newCell.growth = 0; 
                 newCell.currentStage = 0;
                 newCell.happiness = 100;
                 newCell.fedToday = false;
                 newCell.interactedToday = false;
                 return { success: true, newCell, newResources, actionLog: `放置了: ${itemDef.name}` };
             }
             return { success: false, newCell, newResources, actionLog: "动物需要养在空闲的[畜棚]里。" };
        }
    }

    // 5. FEED
    if (tool === ToolType.FEED) {
        if (cell.item && ITEMS[cell.item].isAnimal) {
            if (cell.fedToday) return { success: false, newCell, newResources, actionLog: "今天已经喂过了。" };
            
            const feedCost = ITEMS[cell.item].feedConsumption || 1;
            const consumeRes = consumeFromInventory(newResources, ItemType.FEED, feedCost);
            
            if (consumeRes.success) {
                newResources = deductStamina(consumeRes.newResources);
                newCell.fedToday = true;
                return { success: true, newCell, newResources, actionLog: "喂食成功。" };
            } else {
                return { success: false, newCell, newResources, actionLog: "饲料不足！请去集市购买或收获作物。" };
            }
        }
        return { success: false, newCell, newResources, actionLog: "这里没有动物。" };
    }

    // 6. INTERACT
    if (tool === ToolType.INTERACT) {
        if (cell.item && ITEMS[cell.item].isAnimal) {
            if (cell.interactedToday) return { success: false, newCell, newResources, actionLog: "今天已经抚摸过了。" };
            newCell.interactedToday = true;
            newCell.happiness = Math.min(100, (newCell.happiness || 0) + 10);
            return { success: true, newCell, newResources: deductStamina(newResources), actionLog: "心情变好了。" };
        }
        return { success: false, newCell, newResources };
    }

    // 7. HARVEST
    if (tool === ToolType.HARVEST) {
        if (cell.item) {
            const itemDef = ITEMS[cell.item];
            
            // A. Harvest Crop
            if (!itemDef.isAnimal && cell.readyToHarvest) {
                const harvestItem = itemDef.harvestItem || cell.item;
                const count = getRandomInt(itemDef.harvestMin || 1, itemDef.harvestMax || 1);
                
                const addRes = addToInventory(newResources, harvestItem, count);
                if (!addRes.success) return { success: false, newCell, newResources, actionLog: "仓库已满！无法收获。" };
                newResources = deductStamina(addRes.newResources);
                
                let msg = `收获: ${ITEMS[harvestItem].name} x${count}`;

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
                return { success: true, newCell, newResources, actionLog: msg };
            }

            // B. Harvest Animal Product
            if (itemDef.isAnimal && cell.productReady) {
                const productItem = itemDef.productItem;
                const count = cell.productCount || 1;
                
                if (productItem) {
                    const addRes = addToInventory(newResources, productItem, count);
                    if (!addRes.success) return { success: false, newCell, newResources, actionLog: "仓库已满！无法收集产品。" };
                    newResources = deductStamina(addRes.newResources);
                    newCell.productReady = false;
                    newCell.productCount = 0;
                    return { success: true, newCell, newResources, actionLog: `收集: ${ITEMS[productItem].name} x${count}` };
                }
            }

            // C. Clear Withered
            if (cell.witheringCount >= 3) {
                newCell.item = undefined;
                newCell.growth = 0;
                newCell.witheringCount = 0;
                newCell.readyToHarvest = false;
                newCell.productReady = false;
                return { success: true, newCell, newResources: deductStamina(newResources), actionLog: "清理了残骸。" };
            }
            
            return { success: false, newCell, newResources };
        }
        return { success: false, newCell, newResources };
    }
    
    // 8. DESTROY (Manual clear)
    if (tool === ToolType.DESTROY) {
        if (cell.item && !cell.readyToHarvest && !cell.productReady) {
            newCell.item = undefined;
            newCell.growth = 0;
            newCell.currentStage = 0;
            newCell.witheringCount = 0;
            newCell.readyToHarvest = false;
            newCell.productReady = false;
            return { success: true, newCell, newResources: deductStamina(newResources), actionLog: "强制铲除了目标。" };
        }
    }

    return { success: false, newCell, newResources };
};

/**
 * processDayCycle
 */
export const processDayCycle = (grid: CellData[][], currentResources: ResourceState): { newGrid: CellData[][], newResources: ResourceState, income: number, logs: string[] } => {
    let income = 0; 
    let cycleLogs: string[] = [];
    
    // RESTORE STAMINA
    let newRes = { ...currentResources, stamina: currentResources.maxStamina };

    // --- 1. Worker Automation Phase ---
    // Workers perform actions BEFORE natural growth (e.g., watering before the sun runs growth logic)
    const automationResult = WorkerSystem.runWorkerAutomation(grid, newRes);
    let newGrid = automationResult.newGrid;
    newRes = automationResult.newResources;
    if (automationResult.logs.length > 0) {
        cycleLogs.push(...automationResult.logs);
    }
    
    // --- 2. Natural Growth Phase ---
    newGrid = newGrid.map(row => row.map(cell => {
        let newCell = { ...cell };
        
        // --- Resource Regeneration ---
        // Forests regen wood slowly if not depleted
        if (newCell.biome === BiomeType.FOREST && newCell.type === CellType.EMPTY) {
            if (newCell.resourceAmount < newCell.resourceValue * 3 && Math.random() < 0.1) {
                newCell.resourceAmount += 1;
            }
        }
        
        // 1. Crops
        if (newCell.type === CellType.FARM && newCell.item) {
            const itemDef = ITEMS[newCell.item];
            if (!itemDef.isAnimal) {
                if (newCell.isWatered && !newCell.readyToHarvest) {
                    // --- Growth Calculation with Fertility ---
                    const baseFertility = newCell.fertility || 1.0;
                    const fertBonus = (newCell.fertilizerTurns || 0) > 0 ? 0.8 : 0; // +80% speed with fertilizer
                    const finalMultiplier = baseFertility + fertBonus;
                    
                    const growthPerDay = (100 / (itemDef.daysToGrow || 1)) * finalMultiplier;
                    
                    newCell.growth = Math.min(100, newCell.growth + growthPerDay);
                    
                    const stage = Math.floor((newCell.growth / 100) * (itemDef.maxStages || 1));
                    newCell.currentStage = Math.min(stage, itemDef.maxStages || 1);

                    if (newCell.growth >= 100) {
                        newCell.readyToHarvest = true;
                    }
                    newCell.witheringCount = 0; 
                } else if (!newCell.isWatered && !newCell.readyToHarvest) {
                    newCell.witheringCount += 1;
                }
            }
        }

        // 2. Animals
        if (newCell.type === CellType.BARN && newCell.item) {
             const itemDef = ITEMS[newCell.item];
             if (itemDef.isAnimal) {
                 // Happiness
                 let happinessChange = 0;
                 if (newCell.fedToday) happinessChange += 5; else happinessChange -= 10;
                 if (newCell.interactedToday) happinessChange += 5; else happinessChange -= 2;

                 newCell.happiness = Math.max(0, Math.min(100, (newCell.happiness || 50) + happinessChange));
                 
                 // Growth
                 if (newCell.fedToday && newCell.growth < 100) {
                     const growthPerDay = 100 / (itemDef.daysToGrow || 1);
                     newCell.growth = Math.min(100, newCell.growth + growthPerDay);
                     const stage = Math.floor((newCell.growth / 100) * (itemDef.maxStages || 1));
                     newCell.currentStage = stage;
                 }

                 // Produce (only if adult and fed)
                 if (newCell.growth >= 100 && newCell.fedToday && !newCell.productReady) {
                     const produceChance = (newCell.happiness || 50) / 100;
                     if (Math.random() < produceChance) {
                         newCell.productReady = true;
                         newCell.productCount = getRandomInt(itemDef.productMin || 1, itemDef.productMax || 1);
                     }
                 }
                 
                 // Wither logic
                 if ((newCell.happiness || 0) <= 0) newCell.witheringCount += 1;
                 else newCell.witheringCount = 0;

                 // Reset Daily
                 newCell.fedToday = false;
                 newCell.interactedToday = false;
             }
        }

        // 3. Fertilizer Decay
        if (newCell.type === CellType.FARM && (newCell.fertilizerTurns || 0) > 0) {
             newCell.fertilizerTurns = (newCell.fertilizerTurns || 0) - 1;
        }

        if (newCell.type === CellType.FARM) {
            newCell.isWatered = false;
        }

        return newCell;
    }));

    // --- 3. Worker Consumption Phase ---
    const consumptionRes = WorkerSystem.processWorkerConsumption(newRes, newRes.population);
    newRes = consumptionRes.newResources;
    if (consumptionRes.logs.length > 0) {
        cycleLogs.push(...consumptionRes.logs);
    }

    return { newGrid, newResources: newRes, income, logs: cycleLogs };
};
