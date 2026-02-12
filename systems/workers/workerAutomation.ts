
import { CellData, ResourceState, CellType, ItemType, EffectEvent, ToolType, SoilState, SeasonalStats, WorkerData, DisasterType, TerrainType, ItemCategory, EnvironmentState, WeatherType } from '../../types';
import { ITEMS } from '../../data/items';
import { PERSONALITY_DEFS } from '../../data/traits';
import { handleToolAction } from '../actions/toolHandler';
import { gainExperience, getActionXpReward } from '../rpg/levelingSystem';
import { getAdjustedStaminaCost, STAMINA_RESERVE_DEFAULT } from './utils';
import { calculateCombatStats } from '../rpg/rpgSystem';

const STAMINA_ACTION_COSTS = {
    HOE: 3, SOW: 2, WATER: 2, FERTILIZE: 2, HARVEST: 3, 
    BAIT: 2, REEL: 4, 
    FEED: 2, PET: 2, CLEAN: 2, COLLECT: 3, 
    GATHER: 4, CLEAR_HAZARD: 6, FIRE: 5, PEST: 4, 
    SCOUT: 10, CONSTRUCT: 5, DEMOLISH: 8, PROCESS: 5
};

export const runWorkerAutomation = (
    grid: CellData[][], 
    resources: ResourceState, 
    workers: WorkerData[],
    environment?: EnvironmentState // NEW: Added environment context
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

    // 执行动作的核心辅助函数
    const executeAction = (cell: CellData, worker: WorkerData, tool: ToolType, seed: ItemType | null, baseCost: number, xpType: any): { success: boolean, reason?: string, log?: string } => {
        const stats = calculateCombatStats(worker.rpg);
        const attr = (['GATHER', 'BUILD', 'DESTROY'].includes(tool)) ? stats.attributes.str : stats.attributes.dex;
        
        // --- Tool Efficiency ---
        // Updated Logic: Use MainHand efficiency if exists, otherwise 0.5 (Penalty)
        const mainHand = worker.rpg?.equipment?.mainHand;
        const efficiency = mainHand?.efficiency || 0.5; // Default penalty for bare hands

        let actualCost = getAdjustedStaminaCost(baseCost, attr, efficiency);

        // --- PERSONALITY LOGIC: CLOUDY_BOY ---
        if (worker.personality === 'CLOUDY_BOY' && environment?.currentWeather === WeatherType.CLOUDY) {
            actualCost = Math.ceil(actualCost * 0.7); // Reduce cost by 30% in cloudy weather
        }

        // --- PERSONALITY LOGIC: Stamina Threshold ---
        // Default 5, Grinder = 1, Slacker = 20-50 based on definition
        const pDef = PERSONALITY_DEFS[worker.personality];
        const threshold = pDef?.behaviorFlags?.staminaThreshold ?? STAMINA_RESERVE_DEFAULT;

        if (worker.stamina - actualCost < threshold) {
            // Special log for slackers
            if (pDef?.behaviorFlags?.slacker && worker.stamina > 5) {
                return { success: false, reason: "体力尚可但就是不想动了" };
            }
            return { success: false, reason: "体力不足" };
        }

        // --- RELIABLE Personality Check ---
        if (worker.status === 'HOSPITALIZED') {
            return { success: false, reason: "状态不佳（重病）" };
        }
        
        if (worker.status === 'SICK') {
            if (worker.personality !== 'RELIABLE') {
                return { success: false, reason: "因病告假" };
            } else {
                // Reliable worker loses extra health when working sick
                worker.health = Math.max(0, worker.health - 2);
                if (worker.health <= 0) worker.status = 'HOSPITALIZED';
            }
        }

        if (worker.satiety <= 0) {
            return { success: false, reason: "极度饥饿" };
        }

        // Pre-check for resources before calling handleToolAction to provide better logging
        if (tool === ToolType.SEED && seed) {
            if ((newResources.inventory[seed] || 0) <= 0) return { success: false, reason: `缺少${ITEMS[seed]?.name || seed}` };
        }
        if (tool === ToolType.WATER) {
            if ((newResources.inventory[ItemType.WATER] || 0) <= 0) return { success: false, reason: "缺少淡水" };
        }
        if (tool === ToolType.FERTILIZE) {
            if ((newResources.inventory[ItemType.FERTILIZER] || 0) <= 0) return { success: false, reason: "缺少化肥" };
        }
        if (tool === ToolType.FEED) {
            if ((newResources.inventory[ItemType.FEED] || 0) <= 0) return { success: false, reason: "缺少饲料" };
        }

        if ([ToolType.GATHER, ToolType.HARVEST].includes(tool)) {
            if (newResources.storageUsed >= newResources.storageCapacity) {
                return { success: false, reason: "仓库已满" };
            }
        }

        // Pass traits to tool handler for Lucky/Unlucky effects
        const res = handleToolAction(cell, tool, seed, newResources, { 
            ignoreStamina: true,
            workerTraits: worker.traits 
        });

        if (res.success) {
            newGrid[cell.y][cell.x] = res.newCell;
            
            // FIX: Apply extraCells (Critical for Merged Demolition)
            if (res.extraCells) {
                res.extraCells.forEach(ex => {
                    if (newGrid[ex.y] && newGrid[ex.y][ex.x]) {
                        // Preserve original ID to avoid React key issues or logic breaks
                        const originalId = newGrid[ex.y][ex.x].id;
                        newGrid[ex.y][ex.x] = { ...newGrid[ex.y][ex.x], ...ex, id: originalId };
                    }
                });
            }

            newResources = res.newResources;
            if (res.effects) effects.push(...res.effects);
            
            worker.stamina -= actualCost;
            const xpAmount = getActionXpReward(xpType);
            const { newWorker, leveledUp } = gainExperience(worker, xpAmount);
            workerMap.set(newWorker.id, newWorker);
            
            if (leveledUp) {
                logs.push(`🎉 ${newWorker.name} 升至 Lv.${newWorker.rpg.level}！`);
            }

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
            return { success: true, log: res.actionLog };
        }
        return { success: false, reason: "地块条件不满足" };
    };

    // 辅助函数：根据地貌筛选可用种子 (Data Driven)
    const findCompatibleSeed = (terrain: TerrainType, inventory: Partial<Record<ItemType, number>>): ItemType | undefined => {
        return Object.keys(inventory).find(k => {
            const item = ITEMS[k as ItemType];
            if (!item || (inventory[k as ItemType] || 0) <= 0) return false;
            
            // Should be category SEED and NOT Animal (animals are handled separately by Barn logic)
            if (item.category !== ItemCategory.SEED || item.isAnimal) return false;
            
            // Check Plant Config
            if (item.plantConfig) {
                 return item.plantConfig.allowedTerrains.includes(terrain);
            }
            
            return false;
        }) as ItemType | undefined;
    };

    for (const [workerId, worker] of workerMap) {
        if (!worker.assignedCellId) continue;
        
        let initialCell = null;
        let cellCoords = { x: -1, y: -1 };

        // FIX: Efficient Grid Lookup
        for(let r=0; r<newGrid.length; r++) {
            const found = newGrid[r].find(c => c.id === worker.assignedCellId);
            if(found) {
                initialCell = found;
                cellCoords = { x: found.x, y: found.y };
                break;
            }
        }

        // FIX: Worker Redirection for Merged Cells (Member -> Master)
        // If the worker is stuck on a member cell (ghost job), redirect them to the master cell logic.
        if (initialCell && initialCell.mergeData && !initialCell.mergeData.isMaster && initialCell.mergeData.masterId) {
            const masterId = initialCell.mergeData.masterId;
            // Find Master Cell
            for(let r=0; r<newGrid.length; r++) {
                const foundMaster = newGrid[r].find(c => c.id === masterId);
                if(foundMaster) {
                    // Update reference for this tick
                    initialCell = foundMaster;
                    cellCoords = { x: foundMaster.x, y: foundMaster.y };
                    // Persist the fix to the worker
                    worker.assignedCellId = masterId;
                    break;
                }
            }
        }
        
        if (!initialCell) continue;

        let workdayOver = false;
        let actionsPerformed = 0;
        const MAX_DAILY_ACTIONS = 100;

        const journal: string[] = []; // 记录当日所有尝试和结果
        const startStamina = worker.stamina;

        // --- REBEL (刺头) CHECK ---
        // 20% Chance to refuse work completely for the day
        if (worker.personality === 'REBEL' && Math.random() < 0.2) {
            logs.push(`[${worker.name}] 拒绝工作：今天心情不好，不想干活 (刺头)。`);
            continue; // Skip this worker entirely
        }

        while (!workdayOver && actionsPerformed < MAX_DAILY_ACTIONS) {
            // Always get the freshest cell state from the grid (coordinates)
            const currentCell = newGrid[cellCoords.y][cellCoords.x];
            let actionTaken = false;
            let attemptDescription = "";

            // --- 智能决策树 (Priority Queue) ---

            // 1. 紧急处理 (Disasters)
            if (currentCell.disasterType === DisasterType.FIRE) {
                attemptDescription = "尝试扑灭火灾";
                const res = executeAction(currentCell, worker, ToolType.WATER, null, STAMINA_ACTION_COSTS.FIRE, 'INTERACT');
                if (res.success) { actionTaken = true; journal.push("扑灭火灾"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
            } else if (currentCell.disasterType === DisasterType.PEST) {
                attemptDescription = "尝试清除害虫";
                const res = executeAction(currentCell, worker, ToolType.DESTROY, null, STAMINA_ACTION_COSTS.PEST, 'INTERACT');
                if (res.success) { actionTaken = true; journal.push("清除害虫"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
            }
            
            // 2. 施工与工程 (NEW: Demolish, Build, Upgrade, Relocate)
            else if (currentCell.type === CellType.CONSTRUCTION || currentCell.constructionData) {
                attemptDescription = "推进工程进度";
                const mode = currentCell.constructionData?.mode || 'BUILD';
                const modeName = mode === 'DEMOLISH' ? '拆除' : (mode === 'UPGRADE' ? '升级' : '建造');
                
                // For Demolish, we might need a higher cost? Or reuse CONSTRUCT
                const cost = mode === 'DEMOLISH' ? STAMINA_ACTION_COSTS.DEMOLISH : STAMINA_ACTION_COSTS.CONSTRUCT;
                
                const res = executeAction(currentCell, worker, ToolType.BUILD, null, cost, 'BUILD');
                if (res.success) { 
                    actionTaken = true; 
                    journal.push(`推进${modeName}`); 
                } else { 
                    journal.push(`${attemptDescription}中止(${res.reason})`); 
                    workdayOver = true; 
                }
            }

            // 3. 加工制造 (NEW: Crafting, Slaughtering)
            else if (currentCell.processingData?.isWorking) {
                attemptDescription = "协助生产加工";
                const recipeId = currentCell.processingData.recipeId;
                const verb = recipeId === 'SLAUGHTER' ? '屠宰' : '制作';
                
                // Use ToolType.INTERACT which routes to handleAssist when processingData exists
                const res = executeAction(currentCell, worker, ToolType.INTERACT, null, STAMINA_ACTION_COSTS.PROCESS, 'CRAFT');
                if (res.success) {
                    actionTaken = true;
                    journal.push(`协助${verb}`);
                } else {
                    journal.push(`${attemptDescription}中止(${res.reason})`);
                    workdayOver = true;
                }
            }

            // 4. 产出清算
            else if (currentCell.readyToHarvest || (currentCell.type === CellType.FISHING_HUT && currentCell.fishingData?.caughtItem) || currentCell.productReady || (currentCell.type === CellType.FARM && currentCell.witheringCount >= 3)) {
                attemptDescription = "尝试收获产出";
                const cost = currentCell.type === CellType.FISHING_HUT ? STAMINA_ACTION_COSTS.REEL : STAMINA_ACTION_COSTS.HARVEST;
                const res = executeAction(currentCell, worker, ToolType.HARVEST, null, cost, 'GATHER');
                if (res.success) { actionTaken = true; journal.push(`收获了产出`); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
            }

            // 5. 畜棚逻辑
            else if (currentCell.type === CellType.BARN) {
                // FIX: Ensure we don't try to feed animals if they are being processed (dead) or waiting for cleanup
                const isNormalState = !currentCell.processingData && !currentCell.productReady;

                if (currentCell.item && isNormalState) {
                    const needsFood = !currentCell.fedToday || (currentCell.troughAmount || 0) < 5;
                    const needsCleaning = (currentCell.manureCount || 0) > 0;
                    const needsPetting = !currentCell.interactedToday;

                    if (needsFood) {
                        attemptDescription = "尝试补充饲料";
                        const res = executeAction(currentCell, worker, ToolType.FEED, null, STAMINA_ACTION_COSTS.FEED, 'INTERACT');
                        if (res.success) { actionTaken = true; journal.push("补充饲料"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); }
                    }
                    if (!actionTaken && needsCleaning) {
                        attemptDescription = "尝试清理粪便";
                        const res = executeAction(currentCell, worker, ToolType.GATHER, null, STAMINA_ACTION_COSTS.CLEAN, 'INTERACT');
                        if (res.success) { actionTaken = true; journal.push("清理粪便"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); }
                    }
                    if (!actionTaken && needsPetting) {
                        attemptDescription = "尝试互动安抚";
                        const res = executeAction(currentCell, worker, ToolType.INTERACT, null, STAMINA_ACTION_COSTS.PET, 'INTERACT');
                        if (res.success) { actionTaken = true; journal.push("互动安抚"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); }
                    }
                    if (!actionTaken) workdayOver = true; // 无事可做
                } else if (!currentCell.item) {
                    attemptDescription = "尝试补充幼崽";
                    const animalToRaise = Object.keys(newResources.inventory).find(k => (ITEMS[k]?.category === 'ANIMAL' || ITEMS[k]?.isAnimal) && (newResources.inventory[k as ItemType] || 0) > 0) as ItemType;
                    if (animalToRaise) {
                        const res = executeAction(currentCell, worker, ToolType.SEED, animalToRaise, STAMINA_ACTION_COSTS.SOW, 'FARM');
                        if (res.success) { actionTaken = true; journal.push(`放置了${ITEMS[animalToRaise].name}`); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
                    } else {
                        journal.push("畜棚空闲但仓库没有幼崽");
                        workdayOver = true;
                    }
                } else {
                    // Case: Item exists but not normal state (e.g. limbo)
                    workdayOver = true;
                }
            }

            // 6. 农田逻辑 (Hoe -> Sow -> Water -> Fertilize)
            else if (currentCell.type === CellType.FARM) {
                if (currentCell.soilState === SoilState.UNTILLED) {
                    attemptDescription = "尝试耕地";
                    const res = executeAction(currentCell, worker, ToolType.HOE, null, STAMINA_ACTION_COSTS.HOE, 'FARM');
                    if (res.success) { actionTaken = true; journal.push("耕地完成"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
                } else if (!currentCell.item) {
                    attemptDescription = "尝试播种";
                    const preferred = currentCell.preferredSeed;
                    const seed = (preferred && (newResources.inventory[preferred] || 0) > 0) ? preferred : findCompatibleSeed(currentCell.terrain, newResources.inventory);
                    if (seed) {
                        const res = executeAction(currentCell, worker, ToolType.SEED, seed, STAMINA_ACTION_COSTS.SOW, 'FARM');
                        if (res.success) { actionTaken = true; journal.push(`播种了${ITEMS[seed].name}`); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
                    } else {
                        journal.push(`田地已耕但没有适合${currentCell.terrain}地形的种子`);
                        workdayOver = true;
                    }
                } else if (!currentCell.isWatered) {
                    attemptDescription = "尝试浇水";
                    const res = executeAction(currentCell, worker, ToolType.WATER, null, STAMINA_ACTION_COSTS.WATER, 'FARM');
                    if (res.success) { actionTaken = true; journal.push("浇水完成"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
                } else if ((currentCell.fertilizerTurns || 0) <= 0 && (newResources.inventory[ItemType.FERTILIZER] || 0) > 0) {
                    attemptDescription = "尝试施肥";
                    const res = executeAction(currentCell, worker, ToolType.FERTILIZE, null, STAMINA_ACTION_COSTS.FERTILIZE, 'FARM');
                    if (res.success) { actionTaken = true; journal.push("施肥完成"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
                } else {
                    workdayOver = true; // 农活全干完了
                }
            }

            // 7. 捕鱼屋
            else if (currentCell.type === CellType.FISHING_HUT) {
                if (!currentCell.fishingData?.isFishing && !currentCell.fishingData?.caughtItem && !currentCell.fishingData?.activeBait) {
                    attemptDescription = "尝试下饵";
                    const preferredBait = currentCell.preferredSeed; 
                    
                    // Look for bait (either by pref or any bait)
                    // Must check category = BAIT or baitConfig exists
                    let baitToUse = preferredBait && (newResources.inventory[preferredBait] || 0) > 0
                        ? preferredBait
                        : Object.keys(newResources.inventory).find(k => {
                            const item = ITEMS[k];
                            return item && (item.category === 'BAIT' || item.baitConfig) && (newResources.inventory[k as ItemType] || 0) > 0;
                        }) as ItemType;

                    if (baitToUse) {
                        const res = executeAction(currentCell, worker, ToolType.SEED, baitToUse, STAMINA_ACTION_COSTS.BAIT, 'GATHER');
                        if (res.success) { actionTaken = true; journal.push("投放诱饵"); } else { journal.push(`${attemptDescription}失败(${res.reason})`); workdayOver = true; }
                    } else {
                        journal.push("缺少鱼饵"); workdayOver = true;
                    }
                } else {
                    workdayOver = true;
                }
            }

            // 8. 水井 (重复直到满仓或体力空)
            else if (currentCell.type === CellType.WELL) {
                attemptDescription = "尝试打水";
                const res = executeAction(currentCell, worker, ToolType.GATHER, null, STAMINA_ACTION_COSTS.GATHER, 'GATHER');
                if (res.success) { actionTaken = true; /* Repeatedly log simplified */ } else { journal.push(`${attemptDescription}中止(${res.reason})`); workdayOver = true; }
            }

            // 9. 堆肥箱 (重复)
            else if (currentCell.type === CellType.COMPOST) {
                attemptDescription = "尝试堆肥";
                if ((newResources.inventory[ItemType.MANURE] || 0) >= 2) {
                    const res = executeAction(currentCell, worker, ToolType.INTERACT, null, STAMINA_ACTION_COSTS.COLLECT, 'GATHER');
                    if (res.success) { actionTaken = true; } else { journal.push(`${attemptDescription}中止(${res.reason})`); workdayOver = true; }
                } else {
                    journal.push("缺少肥料原料(粪便)"); workdayOver = true;
                }
            }
            
            // 10. 资源开采
            else if (currentCell.type === CellType.EMPTY && currentCell.resourceAmount > 0) {
                attemptDescription = "采集自然资源";
                const res = executeAction(currentCell, worker, ToolType.GATHER, null, STAMINA_ACTION_COSTS.GATHER, 'GATHER');
                if (res.success) { actionTaken = true; } else { journal.push(`${attemptDescription}中止(${res.reason})`); workdayOver = true; }
            } else {
                workdayOver = true;
            }

            if (actionTaken) {
                actionsPerformed++;
            }
        }

        // Final Logging
        if (journal.length > 0 || actionsPerformed > 0) {
            const staminaConsumed = Math.floor(startStamina - worker.stamina);
            const journalText = Array.from(new Set(journal)).join("；"); // Deduplicate reasons
            const totalActionSummary = actionsPerformed > 0 ? `完成了 ${actionsPerformed} 次有效动作。` : "";
            const reasonSummary = journalText ? `(${journalText})` : "";
            
            logs.push(`[${worker.name}] 在 ${initialCell.id} 工作报告：${totalActionSummary}${reasonSummary}。总消耗体力: ${staminaConsumed}`);
        }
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
