
import { GameState, WorkerData, ItemType, CellType, ItemCategory, FoodTag } from '../../types';
import { ITEMS } from '../../data/items';
import { BIO_DATA, getRandomTrait } from '../../data/traits';
import { calculateMaxSatiety, getRandomPersonality, getRandomFood } from './utils';
import { createInitialRPGData } from '../rpg/rpgSystem';

const getRandomTags = (count: number, exclude: FoodTag[] = []): FoodTag[] => {
    const allTags = Object.values(FoodTag);
    const result: FoodTag[] = [];
    let attempts = 0;
    while(result.length < count && attempts < 50) {
        const t = allTags[Math.floor(Math.random() * allTags.length)];
        // Simple conflict check: Don't pick HOT if COLD is excluded (if we had strict pairs)
        // For now just ensure uniqueness and not in exclude list
        if (!result.includes(t) && !exclude.includes(t)) {
            result.push(t);
        }
        attempts++;
    }
    return result;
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

        // Random Avatar Reference (1-39)
        const avatarRef = Math.floor(Math.random() * 39) + 1;

        // Tastes
        const likedTags = getRandomTags(Math.random() > 0.5 ? 2 : 1);
        const dislikedTags = getRandomTags(1, likedTags);

        // RPG Data Initialization
        const rpgData = createInitialRPGData('NOVICE');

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
            avatarRef, 
            satiety: maxSatiety,
            maxSatiety: maxSatiety,
            starvationDays: 0,
            health: 100,
            maxHealth: 100,
            mood: 80,
            consecutiveWorkDays: 0,
            status: 'ACTIVE',
            favoriteFood: getRandomFood(),
            likedTags,
            dislikedTags,
            diaryHistory: [{ day: day, content: "在酒馆等待工作机会。" }],
            rpg: rpgData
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

    // Ensure older workers (if loaded from save without RPG data) get patched (optional, or handle in display)
    // Here we ensure new hires always have it.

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
            newStatus = 'ACTIVE'; 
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
    const isFav = w.favoriteFood === foodType;
    
    // Tag Matching Logic
    const itemTags = itemDef.tags || [];
    const likedMatches = itemTags.filter(t => w.likedTags?.includes(t)).length;
    const dislikedMatches = itemTags.filter(t => w.dislikedTags?.includes(t)).length;

    // Satiety calculation
    let satietyGain = nutrition;
    if (isFav) satietyGain += 2;
    // Cuisine is more filling usually handled by high nutrition value in Recipe def

    const newSatiety = Math.min(w.maxSatiety, w.satiety + satietyGain);
    
    // Mood Boost Logic
    let moodBoost = 0;
    let feedback = "";

    if (isFav) {
        moodBoost += 10;
        feedback = `吃到最爱的${itemDef.name}，开心！`;
    } else if (likedMatches > 0) {
        moodBoost += 5 * likedMatches;
        feedback = `这正合我口味！(+${moodBoost}心情)`;
    } else if (dislikedMatches > 0) {
        moodBoost -= 5 * dislikedMatches;
        feedback = `我不喜欢这个味道...`;
    } else {
        moodBoost += 1; // Standard small boost for eating
        feedback = `吃了${itemDef.name}。`;
    }

    // Rarity Bonus
    if (itemDef.rarity && itemDef.rarity !== 'COMMON') moodBoost += 5;

    const newMood = Math.max(0, Math.min(100, (w.mood || 50) + moodBoost));

    const newWorkers = [...state.workers];
    newWorkers[workerIndex] = { 
        ...w, 
        satiety: newSatiety, 
        mood: newMood,
        starvationDays: 0,
        diaryHistory: [{ day: state.day, content: feedback }, ...w.diaryHistory].slice(0, 10)
    };

    return {
        success: true,
        newState: {
            ...state,
            workers: newWorkers,
            resources: { ...state.resources, inventory: newInventory, storageUsed: state.resources.storageUsed - 1 }
        },
        message: `喂食成功。${feedback}`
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
  let cell = null;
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
    newWorkers[workerIndex] = { ...newWorkers[workerIndex], assignedCellId: null, consecutiveWorkDays: 0 }; 
    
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

  // Update valid types - Added CONSTRUCTION
  const validTypes: string[] = [CellType.FARM, CellType.BARN, CellType.WELL, CellType.COMPOST, CellType.SAWMILL, CellType.FISHING_HUT, CellType.CLINIC, CellType.MUSEUM, CellType.KITCHEN, CellType.CONSTRUCTION];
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
