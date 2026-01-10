
import { GameState, WorkerData, ResourceState, CellData, CellType, ItemType, SoilState, EffectEvent, WeatherType, BuildingCategory, ItemCategory } from '../types';
import { ITEMS } from '../data/items';
import { BUILDINGS } from '../data/gameData';
import { handleToolAction, getPotentialDrops } from './farmingSystem'; 
import { ToolType } from '../types';
import { TRAITS, PERSONALITIES, BIO_DATA, getRandomTrait } from '../data/traits';

export const BASE_DAILY_CONSUMPTION = 1; 
export const BASE_MAX_SATIETY = 20;
export const HUNGER_THRESHOLD = 10;
export const CRITICAL_HUNGER = 3;

const FOOD_PREFERENCES = [
    ItemType.CORN, ItemType.EGG, ItemType.WHEAT, ItemType.BERRY, ItemType.CARROT, ItemType.MILK
];

const getRandomPersonality = () => PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)];
const getRandomFood = () => FOOD_PREFERENCES[Math.floor(Math.random() * FOOD_PREFERENCES.length)];

// ... (Existing helper functions like calculateMaxSatiety, hireWorker, etc. remain unchanged) ...
// We focus on runWorkerAutomation here

export const calculateMaxSatiety = (traits: string[]): number => {
    let max = BASE_MAX_SATIETY;
    traits.forEach(tid => {
        const t = TRAITS[tid];
        if (t && t.effects.maxSatietyMod) max += t.effects.maxSatietyMod;
    });
    return max;
};

export const calculateConsumption = (traits: string[]): number => {
    let cons = BASE_DAILY_CONSUMPTION;
    traits.forEach(tid => {
        const t = TRAITS[tid];
        if (t && t.effects.consumptionMod) cons *= t.effects.consumptionMod;
    });
    return parseFloat(cons.toFixed(1)); 
};

export const generateCandidates = (count: number, day: number): WorkerData[] => {
    const candidates: WorkerData[] = [];
    for (let i = 0; i < count; i++) {
        const gender = Math.random() > 0.5 ? '男' : '女';
        const lastName = BIO_DATA.lastNames[Math.floor(Math.random() * BIO_DATA.lastNames.length)];
        const firstName = gender === '男' 
            ? BIO_DATA.firstNames.male[Math.floor(Math.random() * BIO_DATA.firstNames.male.length)]
            : BIO_DATA.firstNames.female[Math.floor(Math.random() * BIO_DATA.firstNames.female.length)];
        
        const age = Math.floor(Math.random() * (55 - 18) + 18);
        const height = gender === '男' ? Math.floor(Math.random() * (190 - 165) + 165) : Math.floor(Math.random() * (175 - 150) + 150);
        const weight = Math.floor((height - 100) * (Math.random() * 0.4 + 0.8));
        const hairColor = BIO_DATA.hairColors[Math.floor(Math.random() * BIO_DATA.hairColors.length)];
        
        const traitCount = Math.random() < 0.3 ? 2 : 1;
        const traits: string[] = [];
        while(traits.length < traitCount) {
            const t = getRandomTrait();
            if (!traits.includes(t)) traits.push(t);
        }

        const maxSatiety = calculateMaxSatiety(traits);
        const recruitCost = 100 + (traits.length * 50) + Math.floor(Math.random() * 50);

        candidates.push({
            id: `WK-${Date.now()}-${i}`,
            name: `${lastName}${firstName}`,
            assignedCellId: null,
            personality: getRandomPersonality(),
            gender,
            age,
            height,
            weight,
            hairColor,
            traits,
            recruitCost,
            satiety: maxSatiety,
            maxSatiety: maxSatiety,
            starvationDays: 0,
            health: 100, // New
            maxHealth: 100, // New
            mood: 80, // New
            consecutiveWorkDays: 0, // New
            status: 'ACTIVE', // New
            favoriteFood: getRandomFood(),
            diaryHistory: [{ day: day, content: "在酒馆等待工作机会。" }]
        });
    }
    return candidates;
};

