
import { CellData, ResourceState, EnvironmentState, WeatherType, SeasonType, CellType, SoilState, BuildingCategory, WorkerData, DisasterType, ZonePolicy, BiomeType, ItemType, EffectEvent, SeasonalStats } from '../../types';
import { BUILDINGS } from '../../data/gameData';
import { ITEMS } from '../../data/items';
import * as WorkerSystem from '../workerSystem';
import * as EnvironmentSystem from '../environmentSystem';
import * as FishingSystem from '../fishingSystem';
import { StructuredLog } from '../workers/workerSimulation';

const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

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

    newGrid = newGrid.map(row => row.map(cell => {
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
        const mergeSize = newCell.mergeData ? (newCell.mergeData.width * newCell.mergeData.height) : 1;
        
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
                    if (newCell.growth >= 100) newCell.readyToHarvest = true;
                }
            }
        }

        // Animals
        if (newCell.type === CellType.BARN && newCell.item) {
             const itemDef = ITEMS[newCell.item];
             if (itemDef.isAnimal) {
                 // --- AGING LOGIC ---
                 if (newCell.animalState) {
                     newCell.animalState = {
                         ...newCell.animalState,
                         age: newCell.animalState.age + 1
                     };
                     
                     // Death Check (Only natural death for now, returns carcass not impl yet, just vanish or warn)
                     if (newCell.animalState.age > newCell.animalState.maxAge) {
                         // Simple Death: Remove animal, leave generic Meat? Or just empty.
                         // Phase 1: Notify death and clear slot.
                         cycleStructuredLogs.push({ message: `${newCell.animalState.name || itemDef.name} 寿终正寝了。`, severity: 'warning', cellId: newCell.id });
                         newCell.item = undefined;
                         newCell.animalState = undefined;
                         return newCell; // Exit processing for this cell
                     }
                 }

                 newCell.happiness = Math.max(0, Math.min(100, (newCell.happiness || 50) + (newCell.fedToday ? 5 : -10)));
                 
                 if (newCell.fedToday) {
                     if (newCell.growth < 100) {
                         newCell.growth = Math.min(100, newCell.growth + (100 / (itemDef.daysToGrow || 1)) * speedMultiplier);
                     }
                     newCell.manureCount = Math.min(10, (newCell.manureCount || 0) + 1);
                 }

                 if (newCell.growth >= 100 && newCell.fedToday && !newCell.productReady) {
                     if (Math.random() < (newCell.happiness / 100)) {
                         newCell.productReady = true;
                         // Count logic moved to harvest actions, just flag readiness here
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
