
import { CellData, CellType, ItemType, ResourceState, SoilState, ToolType, TerrainType, BiomeType, EnvironmentState, WeatherType, DisasterType, ZoneData, ZonePolicy, BuildingCategory, WorkerData } from '../types';
import { ITEMS } from '../data/items';
import { BUILDINGS } from '../data/gameData';
import * as WorkerSystem from './workerSystem';
import * as EnvironmentSystem from './environmentSystem';

export interface ToolResult {
    newCell: CellData;
    newResources: ResourceState;
    actionLog?: string;
    success: boolean;
}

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
    [ToolType.DESTROY]: 5,
    [ToolType.BUILD]: 10 // Costly to build manually
};

const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const addToInventory = (resources: ResourceState, item: ItemType, amount: number): { success: boolean, newResources: ResourceState } => {
    const currentUsed = resources.storageUsed;
    if (currentUsed + amount > resources.storageCapacity) {
        return { success: false, newResources: resources };
    }
    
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
    
    const staminaCost = STAMINA_COSTS[tool] || 0;
    if (resources.stamina < staminaCost) {
        return { success: false, newCell, newResources, actionLog: "体力不足！请等待明天恢复。" };
    }

    const deductStamina = (res: ResourceState) => {
        return { ...res, stamina: res.stamina - staminaCost };
    };

    // --- MERGE CALCULATION ---
    // If merged, operations scale by size (Cost more, yield more)
    const mergeSize = (newCell.mergeData?.width || 1) * (newCell.mergeData?.height || 1);

    // --- DISASTER HANDLING ---
    if (newCell.disasterType && newCell.disasterType !== DisasterType.NONE) {
        if (tool === ToolType.INTERACT || tool === ToolType.DESTROY || tool === ToolType.WATER) {
            if (newCell.disasterType === DisasterType.FIRE) {
                 if (tool === ToolType.WATER || tool === ToolType.INTERACT) {
                     newCell.disasterDurability = (newCell.disasterDurability || 1) - 1;
                     newResources = deductStamina(newResources);
                     
                     if ((newCell.disasterDurability || 0) <= 0) {
                         newCell.disasterType = DisasterType.NONE;
                         return { success: true, newCell, newResources, actionLog: "火灾已扑灭！" };
                     } else {
                         return { success: true, newCell, newResources, actionLog: "正在灭火..." };
                     }
                 }
            }
            if (newCell.disasterType === DisasterType.PEST) {
                 if (tool === ToolType.INTERACT || tool === ToolType.DESTROY) {
                     newCell.disasterType = DisasterType.NONE;
                     newResources = deductStamina(newResources);
                     return { success: true, newCell, newResources, actionLog: "害虫已清除。" };
                 }
            }
        }
    }
    
    // BUILD (MANUAL CONSTRUCTION)
    if (tool === ToolType.BUILD) {
        if (cell.type === CellType.CONSTRUCTION && cell.constructionData) {
            // Advance progress manually
            newCell.constructionData.currentProgress += 1;
            newResources = deductStamina(newResources);
            
            // Check Completion
            if (newCell.constructionData.currentProgress >= newCell.constructionData.totalDuration) {
                const targetType = newCell.constructionData.targetBuildingType;
                const targetDef = BUILDINGS[targetType];
                
                newCell.type = targetType;
                newCell.constructionData = undefined;
                newCell.workerId = null; // Worker is freed, UI update needs to reflect this in hook but simple flag here works for rendering

                // Apply Completion Effects instantly
                if (targetDef.storageBonus) newResources.storageCapacity += targetDef.storageBonus;
                if (targetDef.type === CellType.HOUSE) newResources.maxPopulation += 2;
                if (targetDef.type === CellType.CAMP) newResources.maxPopulation += 1;

                return { success: true, newCell, newResources, actionLog: `${targetDef.name} 建造完成！(手动)` };
            }

            return { success: true, newCell, newResources, actionLog: "推进了施工进度。" };
        } else {
            return { success: false, newCell, newResources, actionLog: "请点击[施工现场]进行建造。" };
        }
    }

    // GATHER
    if (tool === ToolType.GATHER) {
        if (cell.type !== CellType.EMPTY && cell.type !== CellType.CAMP) {
             return { success: false, newCell, newResources, actionLog: "无法在已有建筑上采集资源。" };
        }
        if (cell.resourceAmount <= 0) {
            return { success: false, newCell, newResources, actionLog: "该地块资源已枯竭。" };
        }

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

    // HOE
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

    // WATER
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

    // FERTILIZE
    if (tool === ToolType.FERTILIZE) {
        if (cell.type === CellType.FARM) {
            // Fertilize cost scales with area? Usually fertilizer is per tile.
            const cost = 1 * mergeSize;
            const consumeRes = consumeFromInventory(newResources, ItemType.FERTILIZER, cost);
            if (!consumeRes.success) {
                return { success: false, newCell, newResources, actionLog: `化肥不足 (需要 ${cost})，请去集市购买。` };
            }
            
            newResources = deductStamina(consumeRes.newResources);
            newCell.fertilizerTurns = (newCell.fertilizerTurns || 0) + 3;
            return { success: true, newCell, newResources, actionLog: "施肥成功！土地肥力在3天内提升。" };
        }
        return { success: false, newCell, newResources, actionLog: "只能给[农田]施肥。" };
    }

    // SEED
    if (tool === ToolType.SEED && selectedSeed) {
        const itemDef = ITEMS[selectedSeed];
        let plantedCrop: ItemType | null = null;
        if (selectedSeed === ItemType.WHEAT_SEED) plantedCrop = ItemType.WHEAT;
        if (selectedSeed === ItemType.CORN_SEED) plantedCrop = ItemType.CORN;
        if (selectedSeed === ItemType.CARROT_SEED) plantedCrop = ItemType.CARROT;

        if (plantedCrop) {
            if (cell.type === CellType.FARM && cell.soilState === SoilState.TILLED && !cell.item) {
                const cost = 1 * mergeSize;
                const consumeRes = consumeFromInventory(newResources, selectedSeed, cost);
                if (!consumeRes.success) {
                    return { success: false, newCell, newResources, actionLog: `库存不足: ${itemDef.name} (需要 ${cost})。` };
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
        else if (itemDef.isAnimal) {
             if (cell.type === CellType.BARN && !cell.item) {
                 const cost = 1 * mergeSize;
                 const consumeRes = consumeFromInventory(newResources, selectedSeed, cost);
                 if (!consumeRes.success) {
                     return { success: false, newCell, newResources, actionLog: `库存不足: ${itemDef.name} (需要 ${cost})。` };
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

    // FEED
    if (tool === ToolType.FEED) {
        if (cell.item && ITEMS[cell.item].isAnimal) {
            if (cell.fedToday) return { success: false, newCell, newResources, actionLog: "今天已经喂过了。" };
            
            const feedCost = (ITEMS[cell.item].feedConsumption || 1) * mergeSize;
            const consumeRes = consumeFromInventory(newResources, ItemType.FEED, feedCost);
            
            if (consumeRes.success) {
                newResources = deductStamina(consumeRes.newResources);
                newCell.fedToday = true;
                return { success: true, newCell, newResources, actionLog: "喂食成功。" };
            } else {
                return { success: false, newCell, newResources, actionLog: `饲料不足 (需要 ${feedCost})！` };
            }
        }
        return { success: false, newCell, newResources, actionLog: "这里没有动物。" };
    }

    // INTERACT
    if (tool === ToolType.INTERACT) {
        if (cell.item && ITEMS[cell.item].isAnimal) {
            if (cell.interactedToday) return { success: false, newCell, newResources, actionLog: "今天已经抚摸过了。" };
            newCell.interactedToday = true;
            newCell.happiness = Math.min(100, (newCell.happiness || 0) + 10);
            return { success: true, newCell, newResources: deductStamina(newResources), actionLog: "心情变好了。" };
        }
        return { success: false, newCell, newResources };
    }

    // HARVEST
    if (tool === ToolType.HARVEST) {
        if (cell.item) {
            const itemDef = ITEMS[cell.item];
            
            // --- FIXED LOGIC: Output scales with mergeSize ---
            
            if (!itemDef.isAnimal && cell.readyToHarvest) {
                const harvestItem = itemDef.harvestItem || cell.item;
                // Base random per cell
                const baseCount = getRandomInt(itemDef.harvestMin || 1, itemDef.harvestMax || 1);
                // Total = Base * Area (e.g. 4 cells = 4x output)
                const totalCount = baseCount * mergeSize;
                
                const addRes = addToInventory(newResources, harvestItem, totalCount);
                if (!addRes.success) return { success: false, newCell, newResources, actionLog: "仓库已满！无法收获。" };
                newResources = deductStamina(addRes.newResources);
                
                let msg = `收获: ${ITEMS[harvestItem].name} x${totalCount}`;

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

            if (itemDef.isAnimal && cell.productReady) {
                const productItem = itemDef.productItem;
                // Scale product count by mergeSize
                const count = (cell.productCount || 1) * mergeSize;
                
                if (productItem) {
                    const addRes = addToInventory(newResources, productItem, count);
                    if (!addRes.success) return { success: false, newCell, newResources, actionLog: "仓库已满！无法收集产品。" };
                    newResources = deductStamina(addRes.newResources);
                    newCell.productReady = false;
                    newCell.productCount = 0;
                    return { success: true, newCell, newResources, actionLog: `收集: ${ITEMS[productItem].name} x${count}` };
                }
            }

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
    
    // DESTROY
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

export const processDayCycle = (
    grid: CellData[][], 
    currentResources: ResourceState, 
    environment: EnvironmentState | undefined,
    zones: ZoneData[] | undefined,
    workers: WorkerData[] // Pass workers to handle construction logic
): { newGrid: CellData[][], newResources: ResourceState, income: number, logs: string[], updatedWorkers: WorkerData[] } => {
    let income = 0; 
    let cycleLogs: string[] = [];
    
    // RESTORE STAMINA
    let newRes = { ...currentResources, stamina: currentResources.maxStamina };
    let newWorkers = [...workers];
    
    const currentWeather = environment ? environment.currentWeather : WeatherType.SUNNY;

    // --- 0. Weather Effects Pre-calculation ---
    let tempGrid = grid.map(row => row.map(cell => {
        let c = { ...cell };
        if (currentWeather === WeatherType.RAIN && c.type === CellType.FARM && c.soilState === SoilState.TILLED) {
            c.isWatered = true;
        }
        return c;
    }));

    // --- 1. Worker Automation Phase ---
    const automationResult = WorkerSystem.runWorkerAutomation(tempGrid, newRes);
    let newGrid = automationResult.newGrid;
    newRes = automationResult.newResources;
    if (automationResult.logs.length > 0) {
        cycleLogs.push(...automationResult.logs);
    }
    
    // --- 2. Natural Growth & Construction Phase ---
    newGrid = newGrid.map(row => row.map(cell => {
        let newCell = { ...cell };
        const bDef = BUILDINGS[newCell.type];
        
        // --- CONSTRUCTION LOGIC (Worker side) ---
        if (newCell.type === CellType.CONSTRUCTION && newCell.constructionData && newCell.workerId) {
            // Worker is present, advance progress
            newCell.constructionData.currentProgress += 1;
            
            if (newCell.constructionData.currentProgress >= newCell.constructionData.totalDuration) {
                // Construction Complete
                const targetType = newCell.constructionData.targetBuildingType;
                const targetDef = BUILDINGS[targetType];
                
                newCell.type = targetType;
                newCell.constructionData = undefined;
                
                // Release Worker (Unassign)
                const wIndex = newWorkers.findIndex(w => w.id === newCell.workerId);
                if (wIndex !== -1) {
                    newWorkers[wIndex] = { ...newWorkers[wIndex], assignedCellId: null };
                    newCell.workerId = null; 
                }

                // Apply Completion Effects
                if (targetDef.storageBonus) newRes.storageCapacity += targetDef.storageBonus;
                if (targetDef.type === CellType.HOUSE) newRes.maxPopulation += 2;
                if (targetDef.type === CellType.CAMP) newRes.maxPopulation += 1;

                cycleLogs.push(`${targetDef.name} 建造完成！`);
                return newCell; // Return completed building immediately, skip growth logic for today
            }
            return newCell; // Still constructing
        } else if (newCell.type === CellType.CONSTRUCTION && !newCell.workerId) {
            // No worker, progress stalled
            // cycleLogs.push(`警告：${newCell.id} 工地停工（缺人）。`);
            return newCell;
        }

        // --- Calculate Growth Multiplier (Speed/Efficiency) ---
        let speedMultiplier = 1.0;
        
        // Zone Policy
        if (newCell.zoneId && zones) {
            const zone = zones.find(z => z.id === newCell.zoneId);
            if (zone) {
                if (zone.policy === ZonePolicy.AGRICULTURE_SUPPORT) {
                    if (bDef && bDef.category === BuildingCategory.FOOD) speedMultiplier += 0.2;
                    if (bDef && (bDef.category === BuildingCategory.INDUSTRY || bDef.category === BuildingCategory.RESOURCE)) speedMultiplier -= 0.2;
                }
                if (zone.policy === ZonePolicy.INDUSTRY_SUPPORT) {
                    if (bDef && bDef.category === BuildingCategory.INDUSTRY) speedMultiplier += 0.2;
                    if (bDef && bDef.category === BuildingCategory.FOOD) speedMultiplier -= 0.2;
                }
            }
        }

        // Merge Bonus (Efficiency)
        if (newCell.mergeData && newCell.mergeData.masterId) {
            const size = newCell.mergeData.width * newCell.mergeData.height;
            // Bonus: +2% SPEED per cell in the block (Output quantity handled in harvest)
            // e.g. 4 cells = +8% speed
            speedMultiplier += (size * 0.02);
        }

        // --- Disaster Damage ---
        if (newCell.disasterType === DisasterType.PEST) return newCell; 

        // --- Resource Regeneration ---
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
                    const baseFertility = newCell.fertility || 1.0;
                    const fertBonus = (newCell.fertilizerTurns || 0) > 0 ? 0.8 : 0; 
                    
                    let weatherMod = 0;
                    if (currentWeather === WeatherType.RAIN) weatherMod = 0.2; 
                    if (currentWeather === WeatherType.SUNNY) weatherMod = 0.1; 
                    if (currentWeather === WeatherType.CLOUDY) weatherMod = -0.1; 
                    if (currentWeather === WeatherType.DROUGHT) weatherMod = -0.3; 

                    const finalSpeed = Math.max(0.1, (baseFertility + fertBonus + weatherMod) * speedMultiplier);
                    
                    const growthPerDay = (100 / (itemDef.daysToGrow || 1)) * finalSpeed;
                    
                    newCell.growth = Math.min(100, newCell.growth + growthPerDay);
                    
                    const stage = Math.floor((newCell.growth / 100) * (itemDef.maxStages || 1));
                    newCell.currentStage = Math.min(stage, itemDef.maxStages || 1);

                    if (newCell.growth >= 100) {
                        newCell.readyToHarvest = true;
                    }
                    newCell.witheringCount = 0; 
                } else if (!newCell.isWatered && !newCell.readyToHarvest) {
                    const witherIncr = currentWeather === WeatherType.DROUGHT ? 2 : 1;
                    newCell.witheringCount += witherIncr;
                }
            }
        }

        // 2. Animals
        if (newCell.type === CellType.BARN && newCell.item) {
             const itemDef = ITEMS[newCell.item];
             if (itemDef.isAnimal) {
                 let happinessChange = 0;
                 if (newCell.fedToday) happinessChange += 5; else happinessChange -= 10;
                 if (newCell.interactedToday) happinessChange += 5; else happinessChange -= 2;

                 if (currentWeather === WeatherType.RAIN) happinessChange -= 2; 
                 if (currentWeather === WeatherType.SUNNY) happinessChange += 2;

                 newCell.happiness = Math.max(0, Math.min(100, (newCell.happiness || 50) + happinessChange));
                 
                 // Growth (Apply speed multiplier)
                 if (newCell.fedToday && newCell.growth < 100) {
                     const growthPerDay = (100 / (itemDef.daysToGrow || 1)) * speedMultiplier;
                     newCell.growth = Math.min(100, newCell.growth + growthPerDay);
                     const stage = Math.floor((newCell.growth / 100) * (itemDef.maxStages || 1));
                     newCell.currentStage = stage;
                 }

                 if (newCell.growth >= 100 && newCell.fedToday && !newCell.productReady) {
                     // Probability also affected by SpeedMultiplier (Efficiency)
                     const produceChance = ((newCell.happiness || 50) / 100) * speedMultiplier; 
                     if (Math.random() < produceChance) {
                         newCell.productReady = true;
                         // Just raw count per cell unit here, Harvest applies area multiplier
                         newCell.productCount = getRandomInt(itemDef.productMin || 1, itemDef.productMax || 1);
                     }
                 }
                 
                 if ((newCell.happiness || 0) <= 0) newCell.witheringCount += 1;
                 else newCell.witheringCount = 0;

                 newCell.fedToday = false;
                 newCell.interactedToday = false;
             }
        }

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
    
    // --- 4. Disaster Effects Phase ---
    const disasterRes = EnvironmentSystem.applyDisasterEffects(newGrid);
    newGrid = disasterRes.newGrid;
    cycleLogs.push(...disasterRes.logs);

    return { newGrid, newResources: newRes, income, logs: cycleLogs, updatedWorkers: newWorkers };
};