export const hireWorker = (state: GameState, candidateId: string): { success: boolean; newState: GameState; message: string } => {
    const candidateIndex = state.candidates.findIndex(c => c.id === candidateId);
    if (candidateIndex === -1) return { success: false, newState: state, message: "该候选人已离开或不存在。" };

    const candidate = state.candidates[candidateIndex];

    if (state.resources.gold < candidate.recruitCost) {
        return { success: false, newState: state, message: "资金不足，无法雇佣。" };
    }
    
    if (state.workers.length >= state.resources.maxPopulation) {
        return { success: false, newState: state, message: "住房已满，请建造更多木屋。" };
    }

    const newCandidates = [...state.candidates];
    newCandidates.splice(candidateIndex, 1);

    const newWorker = { 
        ...candidate, 
        id: `WK-${Date.now().toString().slice(-6)}`, 
        diaryHistory: [{ day: state.day, content: "入职第一天。希望能吃饱饭。" }] 
    };

    return {
        success: true,
        newState: {
            ...state,
            candidates: newCandidates,
            workers: [...state.workers, newWorker],
            resources: {
                ...state.resources,
                gold: state.resources.gold - candidate.recruitCost,
                population: state.workers.length + 1
            }
        },
        message: `成功雇佣了 ${newWorker.name}。`
    };
};

export const recruitWorker = (state: GameState) => hireWorker(state, '');

export const dismissWorker = (state: GameState, workerId: string): { success: boolean, newState: GameState, message: string } => {
    const workerIndex = state.workers.findIndex(w => w.id === workerId);
    if (workerIndex === -1) return { success: false, newState: state, message: "员工不存在。" };
    
    const worker = state.workers[workerIndex];
    let newGrid = state.grid;

    if (worker.assignedCellId) {
        newGrid = state.grid.map(row => row.map(cell => {
            if (cell.id === worker.assignedCellId) return { ...cell, workerId: null };
            return cell;
        }));
    }

    const newWorkers = state.workers.filter(w => w.id !== workerId);

    return {
        success: true,
        newState: {
            ...state,
            grid: newGrid,
            workers: newWorkers,
            resources: { ...state.resources, population: newWorkers.length }
        },
        message: `员工 ${worker.name} 已被解雇。`
    };
};

export const renameWorker = (state: GameState, workerId: string, newName: string): { success: boolean, newState: GameState } => {
    const newWorkers = state.workers.map(w => {
        if (w.id === workerId) return { ...w, name: newName };
        return w;
    });
    return { success: true, newState: { ...state, workers: newWorkers } };
};

