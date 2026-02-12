
import { CellData, ResourceState, EnvironmentState, WeatherType, SeasonType, CellType, SoilState, BuildingCategory, WorkerData, DisasterType, ZonePolicy, BiomeType, ItemType, EffectEvent, SeasonalStats, ItemCategory } from '../../types';
import { BUILDINGS, TERRAINS } from '../../data/gameData';
import { ITEMS } from '../../data/items';
import { ANIMAL_TAGS } from '../../data/animalTags';
import * as WorkerSystem from '../workerSystem';
import * as EnvironmentSystem from '../environmentSystem';
import { calculateTemperature } from '../environmentSystem';
import * as FishingSystem from '../fishingSystem';
import { StructuredLog } from '../workers/workerSimulation';
import { addToInventory } from '../actions/utils';
import { calculateWorkerSalary } from '../workers/utils'; 
import { calculateCombatStats } from '../rpg/rpgSystem'; // For attribute access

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
    
    const cycleStats: Partial<SeasonalStats> = {
        buildingsConstructed: 0,
        tier1Crops: 0,
        tier2Crops: 0,
        tier3Crops: 0,
        itemProduction: {}
    };

    const currentWeather = environment ? environment.currentWeather : WeatherType.SUNNY;
    const currentSeason = environment ? environment.currentSeason : SeasonType.SPRING;
    // UPDATED: Pass modifier for daily fluctuation
    const baseAmbientTemp = environment ? calculateTemperature(currentSeason, currentWeather, environment.weatherTempModifier) : 20;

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

    // --- NEW: Salary Deduction Phase ---
    let totalSalary = 0;
    
    workers.forEach(w => {
        if (w.status !== 'HOSPITALIZED' && w.status !== 'SICK') {
            totalSalary += calculateWorkerSalary(w);
        }
    });

    if (totalSalary > 0) {
        if (newRes.gold >= totalSalary) {
            newRes.gold -= totalSalary;
            cycleStats.tradeExpense = (cycleStats.tradeExpense || 0) + totalSalary;
            cycleStructuredLogs.push({ message: `支付了员工薪水: $${totalSalary}`, severity: 'normal' });
            workers.forEach(w => {
                if (w.status === 'UNPAID') w.status = 'ACTIVE';
            });
        } else {
            cycleStructuredLogs.push({ message: `资金不足 (需 $${totalSalary})！无法支付薪水。员工罢工。`, severity: 'critical' });
            workers.forEach(w => {
                w.status = 'UNPAID';
                w.mood = Math.max(0, w.mood - 20); 
            });
        }
    }

    // --- 1. Worker Automation Phase ---
    const automationResult = WorkerSystem.runWorkerAutomation(tempGrid, newRes, workers, environment);
    let newGrid = automationResult.newGrid;
    newRes = automationResult.newResources;
    let newWorkers = automationResult.newWorkers; 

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
                // @ts-ignore
                cycleStats[key] = (cycleStats[key] || 0) + (val as number);
            }
        });
    }

    // --- 2. Natural Growth & Construction Phase ---
    const fishingResult = FishingSystem.updateFishingCells(newGrid, currentWeather, currentSeason, environment?.weatherTempModifier);
    newGrid = fishingResult.newGrid;
    fishingResult.logs.forEach(msg => cycleStructuredLogs.push({ message: msg, severity: 'normal' }));

    const prevStepGrid = newGrid.map(row => row.map(c => ({...c})));
    const demolishedMerges: CellData[] = [];

    newGrid = newGrid.map((row, r) => row.map((cell, c) => {
        const isMine = cell.ownerId === playerId;
        const isUnowned = cell.ownerId === null;
        
        // --- LOCAL TEMP CALCULATION ---
        const terrainMod = TERRAINS[cell.terrain]?.baseTemperature || 0;
        const localTemp = baseAmbientTemp + terrainMod;
        
        // Update cell temp status (for UI)
        cell.temperature = localTemp;

        if (!isMine && !(isHost && isUnowned)) {
            return cell; 
        }

        if (cell.mergeData && !cell.mergeData.isMaster) {
            return cell;
        }

        let newCell = { ...cell };
        const bDef = BUILDINGS[newCell.type];
        
        // --- CONSTRUCTION LOGIC ---
        if (newCell.type === CellType.CONSTRUCTION && newCell.constructionData) {
            const assignedWorkers = newWorkers.filter(w => w.assignedCellId === newCell.id);
            
            if (newCell.constructionData.currentProgress >= newCell.constructionData.totalDuration) {
                const data = newCell.constructionData;
                
                if (data.mode === 'DEMOLISH') {
                    // Finalize Demolish
                    newCell.type = CellType.EMPTY;
                    newCell.constructionData = undefined;
                    newCell.workerId = null;
                    newCell.workerIds = []; // Clear all
                    newCell.level = 1;
                    newCell.item = undefined;
                    newCell.processingData = undefined;
                    newCell.animalState = undefined;
                    
                    if (newCell.mergeData && newCell.mergeData.isMaster) {
                        demolishedMerges.push({ ...newCell });
                        newCell.mergeData = undefined;
                    }

                    cycleStructuredLogs.push({ message: `拆除工程结束。地块已清空。`, severity: 'normal', cellId: newCell.id });
                } 
                else if (data.mode === 'UPGRADE') {
                    newCell.type = data.targetBuildingType;
                    newCell.level = (newCell.level || 1) + 1;
                    newCell.constructionData = undefined;
                    newCell.isPaused = false;
                    
                    const upgradedDef = BUILDINGS[newCell.type];
                    cycleStructuredLogs.push({ message: `${upgradedDef?.name || '建筑'} 升级完成 (Lv.${newCell.level})！`, severity: 'success', cellId: newCell.id });
                    
                    if (upgradedDef?.popCapBonus) newRes.maxPopulation += upgradedDef.popCapBonus;
                    if (upgradedDef?.storageBonus) newRes.storageCapacity += upgradedDef.storageBonus;
                    if (upgradedDef?.type === CellType.BARN) newCell.troughCapacity = (newCell.troughCapacity || 20) + 20;
                } 
                else {
                    const targetType = data.targetBuildingType;
                    const targetDef = BUILDINGS[targetType];
                    newCell.type = targetType;
                    newCell.constructionData = undefined;
                    
                    if (data.mode === 'BUILD') cycleStats.buildingsConstructed = (cycleStats.buildingsConstructed || 0) + 1;
                    
                    cycleStructuredLogs.push({ message: `${targetDef.name} ${data.mode === 'RELOCATE' ? '搬迁' : '建造'}完成！`, severity: 'success', cellId: newCell.id });

                    if (targetDef.storageBonus) newRes.storageCapacity += targetDef.storageBonus;
                    if (targetDef.popCapBonus) newRes.maxPopulation += targetDef.popCapBonus;
                    
                    if (targetDef.type === CellType.FISHING_HUT && !newCell.fishingData) {
                        newCell.fishingData = FishingSystem.initializeFishingHut();
                    }
                    
                    // Cleanup workers if capacity is 0 (e.g. Camp/Well if no slots)
                    if (targetDef.workerCapacity === 0) {
                        assignedWorkers.forEach(w => {
                            const wIndex = newWorkers.findIndex(nw => nw.id === w.id);
                            if (wIndex !== -1) {
                                newWorkers[wIndex] = { ...newWorkers[wIndex], assignedCellId: null };
                            }
                        });
                        newCell.workerId = null;
                        newCell.workerIds = [];
                    }
                }
                return newCell;
            }
            return newCell;
        }

        // --- B. PROCESSING (Crafting/Slaughtering/Cooking) ---
        if (newCell.processingData && newCell.processingData.isWorking) {
            const proc = newCell.processingData;
            
            // Find ALL assigned workers
            const assignedWorkers = newWorkers.filter(w => w.assignedCellId === newCell.id);
            
            // Base Speed Calculation
            let totalSpeed = 0;
            
            // 1. Worker Contributions
            assignedWorkers.forEach(worker => {
                if (worker.status !== 'HOSPITALIZED' && worker.status !== 'UNPAID') {
                    // Base 20 points per day per worker
                    let workerSpeed = 20; 
                    
                    // Attribute Bonus
                    if (worker.rpg) {
                        const stats = calculateCombatStats(worker.rpg);
                        const isPrecision = newCell.type === CellType.KITCHEN;
                        const attrVal = isPrecision ? stats.attributes.dex : stats.attributes.str;
                        workerSpeed += (attrVal * 2);
                    }
                    totalSpeed += workerSpeed;
                }
            });

            // 2. Automated Buildings (0 capacity)
            if (bDef.workerCapacity === 0) {
                totalSpeed += 10;
            }

            // 3. Collaboration Bonus (Synergy)
            if (assignedWorkers.length > 1) {
                totalSpeed = Math.floor(totalSpeed * 1.1); // +10% synergy
            }

            // 4. Building Level Bonus (+10 per extra level)
            if (newCell.level > 1) {
                totalSpeed += (newCell.level - 1) * 10;
            }

            proc.currentProgress += totalSpeed;

            if (proc.currentProgress >= proc.maxProgress) {
                newCell.processingData = { ...proc, isWorking: false };
                newCell.productReady = true; 
                newCell.productCount = 1;
                
                const itemDef = proc.outputItem ? ITEMS[proc.outputItem] : null;
                const outputName = itemDef ? itemDef.name : (proc.recipeId === 'SLAUGHTER' ? '屠宰完成' : "产物");
                
                cycleStructuredLogs.push({ 
                    message: `${bDef.name} 完成了: ${outputName} (参与人数: ${assignedWorkers.length})`, 
                    severity: 'success', 
                    cellId: newCell.id 
                });
            }
            return newCell;
        }

        // --- C. Standard Production (Crops/Animals) ---
        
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
                    
                    // --- TEMP CHECK (Using new Local Temp) ---
                    let tempMult = 1.0;
                    if (itemDef.tempConfig) {
                        const { optimal, tolerance } = itemDef.tempConfig;
                        if (localTemp >= optimal[0] && localTemp <= optimal[1]) {
                             tempMult = 1.0; // Perfect
                        } else if (localTemp >= tolerance[0] && localTemp <= tolerance[1]) {
                             tempMult = 0.5; // Stressed
                        } else {
                             tempMult = 0.0; // Stop
                             newCell.witheringCount = (newCell.witheringCount || 0) + 1;
                             if (newCell.witheringCount >= 3) {
                                 cycleStructuredLogs.push({ message: `${itemDef.name} 因温度不适而枯萎了。`, severity: 'warning', cellId: newCell.id });
                             }
                        }
                    }

                    // Base = Fertility + Fertilizer. Weather/Season modifiers removed from Base (using temp instead)
                    const baseGrowth = newCell.fertility + ((newCell.fertilizerTurns || 0) > 0 ? 0.8 : 0);
                    
                    const finalSpeed = Math.max(0, baseGrowth * speedMultiplier * tempMult);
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
                 if (newCell.growth >= 100 && newCell.fedToday && !newCell.productReady && !newCell.processingData?.isWorking) {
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

    // --- Cleanup Demolished Merges ---
    demolishedMerges.forEach(m => {
        if (!m.mergeData) return;
        const { width, height } = m.mergeData;
        const startX = m.x;
        const startY = m.y;
        
        for (let dy = 0; dy < height; dy++) {
            for (let dx = 0; dx < width; dx++) {
                if (dx === 0 && dy === 0) continue; // Skip master (already reset in loop)
                const ty = startY + dy;
                const tx = startX + dx;
                if (newGrid[ty] && newGrid[ty][tx]) {
                    newGrid[ty][tx] = {
                        ...newGrid[ty][tx],
                        type: CellType.EMPTY,
                        mergeData: undefined,
                        workerId: null,
                        workerIds: [],
                        residentIds: [],
                        item: undefined
                    };
                }
            }
        }
    });

    // --- 3. Worker Consumption Phase ---
    const currentDay = environment ? environment.seasonDay + (environment.currentSeason === SeasonType.SUMMER ? 10 : environment.currentSeason === SeasonType.AUTUMN ? 20 : environment.currentSeason === SeasonType.WINTER ? 30 : 0) : 0; 
    
    // Pass the potentially updated workers to consumption logic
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
