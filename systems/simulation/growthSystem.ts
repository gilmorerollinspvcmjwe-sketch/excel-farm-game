
import { CellData, ResourceState, EnvironmentState, WeatherType, SeasonType, CellType, SoilState, BuildingCategory, WorkerData, DisasterType, ZonePolicy, BiomeType, ItemType, EffectEvent, SeasonalStats, ItemCategory } from '../../types';
import { BUILDINGS } from '../../data/gameData';
import { ITEMS } from '../../data/items';
import { ANIMAL_TAGS } from '../../data/animalTags';
import * as WorkerSystem from '../workerSystem';
import * as EnvironmentSystem from '../environmentSystem';
import * as FishingSystem from '../fishingSystem';
import { StructuredLog } from '../workers/workerSimulation';
import { addToInventory } from '../actions/utils';

const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const countSameNeighbors = (grid: CellData[][], x: number, y: number, itemType: string): number => {
    let count = 0;
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const ny = y + dy;
            const nx = x + dx;
            if (grid[ny] && grid[ny][nx] && grid[ny][nx].item === itemType) {
                count++;
            }
        }
    }
    return count;
};

export const processDayCycle = (
    grid: CellData[][], 
    currentResources: ResourceState, 
    environment: EnvironmentState | undefined,
    zones: any[] | undefined,
    workers: WorkerData[],
    playerId: string, 
    isHost: boolean   
): { newGrid: CellData[][], newResources: ResourceState, income: number, structuredLogs: StructuredLog[], updatedWorkers: WorkerData[], effects: EffectEvent[], statsUpdate: Partial<SeasonalStats> } => {
    let income = 0; 
    let cycleStructuredLogs: StructuredLog[] = [];
    let cycleEffects: EffectEvent[] = [];
    
    let newRes = { ...currentResources, stamina: currentResources.maxStamina };
    let newWorkers = [...workers];
    
    const cycleStats: Partial<SeasonalStats> = {
        buildingsConstructed: 0,
        tier1Crops: 0,
        tier2Crops: 0,
        tier3Crops: 0,
        itemProduction: {}
    };

    const currentWeather = environment ? environment.currentWeather : WeatherType.SUNNY;
    const currentSeason = environment ? environment.currentSeason : SeasonType.SPRING;

    // --- 0. Weather Effects Pre-calculation ---
    let wateredCount = 0;
    let tempGrid = grid.map(row => row.map(cell => {
        let c = { ...cell };
        if (currentWeather === WeatherType.RAIN && c.type === CellType.FARM && c.soilState === SoilState.TILLED) {
            if (!c.isWatered) {
                c.isWatered = true;
                if (c.ownerId === playerId) wateredCount++;
            }
        }
        return c;
    }));

    if (wateredCount > 0) {
        cycleStructuredLogs.push({ message: `🌧️ 降雨自动灌溉了 ${wateredCount} 块农田。`, severity: 'success' });
    }

    // --- 1. Worker Automation Phase ---
    const automationResult = WorkerSystem.runWorkerAutomation(tempGrid, newRes);
    let newGrid = automationResult.newGrid;
    newRes = automationResult.newResources;
    automationResult.logs.forEach(msg => cycleStructuredLogs.push({ message: msg, severity: 'normal' }));
    if (automationResult.effects.length > 0) {
        cycleEffects.push(...automationResult.effects);
    }
    
    if (automationResult.statsUpdate) {
        Object.entries(automationResult.statsUpdate).forEach(([key, val]) => {
            if (key === 'itemProduction') {
                const incoming = val as Record<string, number>;
                const current = cycleStats.itemProduction || {};
                Object.entries(incoming).forEach(([itemId, count]) => {
                    current[itemId] = (current[itemId] || 0) + count;
                });
                cycleStats.itemProduction = current;
            } else {
                const k = key as keyof SeasonalStats;
                // @ts-ignore
                cycleStats[k] = (cycleStats[k] || 0) + (val as number);
            }
        });
    }

    // --- 2. Natural Growth & Construction Phase ---
    const fishingResult = FishingSystem.updateFishingCells(newGrid, currentWeather, currentSeason);
    newGrid = fishingResult.newGrid;
    fishingResult.logs.forEach(msg => cycleStructuredLogs.push({ message: msg, severity: 'normal' }));

    const prevStepGrid = newGrid.map(row => row.map(c => ({...c})));

    newGrid = newGrid.map((row, r) => row.map((cell, c) => {
        const isMine = cell.ownerId === playerId;
        const isUnowned = cell.ownerId === null;
        
        if (!isMine && !(isHost && isUnowned)) {
            return cell; 
        }

        if (cell.mergeData && !cell.mergeData.isMaster) {
            return cell;
        }

        let newCell = { ...cell };
        const bDef = BUILDINGS[newCell.type];
        
        // --- CONSTRUCTION LOGIC ---
        if (newCell.type === CellType.CONSTRUCTION && newCell.constructionData && newCell.workerId) {
            newCell.constructionData.currentProgress += 1;
            
            if (newCell.constructionData.currentProgress >= newCell.constructionData.totalDuration) {
                const targetType = newCell.constructionData.targetBuildingType;
                const targetDef = BUILDINGS[targetType];
                
                newCell.type = targetType;
                newCell.constructionData = undefined;
                
                cycleStats.buildingsConstructed = (cycleStats.buildingsConstructed || 0) + 1;

                if (targetDef.workerCapacity > 0) {
                    cycleStructuredLogs.push({ message: `${targetDef.name} 建造完成！工人自动转为运营。`, severity: 'success', cellId: newCell.id });
                } else {
                    const wIndex = newWorkers.findIndex(w => w.id === newCell.workerId);
                    if (wIndex !== -1) {
                        newWorkers[wIndex] = { ...newWorkers[wIndex], assignedCellId: null };
                    }
                    newCell.workerId = null; 
                    cycleStructuredLogs.push({ message: `${targetDef.name} 建造完成！工人已释放。`, severity: 'success', cellId: newCell.id });
                }

                const mergeSize = newCell.mergeData ? (newCell.mergeData.width * newCell.mergeData.height) : 1;
                if (targetDef.storageBonus) newRes.storageCapacity += targetDef.storageBonus * mergeSize;
                if (targetDef.type === CellType.HOUSE) newRes.maxPopulation += 2 * mergeSize;
                if (targetDef.type === CellType.CAMP) newRes.maxPopulation += 1;
                if (targetDef.type === CellType.FISHING_HUT) newCell.fishingData = FishingSystem.initializeFishingHut();

                return newCell;
            }
            return newCell;
        }

        let speedMultiplier = 1.0;
        if (newCell.zoneId && zones) {
            const zone = zones.find((z: any) => z.id === newCell.zoneId);
            if (zone) {
                if (zone.policy === ZonePolicy.AGRICULTURE_SUPPORT) {
                    if (bDef && bDef.category === BuildingCategory.FOOD) speedMultiplier += 0.2;
                }
            }
        }

        if (newCell.disasterType === DisasterType.PEST) return newCell; 
        
        // Crops
        if (newCell.type === CellType.FARM && newCell.item) {
            const itemDef = ITEMS[newCell.item];
            if (!itemDef.isAnimal) {
                if (newCell.isWatered && !newCell.readyToHarvest) {
                    const finalSpeed = Math.max(0, (newCell.fertility + ((newCell.fertilizerTurns || 0) > 0 ? 0.8 : 0)) * speedMultiplier);
                    newCell.growth = Math.min(100, newCell.growth + (100 / (itemDef.daysToGrow || 1)) * finalSpeed);
                    if (newCell.growth >= 100) {
                        newCell.readyToHarvest = true;
                        if (!cell.readyToHarvest) {
                            cycleStructuredLogs.push({ message: `${itemDef.name} (位于 ${newCell.id}) 已成熟。`, severity: 'success', cellId: newCell.id });
                        }
                    }
                }
            }
        }

        // Animals
        if (newCell.type === CellType.BARN && newCell.item) {
             const itemDef = ITEMS[newCell.item];
             if (itemDef.isAnimal || itemDef.category === ItemCategory.ANIMAL) {
                 const tags = itemDef.animalTags || [];

                 // --- TROUGH LOGIC: AUTO FEED ---
                 if (!newCell.fedToday && (newCell.troughAmount || 0) > 0) {
                     newCell.troughAmount = (newCell.troughAmount || 0) - 1;
                     newCell.fedToday = true;
                 }

                 // --- AGING LOGIC ---
                 if (newCell.animalState) {
                     newCell.animalState = {
                         ...newCell.animalState,
                         age: newCell.animalState.age + 1
                     };
                     if (newCell.animalState.age > newCell.animalState.maxAge) {
                         cycleStructuredLogs.push({ message: `${newCell.animalState.name || itemDef.name} 寿终正寝了。`, severity: 'warning', cellId: newCell.id });
                         newCell.item = undefined;
                         newCell.animalState = undefined;
                         return newCell; 
                     }
                 }

                 // --- DIRTY & MANURE LOGIC ---
                 let happinessChange = newCell.fedToday ? 5 : -10;
                 
                 let ignoreFilth = false;
                 tags.forEach(t => {
                     const def = ANIMAL_TAGS[t];
                     if (def && def.effects?.ignore_filth_penalty) ignoreFilth = true;
                 });

                 if (!ignoreFilth && (newCell.manureCount || 0) > 3) {
                     happinessChange -= 5;
                 }
                 
                 newCell.happiness = Math.max(0, Math.min(100, (newCell.happiness || 50) + happinessChange));
                 
                 if (newCell.fedToday) {
                     if (newCell.growth < 100) {
                         newCell.growth = Math.min(100, newCell.growth + (100 / (itemDef.daysToGrow || 1)) * speedMultiplier);
                     }
                     newCell.manureCount = Math.min(10, (newCell.manureCount || 0) + 1);
                     
                     // --- FORAGER LOGIC ---
                     let forageChance = 0;
                     let lootTable: string[] = [];
                     
                     tags.forEach(t => {
                         const def = ANIMAL_TAGS[t];
                         if (def && def.effects?.forage_chance) {
                             forageChance = Math.max(forageChance, def.effects.forage_chance);
                             if (def.effects.forage_loot_table) {
                                 lootTable.push(...def.effects.forage_loot_table);
                             }
                         }
                     });

                     if (forageChance > 0 && Math.random() < forageChance) {
                         const items = lootTable.length > 0 ? lootTable : [ItemType.STONE, ItemType.WOOD, ItemType.FIBER];
                         const foundItem = items[Math.floor(Math.random() * items.length)];
                         const addRes = addToInventory(newRes, foundItem, 1);
                         if (addRes.success) {
                             newRes = addRes.newResources;
                             cycleEffects.push({
                                 id: `forage-${newCell.id}-${Date.now()}`,
                                 cellId: newCell.id,
                                 type: 'RESOURCE',
                                 content: `+1 ${ITEMS[foundItem].name}`,
                                 createdAt: Date.now()
                             });
                             if (!cycleStats.miningYield) cycleStats.miningYield = 0;
                             cycleStats.miningYield += 1;
                         }
                     }
                 }

                 // --- PRODUCTION LOGIC ---
                 if (newCell.growth >= 100 && newCell.fedToday && !newCell.productReady) {
                     let productionChance = newCell.happiness / 100;
                     const sameNeighbors = countSameNeighbors(prevStepGrid, c, r, newCell.item);

                     tags.forEach(t => {
                         const def = ANIMAL_TAGS[t];
                         if (def && def.effects) {
                             if (def.effects.neighbor_bonus_chance && sameNeighbors > 0) {
                                 productionChance += def.effects.neighbor_bonus_chance;
                             }
                             if (def.effects.solitary_bonus_chance && sameNeighbors === 0) {
                                 productionChance += def.effects.solitary_bonus_chance;
                             }
                         }
                     });

                     if (Math.random() < productionChance) {
                         newCell.productReady = true;
                         cycleStructuredLogs.push({ message: `${newCell.id} 的 ${itemDef.name} 产出了副产品。`, severity: 'normal', cellId: newCell.id });
                     }
                 }
                 newCell.fedToday = false;
             }
        }
        newCell.isWatered = false;
        
        if ((newCell.fertilizerTurns || 0) > 0) {
            newCell.fertilizerTurns = (newCell.fertilizerTurns || 0) - 1;
        }

        return newCell;
    }));

    // --- 3. Worker Consumption Phase ---
    const currentDay = environment ? environment.seasonDay + (environment.currentSeason === SeasonType.SUMMER ? 10 : environment.currentSeason === SeasonType.AUTUMN ? 20 : environment.currentSeason === SeasonType.WINTER ? 30 : 0) : 0; 
    
    const consumptionRes = WorkerSystem.processWorkerConsumption(newRes, newWorkers, currentDay, environment, newGrid);
    newRes = consumptionRes.newResources;
    newWorkers = consumptionRes.updatedWorkers; 
    cycleStructuredLogs.push(...consumptionRes.structuredLogs);
    
    // --- 4. Disaster Phase ---
    const disasterRes = EnvironmentSystem.applyDisasterEffects(newGrid);
    newGrid = disasterRes.newGrid;
    disasterRes.logs.forEach(msg => cycleStructuredLogs.push({ message: msg, severity: 'critical' }));

    // --- 5. Daily Summary ---
    const goldDelta = newRes.gold - currentResources.gold;
    const woodDelta = newRes.wood - currentResources.wood;
    if (goldDelta !== 0 || woodDelta !== 0) {
        cycleStructuredLogs.push({ 
            message: `日报: 资金变动 ${goldDelta >= 0 ? '+' : ''}${goldDelta}, 木材 ${woodDelta >= 0 ? '+' : ''}${woodDelta}。`,
            severity: 'normal'
        });
    }

    return { 
        newGrid, 
        newResources: newRes, 
        income, 
        structuredLogs: cycleStructuredLogs, 
        updatedWorkers: newWorkers, 
        effects: cycleEffects,
        statsUpdate: cycleStats
    };
};