export const manualFeedWorker = (state: GameState, workerId: string, foodType: ItemType): { success: boolean, newState: GameState, message: string } => {
    const workerIndex = state.workers.findIndex(w => w.id === workerId);
    if (workerIndex === -1) return { success: false, newState: state, message: "员工不存在" };
    
    if ((state.resources.inventory[foodType] || 0) <= 0) return { success: false, newState: state, message: "物品库存不足" };
    
    const w = state.workers[workerIndex];
    const itemDef = ITEMS[foodType];
    const isMedicine = itemDef.category === ItemCategory.MEDICINE;

    let newInventory = { ...state.resources.inventory };
    newInventory[foodType] = (newInventory[foodType] || 0) - 1;
    if (newInventory[foodType] === 0) delete newInventory[foodType];
    
    // HEALING LOGIC
    if (isMedicine) {
        let healAmount = itemDef.nutrition || 10;
        
        // Check if in clinic for bonus
        let inClinic = false;
        if (w.assignedCellId) {
            // Find cell
            for(const row of state.grid) {
                for(const c of row) {
                    if (c.id === w.assignedCellId && c.type === CellType.CLINIC) {
                        inClinic = true;
                        break;
                    }
                }
            }
        }
        
        if (inClinic) {
            healAmount = Math.ceil(healAmount * 1.2);
        }

        const newHealth = Math.min(w.maxHealth, w.health + healAmount);
        
        // If recovered enough, change status back to ACTIVE
        let newStatus = w.status;
        if (newHealth > 30 && w.status === 'HOSPITALIZED') {
            newStatus = 'ACTIVE'; // They can work again, but player needs to assign them (or they stay in clinic healing more)
        }

        const newWorkers = [...state.workers];
        newWorkers[workerIndex] = { 
            ...w, 
            health: newHealth,
            status: newStatus,
            diaryHistory: [{ day: state.day, content: `接受了治疗 (${ITEMS[foodType].name})，感觉好多了。` }, ...w.diaryHistory].slice(0, 10)
        };

        return {
            success: true,
            newState: {
                ...state,
                workers: newWorkers,
                resources: { ...state.resources, inventory: newInventory, storageUsed: state.resources.storageUsed - 1 }
            },
            message: `治疗成功，恢复了 ${healAmount} 点健康。`
        };
    }

    // FEEDING LOGIC
    if (w.satiety >= w.maxSatiety) return { success: false, newState: state, message: "员工已经吃饱了" };

    const nutrition = itemDef.nutrition || 1;
    const bonus = w.favoriteFood === foodType ? 2 : 0; 
    const newSatiety = Math.min(w.maxSatiety, w.satiety + nutrition + bonus);
    
    // Mood Boost for Premium/Favorite
    let moodBoost = 0;
    if (w.favoriteFood === foodType) moodBoost += 10;
    if (itemDef.rarity && itemDef.rarity !== 'COMMON') moodBoost += 5;
    const newMood = Math.min(100, (w.mood || 50) + moodBoost);

    const newWorkers = [...state.workers];
    newWorkers[workerIndex] = { 
        ...w, 
        satiety: newSatiety, 
        mood: newMood,
        starvationDays: 0,
        diaryHistory: [{ day: state.day, content: `老板亲自喂了我 ${ITEMS[foodType].name}。` }, ...w.diaryHistory].slice(0, 10)
    };

    return {
        success: true,
        newState: {
            ...state,
            workers: newWorkers,
            resources: { ...state.resources, inventory: newInventory, storageUsed: state.resources.storageUsed - 1 }
        },
        message: `喂食成功，${w.name} 恢复了饱食度。`
    };
};

export const praiseWorker = (state: GameState, workerId: string): { success: boolean, newState: GameState, message: string } => {
    const workerIndex = state.workers.findIndex(w => w.id === workerId);
    if (workerIndex === -1) return { success: false, newState: state, message: "员工不存在" };
    
    if (state.resources.stamina < 5) return { success: false, newState: state, message: "体力不足 (需要5点)" };

    const w = state.workers[workerIndex];
    if (w.mood >= 100) return { success: false, newState: state, message: "员工心情已经很好了" };

    const newMood = Math.min(100, w.mood + 5);
    const newWorkers = [...state.workers];
    newWorkers[workerIndex] = {
        ...w,
        mood: newMood,
        diaryHistory: [{ day: state.day, content: "老板今天夸奖了我！" }, ...w.diaryHistory].slice(0, 10)
    };

    return {
        success: true,
        newState: {
            ...state,
            resources: { ...state.resources, stamina: state.resources.stamina - 5 },
            workers: newWorkers
        },
        message: "夸奖成功，心情 +5。"
    };
};

