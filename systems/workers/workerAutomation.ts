
import { CellData, ResourceState, CellType, ItemType, EffectEvent, ToolType, SoilState, SeasonalStats, WorkerData, DisasterType, TerrainType, ItemCategory, EnvironmentState, WeatherType } from '../../types';
import { ITEMS } from '../../data/items';
import { RECIPES } from '../../data/recipes';
import { PERSONALITY_DEFS } from '../../data/traits';
import { handleToolAction } from '../actions/toolHandler';
import { gainExperience, getActionXpReward } from '../rpg/levelingSystem';
import { getAdjustedStaminaCost, STAMINA_RESERVE_DEFAULT } from './utils';
import { calculateCombatStats } from '../rpg/rpgSystem';
import { consumeFromInventory } from '../actions/utils';
import * as FishingSystem from '../fishingSystem';
import * as AquacultureSystem from '../aquacultureSystem';

const STAMINA_ACTION_COSTS = {
    HOE: 3, SOW: 2, WATER: 2, FERTILIZE: 2, HARVEST: 3, 
    BAIT: 2, REEL: 4, 
    FEED: 2, PET: 2, CLEAN: 2, COLLECT: 3, 
    GATHER: 4, CLEAR_HAZARD: 6, FIRE: 5, PEST: 4, 
    SCOUT: 10, CONSTRUCT: 5, DEMOLISH: 8, PROCESS: 5,
    START_CRAFT: 5
};

const MAX_DAILY_ACTIONS = 6;

