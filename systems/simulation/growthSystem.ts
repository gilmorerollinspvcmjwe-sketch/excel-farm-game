
import { CellData, ResourceState, EnvironmentState, WeatherType, SeasonType, CellType, SoilState, BuildingCategory, WorkerData, DisasterType, ZonePolicy, BiomeType, ItemType, EffectEvent, SeasonalStats, ItemCategory, GamePhase, AIProvider, MapOverlay, ToolType, OutputSlot } from '../../types';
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
import { calculateCombatStats } from '../rpg/rpgSystem';
import { calculateLogistics } from '../logisticsSystem';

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

// Helper to push items to output slots (Max 10)
const pushToOutputSlots = (cell: CellData, item: ItemType, count: number) => {
    if (!cell.outputSlots) cell.outputSlots = [];
    
    // Try stack with existing slot of same item
    const existing = cell.outputSlots.find(s => s.item === item);
    if (existing) {
        existing.count += count;
    } else {
        // Create new slot if space available
        if (cell.outputSlots.length < 10) {
            cell.outputSlots.push({ item, count });
        } else {
            // Buffer full, discard (or could implement overflow logic)
        }
    }
    cell.productReady = true;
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
    
    // --- 0. LOGISTICS CALCULATION (Pre-Sim) ---
    const logisticsState = calculateLogistics({ 
        grid, 
        workers, 
        playerId, 
        resources: currentResources, 
        selectedCells: [], selectedTool: ToolType.CURSOR, selectedSeed: null, selectedBuilding: null, movingSourceId: null, mapConfig: {} as any, hasBase: true, day: 0, tickCount: 0, logs: [], resourceHistory: [], gamePhase: GamePhase.PLAYING, userEmail: null, unlockedTechs: [], candidates: [], lastTavernRefreshDay: 0, tavernManualRefreshCount: 0, interviewTarget: null, targetAssignmentCellId: null, quests: [], completedQuestIds: [], activeExpeditions: [], social: {} as any, merchant: null, cheatMode: {} as any, network: {} as any, activeMods: [], environment: environment || {} as any, clipboard: null, zones: [], activeEffects: [], hotbar: [], aiProvider: AIProvider.DEEPSEEK, overlayMode: MapOverlay.NONE, showReport: false, seasonalStartGold: 0, currentSeasonStats: {} as any, statsHistory: [], tutorial: {} as any
    });
    
    let newGrid = logisticsState.grid;
    let newRes = { ...currentResources, stamina: currentResources.maxStamina };
    
    const cycleStats: Partial<SeasonalStats> = {
        buildingsConstructed: 0, tier1Crops: 0, tier2Crops: 0, tier3Crops: 0, itemProduction: {}
    };

    const currentWeather = environment ? environment.currentWeather : WeatherType.SUNNY;
    const currentSeason = environment ? environment.currentSeason : SeasonType.SPRING;
    const baseAmbientTemp = environment ? calculateTemperature(currentSeason, currentWeather, environment.weatherTempModifier) : 20;

    // --- Weather Effects ---
    let wateredCount = 0;
    newGrid = newGrid.map(row => row.map(cell => {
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

    // --- Salary Deduction ---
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
    const automationResult = WorkerSystem.runWorkerAutomation(newGrid, newRes, workers, environment);
    newGrid = automationResult.newGrid;
    newRes = automationResult.newResources;
    let newWorkers = automationResult.newWorkers; 

    automationResult.logs.forEach(msg => cycleStructuredLogs.push({ message: msg, severity: 'normal' }));
    if (automationResult.effects.length > 0) cycleEffects.push(...automationResult.effects);
    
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

    // --- 2. Natural Growth & Production Phase ---
    const fishingResult = FishingSystem.updateFishingCells(newGrid, currentWeather, currentSeason, environment?.weatherTempModifier);
    newGrid = fishingResult.newGrid;
    fishingResult.logs.forEach(msg => cycleStructuredLogs.push({ message: msg, severity: 'normal' }));

    const prevStepGrid = newGrid.map(row => row.map(c => ({...c})));
    const demolishedMerges: CellData[] = [];

    newGrid = newGrid.map((row, r) => row.map((cell, c) => {
        const isMine = cell.ownerId === playerId;
        const isUnowned = cell.ownerId === null;
        
        // --- LOCAL TEMP & HEATING ---
        const terrainMod = TERRAINS[cell.terrain]?.baseTemperature || 0;
        let localTemp = baseAmbientTemp + terrainMod;
        const indoorTypes = [CellType.HOUSE, CellType.BARN, CellType.WORKSHOP, CellType.KITCHEN, CellType.TAVERN, CellType.CLINIC, CellType.SMITHY, CellType.TAILOR, CellType.CAMP, CellType.LUMBER_YARD];
        const isIndoor = indoorTypes.includes(cell.type as any);
        if (isIndoor) localTemp += 5;
        if (isIndoor && localTemp < 10 && (cell.fuelAmount || 0) > 0) {
            cell.fuelAmount = Math.max(0, (cell.fuelAmount || 0) - 1);
            localTemp += 15;
        }
        cell.temperature = localTemp;

        if (!isMine && !(isHost && isUnowned)) return cell; 
        if (cell.mergeData && !cell.mergeData.isMaster) return cell;

        let newCell = { ...cell };
        const bDef = BUILDINGS[newCell.type];

        // --- LOGISTICS EFFICIENCY ---
        let logisticsEff = 1.0;
        if (bDef && (bDef.category === 'FOOD' || bDef.category === 'INDUSTRY' || bDef.category === 'RESOURCE')) {
            if (newCell.logistics?.hubId) {
                logisticsEff = newCell.logistics.efficiency;
            } else if (newCell.type !== CellType.CAMP) {
                logisticsEff = 0.2; 
            }
        }

        // --- CONSTRUCTION ---
        if (newCell.type === CellType.CONSTRUCTION && newCell.constructionData) {
            if (newCell.constructionData.currentProgress >= newCell.constructionData.totalDuration) {
                const data = newCell.constructionData;
                if (data.mode === 'DEMOLISH') {
                    newCell.type = CellType.EMPTY;
                    newCell.constructionData = undefined;
                    newCell.workerId = null;
                    newCell.workerIds = [];
                    newCell.level = 1;
                    newCell.item = undefined;
                    newCell.processingData = undefined;
                    newCell.animalState = undefined;
                    newCell.outputSlots = undefined; // Cleared
                    if (newCell.mergeData && newCell.mergeData.isMaster) {
                        demolishedMerges.push({ ...newCell });
                        newCell.mergeData = undefined;
                    }
                    cycleStructuredLogs.push({ message: `拆除工程结束。地块已清空。`, severity: 'normal', cellId: newCell.id });
                } else if (data.mode === 'UPGRADE') {
                    newCell.type = data.targetBuildingType;
                    newCell.level = (newCell.level || 1) + 1;
                    newCell.constructionData = undefined;
                    newCell.isPaused = false;
                    const upgradedDef = BUILDINGS[newCell.type];
                    cycleStructuredLogs.push({ message: `${upgradedDef?.name || '建筑'} 升级完成 (Lv.${newCell.level})！`, severity: 'success', cellId: newCell.id });
                    if (upgradedDef?.popCapBonus) newRes.maxPopulation += upgradedDef.popCapBonus;
                    if (upgradedDef?.storageBonus) newRes.storageCapacity += upgradedDef.storageBonus;
                    if (upgradedDef?.type === CellType.BARN) newCell.troughCapacity = (newCell.troughCapacity || 20) + 20;
                } else {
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
                    if (targetDef.workerCapacity === 0) {
                        const assignedWorkers = newWorkers.filter(w => w.assignedCellId === newCell.id);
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

        // --- PROCESSING (CRAFTING) ---
        if (newCell.processingData && newCell.processingData.isWorking) {
            // Check blockage - If outputSlots is full (10 items), stop
            if ((newCell.outputSlots?.length || 0) >= 10) return newCell; 

            const proc = newCell.processingData;
            const assignedWorkers = newWorkers.filter(w => w.assignedCellId === newCell.id);
            
            let totalSpeed = 0;
            assignedWorkers.forEach(worker => {
                if (worker.status !== 'HOSPITALIZED' && worker.status !== 'UNPAID') {
                    let workerSpeed = 20; 
                    if (worker.rpg) {
                        const stats = calculateCombatStats(worker.rpg);
                        const isPrecision = newCell.type === CellType.KITCHEN;
                        const attrVal = isPrecision ? stats.attributes.dex : stats.attributes.str;
                        workerSpeed += (attrVal * 2);
                    }
                    totalSpeed += workerSpeed;
                }
            });

            if (bDef.workerCapacity === 0) totalSpeed += 10;
            if (assignedWorkers.length > 1) totalSpeed = Math.floor(totalSpeed * 1.1);
            if (newCell.level > 1) totalSpeed += (newCell.level - 1) * 10;

            totalSpeed *= logisticsEff;
            proc.currentProgress += totalSpeed;

            if (proc.currentProgress >= proc.maxProgress) {
                newCell.processingData = { ...proc, isWorking: false };
                
                // Add to multi-slot output
                pushToOutputSlots(newCell, proc.outputItem, 1);
                
                const itemDef = ITEMS[proc.outputItem];
                const outputName = itemDef ? itemDef.name : (proc.recipeId === 'SLAUGHTER' ? '屠宰产物' : "产物");
                cycleStructuredLogs.push({ 
                    message: `${bDef.name} 完成了: ${outputName} (物流效率: ${(logisticsEff*100).toFixed(0)}%)`, 
                    severity: 'success', 
                    cellId: newCell.id 
                });
            }
            return newCell;
        }

        // --- CROP GROWTH ---
        let speedMultiplier = 1.0 * logisticsEff;
        if (newCell.zoneId && zones) {
            const zone = zones.find((z: any) => z.id === newCell.zoneId);
            if (zone && zone.policy === ZonePolicy.AGRICULTURE_SUPPORT && bDef && bDef.category === BuildingCategory.FOOD) {
                speedMultiplier += 0.2;
            }
        }
        
        if (newCell.type === CellType.FARM && newCell.item) {
             const itemDef = ITEMS[newCell.item];
             if (!itemDef.isAnimal) {
                if (newCell.isWatered && !newCell.readyToHarvest) {
                    let tempMult = 1.0;
                    if (itemDef.tempConfig) {
                        const { optimal, tolerance } = itemDef.tempConfig;
                        if (localTemp >= optimal[0] && localTemp <= optimal[1]) tempMult = 1.0;
                        else if (localTemp >= tolerance[0] && localTemp <= tolerance[1]) tempMult = 0.5;
                        else {
                             tempMult = 0.0;
                             newCell.witheringCount = (newCell.witheringCount || 0) + 1;
                             if (newCell.witheringCount >= 3) cycleStructuredLogs.push({ message: `${itemDef.name} 因温度不适而枯萎了。`, severity: 'warning', cellId: newCell.id });
                        }
                    }
                    const baseGrowth = newCell.fertility + ((newCell.fertilizerTurns || 0) > 0 ? 0.8 : 0);
                    const finalSpeed = Math.max(0, baseGrowth * speedMultiplier * tempMult);
                    newCell.growth = Math.min(100, newCell.growth + (100 / (itemDef.daysToGrow || 1)) * finalSpeed);
                    
                    if (newCell.growth >= 100) {
                        newCell.readyToHarvest = true;
                        if (!cell.readyToHarvest) cycleStructuredLogs.push({ message: `${itemDef.name} (位于 ${newCell.id}) 已成熟。`, severity: 'success', cellId: newCell.id });
                    }
                }
             }
        }

        // --- ANIMAL GROWTH & PRODUCTION REFACTOR ---
        if (newCell.type === CellType.BARN && newCell.item) {
             const itemDef = ITEMS[newCell.item];
             if (itemDef.isAnimal) {
                 const tags = itemDef.animalTags || [];
                 const daysToGrow = itemDef.daysToGrow || 5;
                 
                 // 1. Eat Feed
                 const feedNeeded = itemDef.feedConsumption || 1;
                 const troughAmount = newCell.troughAmount || 0;
                 
                 if (!newCell.fedToday && troughAmount >= feedNeeded) {
                     newCell.troughAmount = troughAmount - feedNeeded;
                     newCell.fedToday = true;
                 }
                 
                 // 2. Age & Lifespan
                 if (newCell.animalState) {
                     newCell.animalState.age += 1;
                     if (newCell.animalState.age > newCell.animalState.maxAge) {
                         cycleStructuredLogs.push({ message: `${newCell.animalState.name || itemDef.name} 寿终正寝了。`, severity: 'warning', cellId: newCell.id });
                         // Cleanup
                         newCell.item = undefined;
                         newCell.animalState = undefined;
                         newCell.outputSlots = undefined;
                         return newCell; 
                     }
                 }
                 
                 // 3. Happiness Logic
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
                 
                 // 4. Dual-Mode Progress Bar
                 const isAdult = newCell.animalState ? newCell.animalState.age >= daysToGrow : false;
                 
                 if (!isAdult) {
                     // MODE A: Growing Up
                     // Progress is strictly percentage of age vs required days
                     if (newCell.animalState) {
                         newCell.growth = Math.min(100, (newCell.animalState.age / daysToGrow) * 100);
                     }
                     // Manure accumulates if fed
                     if (newCell.fedToday) {
                         newCell.manureCount = Math.min(10, (newCell.manureCount || 0) + 1);
                     }
                 } else {
                     // MODE B: Adult Production
                     // Force reset growth to 0 on the exact day it becomes adult to start production cycle fresh
                     if (newCell.animalState && newCell.animalState.age === daysToGrow) {
                         newCell.growth = 0;
                     }
                     
                     // Production Progress
                     // Only grows if fed. Speed depends on Happiness.
                     // Standard cycle: 1 day at 100 happiness.
                     if (newCell.fedToday && !newCell.processingData?.isWorking && (newCell.outputSlots?.length || 0) < 10) {
                         const speed = (newCell.happiness || 50); // Direct add
                         newCell.growth = Math.min(100, newCell.growth + speed);
                         
                         // Check for Completion
                         if (newCell.growth >= 100) {
                             // Roll for Drops (Deterministic Moment)
                             const mergeSize = newCell.mergeData ? newCell.mergeData.width * newCell.mergeData.height : 1;
                             let producedAny = false;

                             // FIX: Multi-Drop Logic
                             // Prioritize DAILY mode from lootTable.
                             if (itemDef.lootTable) {
                                 const dailyDrops = itemDef.lootTable.filter(r => r.mode === 'DAILY');
                                 // Roll for EACH item in table
                                 for (const drop of dailyDrops) {
                                     if (Math.random() <= drop.chance) {
                                         const qty = Math.floor(getRandomInt(drop.min, drop.max) * mergeSize);
                                         if (qty > 0) {
                                             pushToOutputSlots(newCell, drop.itemId, qty);
                                             producedAny = true;
                                             cycleStructuredLogs.push({ message: `${newCell.id} 的 ${itemDef.name} 产出了 ${ITEMS[drop.itemId].name} x${qty}。`, severity: 'normal', cellId: newCell.id });
                                         }
                                     }
                                 }
                             } 
                             // Fallback to legacy productItem if no lootTable logic hit
                             else if (itemDef.productItem) {
                                 const qty = (newCell.productCount || 1) * mergeSize;
                                 pushToOutputSlots(newCell, itemDef.productItem, qty);
                                 producedAny = true;
                             }

                             // Always reset growth to 0 to start next cycle, regardless of luck
                             // This prevents it from getting stuck at 100% if RNG fails all drops
                             newCell.growth = 0;
                             
                             if (!producedAny) {
                                 cycleStructuredLogs.push({ message: `${itemDef.name} 今天状态不好，没有产出。`, severity: 'normal', cellId: newCell.id });
                             }
                         }
                         
                         newCell.manureCount = Math.min(10, (newCell.manureCount || 0) + 1);
                     }
                 }

                 // Forager Logic (Unchanged)
                 let forageChance = 0;
                 let lootTable: string[] = [];
                 tags.forEach(t => {
                     const def = ANIMAL_TAGS[t];
                     if (def && def.effects?.forage_chance) {
                         forageChance = Math.max(forageChance, def.effects.forage_chance);
                         if (def.effects.forage_loot_table) lootTable.push(...def.effects.forage_loot_table);
                     }
                 });

                 if (forageChance > 0 && Math.random() < forageChance) {
                     const items = lootTable.length > 0 ? lootTable : [ItemType.STONE, ItemType.WOOD, ItemType.BERRY];
                     const foundItem = items[Math.floor(Math.random() * items.length)];
                     const addRes = addToInventory(newRes, foundItem, 1);
                     if (addRes.success) {
                         newRes = addRes.newResources;
                         cycleStructuredLogs.push({ message: `捡到了 ${ITEMS[foundItem]?.name || foundItem}。`, severity: 'normal', cellId: newCell.id });
                         cycleEffects.push({ id: `forage-${newCell.id}-${Date.now()}`, cellId: newCell.id, type: 'RESOURCE', content: `+1 ${ITEMS[foundItem]?.name}`, createdAt: Date.now() });
                     }
                 }

                 newCell.fedToday = false;
             }
        }
        
        newCell.isWatered = false;
        if ((newCell.fertilizerTurns || 0) > 0) newCell.fertilizerTurns = (newCell.fertilizerTurns || 0) - 1;

        return newCell;
    }));

    // Demolish Cleanup
    demolishedMerges.forEach(m => {
        if (!m.mergeData) return;
        const { width, height } = m.mergeData;
        for (let dy = 0; dy < height; dy++) {
            for (let dx = 0; dx < width; dx++) {
                if (dx === 0 && dy === 0) continue; 
                const ty = m.y + dy;
                const tx = m.x + dx;
                if (newGrid[ty] && newGrid[ty][tx]) {
                    newGrid[ty][tx] = { ...newGrid[ty][tx], type: CellType.EMPTY, mergeData: undefined, workerId: null, workerIds: [], residentIds: [], item: undefined, outputSlots: undefined };
                }
            }
        }
    });

    // --- 3. LOGISTICS TRANSPORT PHASE (End of Tick) ---
    newGrid = newGrid.map(row => row.map(cell => {
        if (!cell.outputSlots || cell.outputSlots.length === 0) return cell;
        
        let newCell = { ...cell, outputSlots: [...cell.outputSlots] }; // Copy array
        
        if (newCell.logistics && newCell.logistics.hubId) {
             const efficiency = newCell.logistics.efficiency; 
             const space = newRes.storageCapacity - newRes.storageUsed;
             
             // Iterate through slots and transport
             for (let i = 0; i < newCell.outputSlots.length; i++) {
                 const slot = newCell.outputSlots[i];
                 if (slot.count <= 0) continue;

                 const transportableByHub = Math.ceil(slot.count * efficiency);
                 const finalTransport = Math.min(transportableByHub, space); // Global space check logic is simplified here, ideally check per item
                 
                 if (finalTransport > 0) {
                     const res = addToInventory(newRes, slot.item, finalTransport);
                     if (res.success) {
                         newRes = res.newResources;
                         slot.count -= finalTransport;
                     }
                 }
                 
                 // Efficiency Loss Logic
                 if (efficiency < 1.0 && slot.count > 0) {
                     const stuck = slot.count - transportableByHub;
                     if (stuck > 0 && Math.random() < 0.5) {
                         const loss = Math.ceil(stuck * 0.5);
                         slot.count = Math.max(0, slot.count - loss);
                         cycleStructuredLogs.push({ message: `物流拥堵导致 ${loss} ${ITEMS[slot.item].name} 损耗。`, severity: 'warning', cellId: cell.id });
                     }
                 }
             }

             // Cleanup empty slots
             newCell.outputSlots = newCell.outputSlots.filter(s => s.count > 0);

             if (newCell.outputSlots.length === 0) {
                 newCell.productReady = false; 
             }
        } else if (cell.type !== CellType.CAMP) {
            // Disconnected Decay
            if (Math.random() < 0.1 && newCell.outputSlots.length > 0) {
                // Decay first slot
                newCell.outputSlots[0].count = Math.max(0, newCell.outputSlots[0].count - 1);
                cycleStructuredLogs.push({ message: `因物流中断，部分产物腐烂了。`, severity: 'warning', cellId: cell.id });
                newCell.outputSlots = newCell.outputSlots.filter(s => s.count > 0);
            }
        }

        return newCell;
    }));

    // --- 4. Worker Consumption Phase ---
    const currentDay = environment ? environment.seasonDay + (environment.currentSeason === SeasonType.SUMMER ? 10 : environment.currentSeason === SeasonType.AUTUMN ? 20 : environment.currentSeason === SeasonType.WINTER ? 30 : 0) : 0; 
    const consumptionRes = WorkerSystem.processWorkerConsumption(newRes, newWorkers, currentDay, environment, newGrid);
    newRes = consumptionRes.newResources;
    newWorkers = consumptionRes.updatedWorkers; 
    cycleStructuredLogs.push(...consumptionRes.structuredLogs);
    
    // --- 5. Disaster Phase ---
    const disasterRes = EnvironmentSystem.applyDisasterEffects(newGrid);
    newGrid = disasterRes.newGrid;
    disasterRes.logs.forEach(msg => cycleStructuredLogs.push({ message: msg, severity: 'critical' }));

    // --- Summary ---
    const goldDelta = newRes.gold - currentResources.gold;
    if (goldDelta !== 0) {
        cycleStructuredLogs.push({ message: `日报: 资金变动 ${goldDelta >= 0 ? '+' : ''}${goldDelta}。`, severity: 'normal' });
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