export const toggleWorkerAssignment = (state: GameState, cellId: string): { success: boolean; newState: GameState; message: string } => {
  let cell: CellData | null = null;
  let cellX = -1, cellY = -1;
  
  for(let r=0; r<state.grid.length; r++) {
    for(let c=0; c<state.grid[0].length; c++) {
      if (state.grid[r][c].id === cellId) {
        cell = state.grid[r][c];
        cellX = c;
        cellY = r;
        break;
      }
    }
  }

  if (!cell) return { success: false, newState: state, message: "地块错误。" };

  if (cell.workerId) {
    const workerIndex = state.workers.findIndex(w => w.id === cell.workerId);
    if (workerIndex === -1) return { success: false, newState: state, message: "数据同步错误：找不到该员工。" };

    const newWorkers = [...state.workers];
    newWorkers[workerIndex] = { ...newWorkers[workerIndex], assignedCellId: null, consecutiveWorkDays: 0 }; // Reset streak on unassign
    
    const newGrid = [...state.grid];
    newGrid[cellY][cellX] = { ...cell, workerId: null };

    return {
        success: true,
        newState: { ...state, workers: newWorkers, grid: newGrid },
        message: "员工已撤离该岗位。"
    };
  }

  const idleWorkerIndex = state.workers.findIndex(w => w.assignedCellId === null);
  if (idleWorkerIndex === -1) {
      return { success: false, newState: state, message: "没有空闲员工。" };
  }
  
  const worker = state.workers[idleWorkerIndex];

  // Sickness Check
  if (cell.type !== CellType.CLINIC && (worker.health <= 30 || worker.status === 'HOSPITALIZED')) {
      return { success: false, newState: state, message: "该员工病重，无法从事该工作！请送往医疗站。" };
  }

  // Hunger Check
  if (worker.satiety <= 0) {
      return { success: false, newState: state, message: "该员工因极度饥饿无法工作！请先喂食。" };
  }

  // Update valid types
  const validTypes: string[] = [CellType.FARM, CellType.BARN, CellType.WELL, CellType.COMPOST, CellType.SAWMILL, CellType.FISHING_HUT, CellType.CLINIC, CellType.MUSEUM];
  const isValidType = validTypes.includes(cell.type);
  const isResource = cell.type === CellType.EMPTY && cell.resourceAmount > 0;
  
  if (!isValidType && !isResource) {
       return { success: false, newState: state, message: "该地块没有可执行的工作。" };
  }

  const newWorkers = [...state.workers];
  newWorkers[idleWorkerIndex] = { ...worker, assignedCellId: cellId };

  const newGrid = [...state.grid];
  newGrid[cellY][cellX] = { ...cell, workerId: worker.id };

  return {
    success: true,
    newState: { ...state, workers: newWorkers, grid: newGrid },
    message: `员工 ${worker.id} 已分配至 ${cell.id}。`
  };
};