export const runWorkerAutomation = (
    grid: CellData[][], 
    resources: ResourceState, 
    workers: WorkerData[],
    environment?: EnvironmentState 
): { 
    newGrid: CellData[][], 
    newResources: ResourceState, 
    newWorkers: WorkerData[], 
    logs: string[], 
    effects: EffectEvent[], 
    statsUpdate: Partial<SeasonalStats> 
} => {
    let newGrid = grid.map(row => row.map(c => ({...c})));
    let newResources = { ...resources, inventory: {...resources.inventory} };
    let workerMap = new Map(workers.map(w => [w.id, w]));
    
    const logs: string[] = [];
    const effects: EffectEvent[] = [];
    const accumulatedStats: Partial<SeasonalStats> = { itemProduction: {} };

    const infraTasks: { x: number, y: number, id: string }[] = [];
    const constructionTasks: { x: number, y: number, id: string }[] = [];

    // Pre-scan for global tasks
    for(let r=0; r<newGrid.length; r++) {
        for(let c=0; c<newGrid[0].length; c++) {
            const cell = newGrid[r][c];
            if (cell.infrastructureTask) {
                cell.infrastructureTask.workerIds = []; // Reset visual workers
                if (cell.infrastructureTask.status !== 'PAUSED') {
                    infraTasks.push({ x: c, y: r, id: cell.id });
                }
            }
            if (cell.type === CellType.CONSTRUCTION && cell.constructionData) {
                constructionTasks.push({ x: c, y: r, id: cell.id });
            }
        }
    }

    const executeAction = (cell: CellData, worker: WorkerData, tool: ToolType, seed: ItemType | null, baseCost: number, xpType: any): { success: boolean, reason?: string, log?: string, updatedWorker?: WorkerData } => {
        const stats = calculateCombatStats(worker.rpg);
        const attr = (['GATHER', 'BUILD', 'DESTROY'].includes(tool)) ? stats.attributes.str : stats.attributes.dex;
        const mainHand = worker.rpg?.equipment?.mainHand;
        const efficiency = mainHand?.efficiency || 0.5; 
        let actualCost = getAdjustedStaminaCost(baseCost, attr, efficiency);

        if (worker.personality === 'CLOUDY_BOY' && environment?.currentWeather === WeatherType.CLOUDY) {
            actualCost = Math.ceil(actualCost * 0.7);
        }

        const pDef = PERSONALITY_DEFS[worker.personality];
        const threshold = pDef?.behaviorFlags?.staminaThreshold ?? STAMINA_RESERVE_DEFAULT;

        if (worker.stamina - actualCost < threshold) {
            if (pDef?.behaviorFlags?.slacker && worker.stamina > 5) {
                return { success: false, reason: "体力尚可但就是不想动了" };
            }
            return { success: false, reason: "体力不足" };
        }

        if (worker.status === 'HOSPITALIZED') return { success: false, reason: "状态不佳" };
        if (worker.status === 'SICK' && worker.personality !== 'RELIABLE') return { success: false, reason: "因病告假" };
        if (worker.satiety <= 0) return { success: false, reason: "极度饥饿" };

        // Resource Checks
        if (tool === ToolType.SEED && seed && (newResources.inventory[seed] || 0) <= 0) return { success: false, reason: `缺少${ITEMS[seed]?.name || seed}` };
        if (tool === ToolType.WATER && (newResources.inventory[ItemType.WATER] || 0) <= 0) return { success: false, reason: "缺少淡水" };
        if (tool === ToolType.FERTILIZE && (newResources.inventory[ItemType.FERTILIZER] || 0) <= 0) return { success: false, reason: "缺少化肥" };
        if (tool === ToolType.FEED && (newResources.inventory[ItemType.FEED] || 0) <= 0) return { success: false, reason: "缺少饲料" };
        if ([ToolType.GATHER, ToolType.HARVEST].includes(tool) && newResources.storageUsed >= newResources.storageCapacity) return { success: false, reason: "仓库已满" };

        const res = handleToolAction(cell, tool, seed, newResources, { ignoreStamina: true, workerTraits: worker.traits });

        if (res.success) {
            // Update Grid
            newGrid[cell.y][cell.x] = res.newCell;
            if (res.extraCells) {
                res.extraCells.forEach(ex => {
                    if (newGrid[ex.y] && newGrid[ex.y][ex.x]) {
                        const originalId = newGrid[ex.y][ex.x].id;
                        newGrid[ex.y][ex.x] = { ...newGrid[ex.y][ex.x], ...ex, id: originalId };
                    }
                });
            }

            // Update Resources
            newResources = res.newResources;
            
            // Side Effects
            if (res.effects) effects.push(...res.effects);
            if (res.statsUpdate) {
                Object.entries(res.statsUpdate).forEach(([k, v]) => {
                    if (k === 'itemProduction') {
                        const inc = v as Record<string, number>;
                        const cur = accumulatedStats.itemProduction || {};
                        Object.entries(inc).forEach(([id, ct]) => cur[id] = (cur[id] || 0) + ct);
                        accumulatedStats.itemProduction = cur;
                    } else {
                        // @ts-ignore
                        accumulatedStats[k] = (accumulatedStats[k] || 0) + (v as number);
                    }
                });
            }

            // Update Worker (Stamina & XP)
            const wCopy = { ...worker, stamina: worker.stamina - actualCost };
            const xpAmount = getActionXpReward(xpType);
            const { newWorker, leveledUp } = gainExperience(wCopy, xpAmount);
            
            workerMap.set(newWorker.id, newWorker);
            if (leveledUp) logs.push(`🎉 ${newWorker.name} 升至 Lv.${newWorker.rpg.level}！`);

            return { success: true, log: res.actionLog, updatedWorker: newWorker };
        }
        return { success: false, reason: "条件不满足" };
    };

    const findCompatibleSeed = (terrain: TerrainType, inventory: Partial<Record<ItemType, number>>): ItemType | undefined => {
        return Object.keys(inventory).find(k => {
            const item = ITEMS[k as ItemType];
            if (!item || (inventory[k as ItemType] || 0) <= 0) return false;
            if (item.category !== ItemCategory.SEED || item.isAnimal) return false;
            if (item.plantConfig) return item.plantConfig.allowedTerrains.includes(terrain);
            return false;
        }) as ItemType | undefined;
    };

    // --- MAIN LOOP ---
    // Iterate over IDs to ensure we fetch fresh state from map in every iteration step if needed
    const workerIds = Array.from(workerMap.keys());
    
    for (const workerId of workerIds) {
        let worker = workerMap.get(workerId)!;

        // --- 1. IDLE WORKERS = GENERAL LABORERS ---
        if (!worker.assignedCellId && worker.status !== 'HOSPITALIZED' && worker.status !== 'UNPAID') {
            let worked = false;
            
            // Priority 1: Construction
            if (constructionTasks.length > 0) {
                 const taskIdx = Math.floor(Math.random() * constructionTasks.length);
                 const taskCoords = constructionTasks[taskIdx];
                 const targetCell = newGrid[taskCoords.y][taskCoords.x];
                 
                 // Re-verify validity
                 if (targetCell.type === CellType.CONSTRUCTION && targetCell.constructionData) {
                     const mode = targetCell.constructionData?.mode;
                     const cost = mode === 'DEMOLISH' ? STAMINA_ACTION_COSTS.DEMOLISH : STAMINA_ACTION_COSTS.CONSTRUCT;
                     const res = executeAction(targetCell, worker, ToolType.BUILD, null, cost, 'BUILD');
                     
                     if (res.success) {
                         worked = true;
                         // BUG FIX: Update local worker ref
                         if (res.updatedWorker) worker = res.updatedWorker;
                         
                         // If finished, remove from tasks
                         const updatedCell = newGrid[taskCoords.y][taskCoords.x];
                         if (updatedCell.type !== CellType.CONSTRUCTION) {
                             constructionTasks.splice(taskIdx, 1);
                         }
                     }
                 } else {
                     // Invalid task (completed by someone else), remove it
                     constructionTasks.splice(taskIdx, 1);
                 }
            }

            // Priority 2: Infrastructure
            if (!worked && infraTasks.length > 0) {
                const taskIdx = Math.floor(Math.random() * infraTasks.length);
                const coords = infraTasks[taskIdx];
                const targetCell = newGrid[coords.y][coords.x];
                
                if (targetCell.infrastructureTask && targetCell.infrastructureTask.progress < targetCell.infrastructureTask.totalWork) {
                    const res = executeAction(targetCell, worker, ToolType.BUILD, null, STAMINA_ACTION_COSTS.CONSTRUCT, 'BUILD');
                    if (res.success) {
                        worked = true;
                        // BUG FIX: Update local worker ref
                        if (res.updatedWorker) worker = res.updatedWorker;
                        
                        const updatedCell = newGrid[coords.y][coords.x];
                        if (updatedCell.infrastructureTask) {
                            updatedCell.infrastructureTask.workerIds = [...(updatedCell.infrastructureTask.workerIds || []), worker.id];
                        } else {
                            // Finished
                            infraTasks.splice(taskIdx, 1);
                        }
                    }
                } else {
                    // Already done or invalid
                    infraTasks.splice(taskIdx, 1);
                }
            }
            continue; 
        }
        
        // --- 2. ASSIGNED WORKERS ---
        let initialCell = null;
        let cellCoords = { x: -1, y: -1 };
        
        // Find assigned cell
        for(let r=0; r<newGrid.length; r++) {
            const found = newGrid[r].find(c => c.id === worker.assignedCellId);
            if(found) {
                initialCell = found;
                cellCoords = { x: found.x, y: found.y };
                break;
            }
        }

        // Handle Merged Building Redirection (Slave -> Master)
        if (initialCell && initialCell.mergeData && !initialCell.mergeData.isMaster && initialCell.mergeData.masterId) {
            const masterId = initialCell.mergeData.masterId;
            for(let r=0; r<newGrid.length; r++) {
                const foundMaster = newGrid[r].find(c => c.id === masterId);
                if(foundMaster) {
                    initialCell = foundMaster;
                    cellCoords = { x: foundMaster.x, y: foundMaster.y };
                    // Auto-fix assignment for next tick correctness
                    worker.assignedCellId = masterId; 
                    break;
                }
            }
        }
        
        if (!initialCell) continue;

        let workdayOver = false;
        let actionsPerformed = 0;
        const startStamina = worker.stamina;
        const journal: string[] = []; 

        if (worker.personality === 'REBEL' && Math.random() < 0.2) {
            logs.push(`[${worker.name}] 拒绝工作：今天心情不好，不想干活 (刺头)。`);
            continue; 
        }

        // --- DAILY ACTION LOOP ---
        while (!workdayOver && actionsPerformed < MAX_DAILY_ACTIONS) {
            // BUG FIX: Refresh currentCell from newGrid in every iteration loop
            const currentCell = newGrid[cellCoords.y][cellCoords.x];
            let actionTaken = false;
            let attemptDescription = "";
            let res: { success: boolean; reason?: string | undefined; log?: string | undefined; updatedWorker?: WorkerData } = { success: false };

            // 1. Disaster
            if (currentCell.disasterType === DisasterType.FIRE) {
                attemptDescription = "尝试扑灭火灾";
                res = executeAction(currentCell, worker, ToolType.WATER, null, STAMINA_ACTION_COSTS.FIRE, 'INTERACT');
                if (res.success) { actionTaken = true; journal.push("扑灭火灾"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
            } else if (currentCell.disasterType === DisasterType.PEST) {
                attemptDescription = "尝试清除害虫";
                res = executeAction(currentCell, worker, ToolType.DESTROY, null, STAMINA_ACTION_COSTS.PEST, 'INTERACT');
                if (res.success) { actionTaken = true; journal.push("清除害虫"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
            }
            
            // 2. Construction
            else if (currentCell.type === CellType.CONSTRUCTION || currentCell.constructionData) {
                attemptDescription = "推进工程进度";
                const mode = currentCell.constructionData?.mode || 'BUILD';
                const modeName = mode === 'DEMOLISH' ? '拆除' : (mode === 'UPGRADE' ? '升级' : '建造');
                const cost = mode === 'DEMOLISH' ? STAMINA_ACTION_COSTS.DEMOLISH : STAMINA_ACTION_COSTS.CONSTRUCT;
                res = executeAction(currentCell, worker, ToolType.BUILD, null, cost, 'BUILD');
                if (res.success) { actionTaken = true; journal.push(`推进${modeName}`); } else { journal.push(`${attemptDescription}中止(${res.reason})`); workdayOver = true; }
            }
            
            // 3. Processing (Assist)
            else if (currentCell.processingData?.isWorking) {
                attemptDescription = "协助生产加工";
                const recipeId = currentCell.processingData.recipeId;
                const verb = recipeId === 'SLAUGHTER' ? '屠宰' : '制作';
                res = executeAction(currentCell, worker, ToolType.INTERACT, null, STAMINA_ACTION_COSTS.PROCESS, 'CRAFT');
                if (res.success) { actionTaken = true; journal.push(`协助${verb}`); } else { journal.push(`${attemptDescription}中止(${res.reason})`); workdayOver = true; }
            }
            
            // 4. Harvest
            else if (currentCell.readyToHarvest || (FishingSystem.isFishingBuilding(currentCell.type) && currentCell.fishingData?.caughtItem) || currentCell.productReady || (currentCell.type === CellType.FARM && currentCell.witheringCount >= 3)) {
                attemptDescription = "尝试收获产出";
                const cost = FishingSystem.isFishingBuilding(currentCell.type) ? STAMINA_ACTION_COSTS.REEL : STAMINA_ACTION_COSTS.HARVEST;
                res = executeAction(currentCell, worker, ToolType.HARVEST, null, cost, 'GATHER');
                if (res.success) { actionTaken = true; journal.push(`收获了产出`); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
            }
            
            // 5. Barn
            else if (currentCell.type === CellType.BARN) {
                const isNormalState = !currentCell.processingData && !currentCell.productReady;
                if (currentCell.item && isNormalState) {
                    const needsFood = !currentCell.fedToday || (currentCell.troughAmount || 0) < 5;
                    const needsCleaning = (currentCell.manureCount || 0) > 0;
                    const needsPetting = !currentCell.interactedToday;

                    if (needsFood) {
                        attemptDescription = "尝试补充饲料";
                        res = executeAction(currentCell, worker, ToolType.FEED, null, STAMINA_ACTION_COSTS.FEED, 'INTERACT');
                        if (res.success) { actionTaken = true; journal.push("补充饲料"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); }
                    }
                    if (!actionTaken && needsCleaning) {
                        attemptDescription = "尝试清理粪便";
                        res = executeAction(currentCell, worker, ToolType.GATHER, null, STAMINA_ACTION_COSTS.CLEAN, 'INTERACT');
                        if (res.success) { actionTaken = true; journal.push("清理粪便"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); }
                    }
                    if (!actionTaken && needsPetting) {
                        attemptDescription = "尝试互动安抚";
                        res = executeAction(currentCell, worker, ToolType.INTERACT, null, STAMINA_ACTION_COSTS.PET, 'INTERACT');
                        if (res.success) { actionTaken = true; journal.push("互动安抚"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); }
                    }
                } else if (!currentCell.item) {
                     // Auto-Ranching
                     attemptDescription = "尝试补充幼崽";
                     const animalToRaise = Object.keys(newResources.inventory).find(k => {
                         const item = ITEMS[k];
                         return item && (item.category === ItemCategory.ANIMAL || item.isAnimal) && (newResources.inventory[k as ItemType] || 0) > 0;
                     }) as ItemType | undefined;

                     if (animalToRaise) {
                         res = executeAction(currentCell, worker, ToolType.SEED, animalToRaise, STAMINA_ACTION_COSTS.SOW, 'FARM');
                         if (res.success) { actionTaken = true; journal.push(`放置了${ITEMS[animalToRaise].name}`); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
                     } else {
                         journal.push("畜棚空闲但仓库没有幼崽"); 
                         workdayOver = true;
                     }
                }
            }
            
            // 6. Fishing Buildings (including new ones: Crab Trap, Fishing Net, Longline)
            else if (FishingSystem.isFishingBuilding(currentCell.type)) {
                 if (!currentCell.fishingData?.isFishing && !currentCell.fishingData?.caughtItem) {
                     const bait = currentCell.preferredSeed || findCompatibleSeed(currentCell.terrain, newResources.inventory);
                     if (bait) {
                         res = executeAction(currentCell, worker, ToolType.SEED, bait, STAMINA_ACTION_COSTS.BAIT, 'FARM');
                         if (res.success) { actionTaken = true; journal.push(`投放诱饵: ${ITEMS[bait].name}`); }
                     }
                 }
            }
            
            // 7. Aquaculture Buildings (Fish Pond, Fish Cage, Crab Tank)
            else if (AquacultureSystem.isAquacultureBuilding(currentCell.type)) {
                // 7.1 Harvest if ready
                if (AquacultureSystem.canHarvestFish(currentCell)) {
                    res = executeAction(currentCell, worker, ToolType.HARVEST, null, STAMINA_ACTION_COSTS.HARVEST, 'FARM');
                    if (res.success) { 
                        actionTaken = true; 
                        journal.push(`收获成鱼`); 
                    }
                }
                // 7.2 Stock fish fry if empty
                else if (!currentCell.aquacultureData?.isActive) {
                    // Find compatible fry based on building type
                    let compatibleFry: ItemType | null = null;
                    if (currentCell.type === CellType.FISH_POND && (newResources.inventory[ItemType.GRASS_CARP_FRY] || 0) > 0) {
                        compatibleFry = ItemType.GRASS_CARP_FRY;
                    } else if (currentCell.type === CellType.FISH_CAGE && (newResources.inventory[ItemType.BASS_FRY] || 0) > 0) {
                        compatibleFry = ItemType.BASS_FRY;
                    } else if (currentCell.type === CellType.CRAB_TANK && (newResources.inventory[ItemType.CRAB_FRY] || 0) > 0) {
                        compatibleFry = ItemType.CRAB_FRY;
                    }
                    
                    if (compatibleFry) {
                        res = executeAction(currentCell, worker, ToolType.INTERACT, compatibleFry, STAMINA_ACTION_COSTS.SOW, 'FARM');
                        if (res.success) { 
                            actionTaken = true; 
                            journal.push(`投放鱼苗: ${ITEMS[compatibleFry].name}`); 
                        }
                    }
                }
            }
            
            // 8. Farm
            else if (currentCell.type === CellType.FARM) {
                 if (currentCell.soilState === SoilState.UNTILLED) {
                     res = executeAction(currentCell, worker, ToolType.HOE, null, STAMINA_ACTION_COSTS.HOE, 'FARM');
                     if (res.success) { actionTaken = true; journal.push("耕地"); }
                 }
                 else if (currentCell.soilState === SoilState.TILLED && !currentCell.item) {
                     const seed = currentCell.preferredSeed || findCompatibleSeed(currentCell.terrain, newResources.inventory);
                     if (seed) {
                         res = executeAction(currentCell, worker, ToolType.SEED, seed, STAMINA_ACTION_COSTS.SOW, 'FARM');
                         if (res.success) { actionTaken = true; journal.push(`播种: ${ITEMS[seed].name}`); }
                     }
                 }
                 else if (currentCell.item && !currentCell.isWatered && !currentCell.readyToHarvest) {
                     res = executeAction(currentCell, worker, ToolType.WATER, null, STAMINA_ACTION_COSTS.WATER, 'FARM');
                     if (res.success) { actionTaken = true; journal.push("浇水"); }
                 }
                 else if (currentCell.item && (currentCell.fertilizerTurns || 0) <= 0) {
                     if ((newResources.inventory[ItemType.FERTILIZER] || 0) > 0) {
                         res = executeAction(currentCell, worker, ToolType.FERTILIZE, null, STAMINA_ACTION_COSTS.FERTILIZE, 'FARM');
                         if (res.success) { actionTaken = true; journal.push("施肥"); }
                     }
                 }
            }

            // 8. Well
            else if (currentCell.type === CellType.WELL) {
                attemptDescription = "尝试打水";
                res = executeAction(currentCell, worker, ToolType.GATHER, null, STAMINA_ACTION_COSTS.COLLECT, 'GATHER');
                if (res.success) { actionTaken = true; journal.push("打水"); } else { journal.push(`${attemptDescription}中止(${res.reason})`); workdayOver = true; }
            }

            // 9. Compost
            else if (currentCell.type === CellType.COMPOST) {
                attemptDescription = "尝试堆肥";
                if ((newResources.inventory[ItemType.MANURE] || 0) >= 2) {
                    res = executeAction(currentCell, worker, ToolType.INTERACT, null, STAMINA_ACTION_COSTS.PROCESS, 'CRAFT');
                    if (res.success) { actionTaken = true; journal.push("制作化肥"); } else { journal.push(`${attemptDescription}中止(${res.reason})`); workdayOver = true; }
                } else {
                    journal.push("缺少肥料原料"); 
                    workdayOver = true;
                }
            }

            // 10. CRAFTING (Workshop/Smithy/Kitchen/etc) - NEW: Auto-Start Logic
            else if ([CellType.WORKSHOP, CellType.SMITHY, CellType.KITCHEN, CellType.TAILOR, CellType.MILL, CellType.BREWERY, CellType.LUMBER_YARD].includes(currentCell.type as any)) {
                // CHANGED: Check outputSlots length instead of !outputSlot
                if (!currentCell.processingData?.isWorking && (currentCell.outputSlots?.length || 0) < 10) {
                    const recipeId = currentCell.preferredSeed; // Reuse preferredSeed as Config ID for recipe
                    if (recipeId) {
                        attemptDescription = "尝试启动生产";
                        const recipe = RECIPES[recipeId];
                        if (recipe) {
                             // Check & Consume Resources Logic (Inline simulation of craft start)
                             let canCraft = true;
                             for (const input of recipe.inputs) {
                                 if ((newResources.inventory[input.item] || 0) < input.count) {
                                     canCraft = false; 
                                     break;
                                 }
                             }
                             
                             if (canCraft) {
                                 // Execute Resource Consumption & Start
                                 // Stamina Check
                                 const stats = calculateCombatStats(worker.rpg);
                                 const efficiency = worker.rpg?.equipment?.mainHand?.efficiency || 0.5; 
                                 const cost = getAdjustedStaminaCost(STAMINA_ACTION_COSTS.START_CRAFT, stats.attributes.dex, efficiency);
                                 
                                 if (worker.stamina >= cost) {
                                      // Consume
                                      for (const input of recipe.inputs) {
                                          const cons = consumeFromInventory(newResources, input.item, input.count);
                                          newResources = cons.newResources;
                                      }
                                      // Deduct Stamina
                                      worker.stamina -= cost;
                                      
                                      // Update Cell
                                      newGrid[cellCoords.y][cellCoords.x] = {
                                          ...currentCell,
                                          processingData: {
                                              recipeId: recipe.id,
                                              currentProgress: 0,
                                              maxProgress: recipe.craftTime || 20,
                                              outputItem: recipe.outputItemId,
                                              isWorking: true
                                          }
                                      };
                                      
                                      res = { success: true }; // Manual success flag
                                      actionTaken = true; 
                                      journal.push(`开始制作: ${recipe.name}`);
                                      
                                      // XP
                                      const { newWorker, leveledUp } = gainExperience(worker, getActionXpReward('CRAFT'));
                                      workerMap.set(newWorker.id, newWorker);
                                      if (leveledUp) logs.push(`🎉 ${newWorker.name} 升至 Lv.${newWorker.rpg.level}！`);
                                      
                                      // Update local ref
                                      worker = newWorker; 
                                 } else {
                                      journal.push("体力不足以启动机器");
                                      workdayOver = true;
                                 }
                             } else {
                                 journal.push(`原料不足: ${recipe.name}`);
                                 workdayOver = true;
                             }
                        }
                    }
                }
            }

            // 11. Resource Gathering
            else if (currentCell.type === CellType.EMPTY && currentCell.resourceAmount > 0) {
                attemptDescription = "采集自然资源";
                res = executeAction(currentCell, worker, ToolType.GATHER, null, STAMINA_ACTION_COSTS.GATHER, 'GATHER');
                if (res.success) { actionTaken = true; journal.push("采集资源"); } else { journal.push(`${attemptDescription}中止(${res.reason})`); workdayOver = true; }
            }

            // BUG FIX: Update local worker reference if action was successful
            if (res.success && res.updatedWorker) {
                worker = res.updatedWorker;
            }

            if (!actionTaken) {
                workdayOver = true;
            } else {
                actionsPerformed++;
            }
        }
        
        // --- SUMMARY LOG ---
        if (journal.length > 0 || actionsPerformed > 0) {
            const staminaConsumed = Math.floor(startStamina - worker.stamina);
            const journalText = Array.from(new Set(journal)).join("、");
            const totalActionSummary = actionsPerformed > 0 ? `完成了 ${actionsPerformed} 次有效动作。` : "";
            const reasonSummary = journalText ? `(${journalText})` : "";
            
            logs.push(`[${worker.name}] 在 ${initialCell.id} 工作报告: ${totalActionSummary}${reasonSummary}。消耗 ${staminaConsumed} 体力。`);
        }

        // Final sync back to map (though local var 'worker' was kept updated, this ensures map is consistent)
        workerMap.set(worker.id, worker);
    }

    return {
        newGrid,
        newResources,
        newWorkers: Array.from(workerMap.values()),
        logs,
        effects,
        statsUpdate: accumulatedStats
    };
};