export const runWorkerAutomation = (grid: CellData[][], resources: ResourceState): { newGrid: CellData[][], newResources: ResourceState, logs: string[], effects: EffectEvent[] } => {
    let newGrid = grid.map(row => row.map(c => ({...c})));
    let newResources = { ...resources, inventory: {...resources.inventory} };
    const logs: string[] = [];
    const effects: EffectEvent[] = [];

    const tryAction = (cell: CellData, tool: ToolType, seed: ItemType | null) => {
        const res = handleToolAction(cell, tool, seed, newResources, { ignoreStamina: true });
        if (res.success) {
            newGrid[cell.y][cell.x] = res.newCell;
            newResources = res.newResources;
            if (res.effects) effects.push(...res.effects);
            return true;
        }
        return false;
    };

    for(let r=0; r<newGrid.length; r++) {
        for(let c=0; c<newGrid[0].length; c++) {
            const cell = newGrid[r][c];
            if (!cell.workerId) continue;

            // Workers in Clinic do not "work", they just heal (handled in consumption phase)
            if (cell.type === CellType.CLINIC) continue;

            // --- FISHING HUT AUTOMATION ---
            if (cell.type === CellType.FISHING_HUT) {
                // 1. Harvest if ready
                if (cell.fishingData?.caughtItem || cell.productReady) {
                    if (tryAction(cell, ToolType.HARVEST, null)) {
                        logs.push(`[自动化] 收获了 ${cell.id} 的渔获。`);
                    }
                }
                // 2. Bait if idle
                else if (!cell.fishingData || (!cell.fishingData.isFishing && !cell.fishingData.activeBait)) {
                    let baitToUse = cell.preferredSeed || null;
                    if (!baitToUse) {
                         // Find any bait
                         const baits = Object.keys(newResources.inventory).filter(k => ITEMS[k].category === 'BAIT') as ItemType[];
                         if (baits.length > 0) {
                             baitToUse = baits[0]; // Simple pick
                         }
                    }
                    if (baitToUse && (newResources.inventory[baitToUse] || 0) > 0) {
                        if (tryAction(cell, ToolType.SEED, baitToUse)) {
                            logs.push(`[自动化] 员工在 ${cell.id} 投放了诱饵。`);
                        }
                    }
                }
            }

            // --- EXISTING AUTOMATION LOGIC ---
            else if (cell.type === CellType.COMPOST) {
                if ((newResources.inventory[ItemType.MANURE] || 0) >= 2) {
                    tryAction(cell, ToolType.INTERACT, null);
                }
            }
            else if (cell.type === CellType.WELL) {
                if (newResources.storageUsed + 2 <= newResources.storageCapacity) {
                    newResources.inventory[ItemType.WATER] = (newResources.inventory[ItemType.WATER] || 0) + 2;
                    newResources.storageUsed += 2;
                }
            }
            else if (cell.type === CellType.FARM) {
                if (cell.item && cell.readyToHarvest) {
                    if (tryAction(cell, ToolType.HARVEST, null)) {
                        logs.push(`[自动化] 收获了 ${cell.id} 的作物。`);
                        continue; 
                    }
                }
                if (cell.soilState === SoilState.UNTILLED && !cell.item) {
                    tryAction(cell, ToolType.HOE, null);
                }
                if (cell.soilState === SoilState.TILLED && !cell.item) {
                    let seedToPlant = cell.preferredSeed || null;
                    if (!seedToPlant) {
                        const seeds = Object.keys(newResources.inventory).filter(k => ITEMS[k].category === 'SEED' && !ITEMS[k].isAnimal) as ItemType[];
                        if (seeds.length > 0) {
                             seedToPlant = seeds.reduce((a, b) => (newResources.inventory[a] || 0) > (newResources.inventory[b] || 0) ? a : b);
                        }
                    }
                    if (seedToPlant && (newResources.inventory[seedToPlant] || 0) > 0) {
                        tryAction(cell, ToolType.SEED, seedToPlant);
                    }
                }
                if (cell.item && !cell.isWatered && !cell.readyToHarvest) {
                    tryAction(cell, ToolType.WATER, null);
                }
            }
            else if (cell.type === CellType.BARN) {
                 if (!cell.item) {
                     let animalToPlace = cell.preferredSeed || null;
                     if (!animalToPlace) {
                         const animals = Object.keys(newResources.inventory).filter(k => {
                             const def = ITEMS[k as ItemType];
                             return def.category === 'ANIMAL' || (def.category === 'SEED' && def.isAnimal);
                         }) as ItemType[];
                         if (animals.length > 0) {
                             animalToPlace = animals.reduce((a, b) => (newResources.inventory[a] || 0) > (newResources.inventory[b] || 0) ? a : b);
                         }
                     }
                     if (animalToPlace && (newResources.inventory[animalToPlace] || 0) > 0) {
                         if (tryAction(cell, ToolType.SEED, animalToPlace)) {
                             logs.push(`[自动化] 员工在 ${cell.id} 放置了 ${ITEMS[animalToPlace].name}。`);
                         }
                     }
                 }
                 else if (cell.item && ITEMS[cell.item].isAnimal) {
                     if ((cell.manureCount || 0) > 0) {
                         tryAction(cell, ToolType.GATHER, null);
                     }
                     if (cell.productReady) {
                         if (tryAction(cell, ToolType.HARVEST, null)) {
                             logs.push(`[自动化] 收集了 ${cell.id} 的副产品。`);
                         }
                     }
                     if (!cell.fedToday) {
                         const feedCount = newResources.inventory[ItemType.FEED] || 0;
                         if (feedCount > 0) {
                             tryAction(cell, ToolType.FEED, null);
                         }
                     }
                     if (!cell.interactedToday) {
                          tryAction(cell, ToolType.INTERACT, null);
                     }
                 }
            }
            else if (cell.type === CellType.EMPTY && cell.resourceAmount > 0) {
                const res = handleToolAction(cell, ToolType.GATHER, null, newResources, { ignoreStamina: true });
                if (res.success) {
                     newGrid[r][c] = res.newCell;
                     newResources = res.newResources;
                     if (res.effects) effects.push(...res.effects);
                     logs.push(`[自动化] 员工在 ${cell.id} 采集了资源。`);
                }
            }
        }
    }

    return { newGrid, newResources, logs, effects };
};

export const processWorkerConsumption = (resources: ResourceState, workers: WorkerData[], day: number, environment?: any, grid?: CellData[][]): { updatedWorkers: WorkerData[], newResources: ResourceState, logs: string[] } => {
    let newResources = { ...resources, inventory: {...resources.inventory} };
    const logs: string[] = [];
    let updatedWorkers = [...workers];
    
    const allFood = Object.keys(newResources.inventory).filter(key => {
        const item = ITEMS[key as ItemType];
        return (item.category === 'FOOD' || item.category === 'CROP' || item.category === 'PRODUCT') && (item.nutrition || 0) > 0;
    }) as ItemType[];
    const cheapFoodList = [...allFood].sort((a, b) => ITEMS[a].sellPrice - ITEMS[b].sellPrice);

    let starvationCount = 0;
    const isBadWeather = environment?.currentWeather === WeatherType.RAIN || environment?.currentWeather === WeatherType.SNOW;

    updatedWorkers = updatedWorkers.map(worker => {
        let w = { ...worker };
        let diary = "";
        
        // --- 1. HEALTH DECAY ---
        let healthChange = -0.5; // Natural aging
        
        // Determine if working outdoors
        let isOutdoors = false;
        if (w.assignedCellId && grid) {
            for(const row of grid) {
                for(const c of row) {
                    if (c.id === w.assignedCellId) {
                        const type = c.type;
                        if (type === CellType.FARM || type === CellType.CONSTRUCTION || type === CellType.EMPTY || type === CellType.CAMP || type === CellType.FISHING_HUT) {
                            isOutdoors = true;
                        }
                        // CLINIC CHECK: If assigned to Clinic, boost passive healing? Or stop working?
                        // Assumption: Assigning to Clinic means they are a PATIENT. They rest.
                        if (type === CellType.CLINIC) {
                            // Passive healing in clinic
                            healthChange += 2;
                            w.consecutiveWorkDays = 0; // Resting resets streak
                        } else {
                            w.consecutiveWorkDays = (w.consecutiveWorkDays || 0) + 1;
                        }
                    }
                }
            }
        } else {
            w.consecutiveWorkDays = 0; // Resting
        }

        if (isOutdoors && isBadWeather) {
            healthChange -= 5;
            diary += "这种天气在外面干活真要命。";
        }

        if (w.satiety <= 0) {
            healthChange -= 10;
        }

        w.health = Math.min(w.maxHealth || 100, Math.max(0, (w.health || 100) + healthChange));

        // Health Consequences
        if (w.health <= 0 && w.status !== 'HOSPITALIZED') {
            w.status = 'HOSPITALIZED';
            // Auto unassign logic happens in UI or needs to be handled.
            // We just mark status here. Logic in toggleAssignment prevents them from being assigned elsewhere.
            diary += "身体彻底垮了，被送进了急救室。";
            logs.push(`警告: ${w.name} 病倒了 (Health 0)！`);
        } else if (w.health < 50 && w.status === 'ACTIVE') {
            w.status = 'SICK';
            diary += "感觉很不舒服，干活没力气。";
        }

        // --- 2. MOOD DECAY ---
        let moodChange = 0;
        if ((w.consecutiveWorkDays || 0) > 7) {
            moodChange -= 20;
            diary += "连轴转了这么久，我想我会疯掉。";
        } else if (!w.assignedCellId) {
            moodChange += 2; // Resting boosts mood slightly
        }

        // --- 3. CONSUMPTION ---
        const consumption = calculateConsumption(w.traits || []);
        w.satiety -= consumption;
        
        if (w.satiety < HUNGER_THRESHOLD) {
            let chosenFood: ItemType | null = null;
            
            if (w.favoriteFood && (newResources.inventory[w.favoriteFood] || 0) > 0 && newResources.foodAllowList[w.favoriteFood] !== false) {
                 chosenFood = w.favoriteFood;
            }

            if (!chosenFood) {
                for (const food of cheapFoodList) {
                    if ((newResources.inventory[food] || 0) > 0 && newResources.foodAllowList[food] !== false) {
                        chosenFood = food;
                        break;
                    }
                }
            }

            if (!chosenFood && w.satiety < CRITICAL_HUNGER) {
                for (const food of cheapFoodList) {
                    if ((newResources.inventory[food] || 0) > 0) {
                        chosenFood = food;
                        diary += "饿得受不了了，偷吃了仓库里的东西。";
                        break;
                    }
                }
            }

            if (chosenFood) {
                newResources.inventory[chosenFood] = (newResources.inventory[chosenFood] || 0) - 1;
                if (newResources.inventory[chosenFood] === 0) delete newResources.inventory[chosenFood];
                newResources.storageUsed -= 1;
                
                const nutrition = ITEMS[chosenFood].nutrition || 1;
                w.satiety = Math.min(w.maxSatiety, w.satiety + nutrition);
                w.starvationDays = 0;

                if (chosenFood === w.favoriteFood) {
                    diary = `吃到了最爱的 ${ITEMS[chosenFood].name}，心情大好！`;
                    moodChange += 10;
                } else {
                    diary = `吃了 ${ITEMS[chosenFood].name}。`;
                    if (ITEMS[chosenFood].rarity && ITEMS[chosenFood].rarity !== 'COMMON') {
                        moodChange += 5;
                    }
                }
            } else {
                diary = "找不到吃的，肚子好饿...";
            }
        }

        if (w.satiety <= 0) {
            w.satiety = 0;
            w.starvationDays += 1;
            newResources.satisfaction = Math.max(0, newResources.satisfaction - 10);
            diary = `已经饿了 ${w.starvationDays} 天了，头晕眼花。`;
            starvationCount++;
        }

        w.mood = Math.min(100, Math.max(0, (w.mood || 50) + moodChange));

        // Mood Consequences (Stealing / Quitting)
        if (w.mood < 30) {
            if (Math.random() < 0.1) {
                // Steal something
                const items = Object.keys(newResources.inventory) as ItemType[];
                if (items.length > 0) {
                    const stolen = items[Math.floor(Math.random() * items.length)];
                    newResources.inventory[stolen] = Math.max(0, (newResources.inventory[stolen] || 0) - 1);
                    logs.push(`警告: ${w.name} 心情极差，偷走了 1 ${ITEMS[stolen].name}！`);
                    diary += "这个破地方...拿点东西怎么了。";
                }
            }
            if (w.mood < 10 && Math.random() < 0.05) {
                // 5% chance to quit if mood < 10
                // Logic needs to be handled by caller usually, but we can't delete here easily without index shift issues
                // Just log for now, or set a flag 'hasQuit'
                diary += "我受够了！我要辞职！";
                logs.push(`严重: ${w.name} 因心情极差提出了辞职抗议。`);
            }
        }

        if (!diary) {
            if (w.assignedCellId) diary = "又是辛勤工作的一天。";
            else diary = "今天休息，在农场里闲逛。";
        }
        
        w.diaryHistory = [{ day, content: diary }, ...w.diaryHistory].slice(0, 10); 

        return w;
    });

    if (starvationCount > 0) {
        logs.push(`警告: ${starvationCount} 名员工处于饥饿状态！满意度大幅下降。`);
    }

    return { updatedWorkers, newResources, logs };
};
