
import { GameState, WorkerData, ItemType, CellType, ItemCategory, FoodTag, WorkerRarity, WorkerProfile, SeasonType, StatLog } from '../../types';
import { ITEMS } from '../../data/items';
import { BIO_DATA, getRandomTrait, PERSONALITY_DEFS } from '../../data/traits';
import { calculateMaxSatiety, getRandomPersonality, getRandomFood, calculateWorkerSalary } from './utils';
import { createInitialRPGData } from '../rpg/rpgSystem';
import { BUILDINGS } from '../../data/gameData';
import { DIALECTS, LIFE_GOALS } from '../../data/narrativeData';

const getRandomTags = (count: number, exclude: FoodTag[] = []): FoodTag[] => {
    const allTags = Object.values(FoodTag);
    const result: FoodTag[] = [];
    let attempts = 0;
    while(result.length < count && attempts < 50) {
        const t = allTags[Math.floor(Math.random() * allTags.length)];
        if (!result.includes(t) && !exclude.includes(t)) {
            result.push(t);
        }
        attempts++;
    }
    return result;
};

// --- CONFIG ---
export const TAVERN_RATES: Record<number, { R: number, SR: number, SSR: number, UR: number }> = {
    1: { R: 0.80, SR: 0.18, SSR: 0.02, UR: 0.00 },
    2: { R: 0.50, SR: 0.35, SSR: 0.12, UR: 0.03 },
    3: { R: 0.30, SR: 0.40, SSR: 0.20, UR: 0.10 }
};

const RARITY_CONFIG: Record<WorkerRarity, { maxTraits: number, maxStartLevel: number, color: string }> = {
    'R':   { maxTraits: 1, maxStartLevel: 1,  color: 'green' },
    'SR':  { maxTraits: 2, maxStartLevel: 3,  color: 'purple' },
    'SSR': { maxTraits: 3, maxStartLevel: 5,  color: 'gold' },
    'UR':  { maxTraits: 4, maxStartLevel: 10, color: 'red' }
};

// --- PROFILE GENERATION HELPERS ---

const pickRandom = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const generateLocalProfile = (personality: string, traits: string[], rpg: any): WorkerProfile => {
    // 1. MBTI from DB Definition or Fallback
    const def = PERSONALITY_DEFS[personality];
    const options = def?.mbtiOptions && def.mbtiOptions.length > 0 
        ? def.mbtiOptions 
        : ['ISTJ', 'ISFJ', 'ESTJ', 'ESFJ']; // Fallback if DB data missing
    
    const mbti = pickRandom(options) + (Math.random() > 0.5 ? '-A' : '-T');

    return {
        mbti
    };
};

export const generateCandidates = (count: number, day: number, tavernLevel: number = 1): WorkerData[] => {
    const candidates: WorkerData[] = [];
    const rates = TAVERN_RATES[tavernLevel] || TAVERN_RATES[1];

    const dialectKeys = Object.keys(DIALECTS);
    const goalKeys = Object.keys(LIFE_GOALS);
    const seasons: SeasonType[] = [SeasonType.SPRING, SeasonType.SUMMER, SeasonType.AUTUMN, SeasonType.WINTER];

    for (let i = 0; i < count; i++) {
        // 1. Roll Rarity
        const roll = Math.random();
        let rarity: WorkerRarity = 'R';
        if (roll < rates.UR) rarity = 'UR';
        else if (roll < rates.UR + rates.SSR) rarity = 'SSR';
        else if (roll < rates.UR + rates.SSR + rates.SR) rarity = 'SR';
        
        const config = RARITY_CONFIG[rarity];

        // 2. Roll Basic Info (Updated Naming Logic)
        const gender = Math.random() > 0.5 ? '男' : '女';
        const surname = pickRandom(BIO_DATA.surnames);
        
        const isDoubleName = Math.random() > 0.5;
        const namePool = gender === '男' 
            ? (isDoubleName ? BIO_DATA.male.double : BIO_DATA.male.single)
            : (isDoubleName ? BIO_DATA.female.double : BIO_DATA.female.single);
        
        const givenName = pickRandom(namePool);
        const name = `${surname}${givenName}`;
        
        const age = Math.floor(Math.random() * (55 - 18) + 18);
        const height = gender === '男' ? Math.floor(Math.random() * (190 - 165) + 165) : Math.floor(Math.random() * (175 - 150) + 150);
        const weight = Math.floor((height - 100) * (Math.random() * 0.4 + 0.8));
        const hairColor = BIO_DATA.hairColors[Math.floor(Math.random() * BIO_DATA.hairColors.length)];
        
        // Birthday Logic
        const birthday = {
            season: pickRandom(seasons),
            day: Math.floor(Math.random() * 10) + 1 // Assuming 10 days per season
        };

        // 3. Traits (Min to maxTraits)
        // Ensure higher rarities have minimum traits
        let minTraits = 0;
        if (rarity === 'UR') minTraits = 3;
        else if (rarity === 'SSR') minTraits = 2;
        else if (rarity === 'SR') minTraits = 1;

        const traitCount = Math.floor(Math.random() * (config.maxTraits - minTraits + 1)) + minTraits;
        const traits: string[] = [];
        while(traits.length < traitCount) {
            const t = getRandomTrait();
            if (!traits.includes(t)) traits.push(t);
        }

        const maxSatiety = calculateMaxSatiety(traits);
        
        // 4. Starting Level (1 to maxStartLevel)
        const startLevel = Math.floor(Math.random() * config.maxStartLevel) + 1;
        
        // 5. Cost Calculation
        // Base 100 + Rarity Bonus + Level Bonus + Trait Bonus
        const rarityCost = rarity === 'UR' ? 2000 : (rarity === 'SSR' ? 800 : (rarity === 'SR' ? 300 : 0));
        const levelCost = (startLevel - 1) * 50;
        const recruitCost = 100 + rarityCost + levelCost + (traits.length * 50) + Math.floor(Math.random() * 20);

        const avatarRef = Math.floor(Math.random() * 39) + 1;
        const likedTags = getRandomTags(Math.random() > 0.5 ? 2 : 1);
        const dislikedTags = getRandomTags(1, likedTags);
        
        // RPG Data Init
        const rpgData = createInitialRPGData('NOVICE');
        rpgData.level = startLevel;
        // Grant attribute points for higher starting levels (2 points per level gained)
        rpgData.pendingPoints = (startLevel - 1) * 2;

        const personality = getRandomPersonality();
        const profile = generateLocalProfile(personality, traits, rpgData);

        // Narrative Init
        const styleId = dialectKeys[Math.floor(Math.random() * dialectKeys.length)];
        const lifeGoalId = goalKeys[Math.floor(Math.random() * goalKeys.length)];

        candidates.push({
            id: `WK-${Date.now()}-${i}`,
            name,
            assignedCellId: null,
            homeCellId: null,
            personality,
            rarity,
            profile, // NEW: Profile with MBTI
            gender,
            age,
            birthday, // NEW: Birthday
            height,
            weight,
            hairColor,
            traits,
            recruitCost,
            avatarRef, 
            stamina: 10 + (Math.floor(startLevel/2)), // Bonus stamina for high level
            maxStamina: 10 + (Math.floor(startLevel/2)),
            satiety: maxSatiety,
            maxSatiety: maxSatiety,
            starvationDays: 0,
            health: 100,
            maxHealth: 100,
            mood: 80,
            consecutiveWorkDays: 0,
            daysEmployed: 0, // NEW: Init tenure
            status: 'ACTIVE',
            favoriteFood: getRandomFood(),
            likedTags,
            dislikedTags,
            diaryHistory: [{ day: day, content: "在酒馆等待工作机会。" }],
            statHistory: [], // NEW: Init stat history
            rpg: rpgData,
            narrative: {
                styleId,
                lifeGoalId,
                unlockedFragments: [],
                triggerHistory: [],
                relationships: {},
                following: [],
                lifeGoalProgress: 0,
                tastedFoods: [],
                stats: {
                    buildingsBuilt: 0,
                    expeditionsCompleted: 0,
                    artifactsFound: 0
                }
            }
        });
    }
    return candidates;
};

export const hireWorker = (state: GameState, candidateId: string): { success: boolean; newState: GameState; message: string } => {
    const candidateIndex = state.candidates.findIndex(c => c.id === candidateId);
    if (candidateIndex === -1) return { success: false, newState: state, message: "该候选人已离开或不存在。" };
    const candidate = state.candidates[candidateIndex];
    if (state.resources.gold < candidate.recruitCost) return { success: false, newState: state, message: "资金不足，无法雇佣。" };
    if (state.workers.length >= state.resources.maxPopulation) return { success: false, newState: state, message: "住房上限已满，请建造/升级更多木屋。" };
    
    const newCandidates = [...state.candidates];
    newCandidates.splice(candidateIndex, 1);

    // --- NEPO (关系户) LOGIC ---
    let extraGold = 0;
    let extraMsg = "";
    if (candidate.personality === 'NEPO') {
        extraGold = Math.floor(Math.random() * 401) + 100; // 100-500
        extraMsg = ` (自带资金 $${extraGold})`;
    }

    const newWorker = { 
        ...candidate, 
        id: `WK-${Date.now().toString().slice(-6)}`, 
        daysEmployed: 0, // Ensure it is initialized
        diaryHistory: [{ day: state.day, content: "入职第一天。希望能吃饱饭。" }],
        statHistory: [] // Reset logs on hire
    };

    return {
        success: true,
        newState: {
            ...state,
            candidates: newCandidates,
            workers: [...state.workers, newWorker],
            resources: { 
                ...state.resources, 
                gold: state.resources.gold - candidate.recruitCost + extraGold, 
                population: state.workers.length + 1 
            }
        },
        message: `成功雇佣了 ${newWorker.name}。${extraMsg}`
    };
};

export const recruitWorker = (state: GameState) => hireWorker(state, '');

export const dismissWorker = (state: GameState, workerId: string): { success: boolean; newState: GameState; message: string } => {
    const workerIndex = state.workers.findIndex(w => w.id === workerId);
    if (workerIndex === -1) return { success: false, newState: state, message: "员工不存在。" };
    const worker = state.workers[workerIndex];

    // --- NEPO (关系户) CHECK ---
    if (worker.personality === 'NEPO') {
        return { success: false, newState: state, message: "无法解雇：该员工是关系户，后台很硬。" };
    }

    let newGrid = state.grid.map(row => row.map(cell => {
        let c = { ...cell };
        if (c.workerId === workerId) c.workerId = null;
        if (c.workerIds) c.workerIds = c.workerIds.filter(id => id !== workerId);
        if (c.residentIds) c.residentIds = c.residentIds.filter(id => id !== workerId);
        
        // Legacy fallback: if workerIds is empty but workerId was set, clear it.
        // If workerIds still has people, update workerId to the first one (leader)
        if (c.workerIds && c.workerIds.length > 0) {
            c.workerId = c.workerIds[0];
        } else {
            c.workerId = null;
        }

        return c;
    }));
    const newWorkers = state.workers.filter(w => w.id !== workerId);
    return {
        success: true,
        newState: { ...state, grid: newGrid, workers: newWorkers, resources: { ...state.resources, population: newWorkers.length } },
        message: `员工 ${worker.name} 已已被解雇。`
    };
};

export const renameWorker = (state: GameState, workerId: string, newName: string): { success: boolean; newState: GameState } => {
    const newWorkers = state.workers.map(w => {
        if (w.id === workerId) return { ...w, name: newName };
        return w;
    });
    return { success: true, newState: { ...state, workers: newWorkers } };
};

export const manualFeedWorker = (state: GameState, workerId: string, foodType: ItemType): { success: boolean; newState: GameState; message: string } => {
    const workerIndex = state.workers.findIndex(w => w.id === workerId);
    if (workerIndex === -1) return { success: false, newState: state, message: "员工不存在" };
    if ((state.resources.inventory[foodType] || 0) <= 0) return { success: false, newState: state, message: "物品库存不足" };
    const w = state.workers[workerIndex];
    const itemDef = ITEMS[foodType];
    const isMedicine = itemDef.category === ItemCategory.MEDICINE;
    let newInventory = { ...state.resources.inventory };
    newInventory[foodType] = (newInventory[foodType] || 0) - 1;
    if (newInventory[foodType] === 0) delete newInventory[foodType];
    
    // Create new stats log
    const newLogs: StatLog[] = [];
    
    if (isMedicine) {
        let healAmount = itemDef.nutrition || 10;
        let inClinic = false;
        if (w.assignedCellId) {
            for(const row of state.grid) {
                for(const c of row) { if (c.id === w.assignedCellId && c.type === CellType.CLINIC) { inClinic = true; break; } }
            }
        }
        if (inClinic) healAmount = Math.ceil(healAmount * 1.2);
        const newHealth = Math.min(w.maxHealth, w.health + healAmount);
        let newStatus = w.status;
        if (newHealth > 30 && w.status === 'HOSPITALIZED') newStatus = 'ACTIVE'; 
        
        newLogs.push({ day: state.day, type: 'HEALTH', change: healAmount, reason: `治疗 (${itemDef.name})` });

        const newWorkers = [...state.workers];
        newWorkers[workerIndex] = { 
            ...w, 
            health: newHealth, 
            status: newStatus, 
            diaryHistory: [{ day: state.day, content: `接受了治疗 (${ITEMS[foodType].name})，感觉好多了。` }, ...w.diaryHistory].slice(0, 10),
            statHistory: [...newLogs, ...(w.statHistory || [])].slice(0, 50)
        };
        return { success: true, newState: { ...state, workers: newWorkers, resources: { ...state.resources, inventory: newInventory, storageUsed: state.resources.storageUsed - 1 } }, message: `治疗成功，恢复了 ${healAmount} 点健康。` };
    }
    if (w.satiety >= w.maxSatiety) return { success: false, newState: state, message: "员工已经吃饱了" };
    const nutrition = itemDef.nutrition || 1;
    const isFav = w.favoriteFood === foodType;
    const itemTags = itemDef.tags || [];
    const likedMatches = itemTags.filter(t => w.likedTags?.includes(t)).length;
    const dislikedMatches = itemTags.filter(t => w.dislikedTags?.includes(t)).length;
    let satietyGain = nutrition;
    if (isFav) satietyGain += 2;
    const newSatiety = Math.min(w.maxSatiety, w.satiety + satietyGain);
    let moodBoost = 0;
    let feedback = "";
    if (isFav) { moodBoost += 10; feedback = `吃到最爱的${itemDef.name}，开心！`; } 
    else if (likedMatches > 0) { moodBoost += 5 * likedMatches; feedback = `这正合我口味！(+${moodBoost}心情)`; } 
    else if (dislikedMatches > 0) { moodBoost -= 5 * dislikedMatches; feedback = `我不喜欢这个味道...`; } 
    else { moodBoost += 1; feedback = `吃了${itemDef.name}。`; }
    if (itemDef.rarity && itemDef.rarity !== 'COMMON') moodBoost += 5;
    const newMood = Math.max(0, Math.min(100, (w.mood || 50) + moodBoost));
    
    newLogs.push({ day: state.day, type: 'SATIETY', change: satietyGain, reason: `喂食 ${itemDef.name}` });
    if (moodBoost !== 0) newLogs.push({ day: state.day, type: 'MOOD', change: moodBoost, reason: `食物口味 (${itemDef.name})` });

    const newWorkers = [...state.workers];
    newWorkers[workerIndex] = { 
        ...w, 
        satiety: newSatiety, 
        mood: newMood, 
        starvationDays: 0, 
        diaryHistory: [{ day: state.day, content: feedback }, ...w.diaryHistory].slice(0, 10),
        statHistory: [...newLogs, ...(w.statHistory || [])].slice(0, 50)
    };
    return { success: true, newState: { ...state, workers: newWorkers, resources: { ...state.resources, inventory: newInventory, storageUsed: state.resources.storageUsed - 1 } }, message: `喂食成功。${feedback}` };
};

export const praiseWorker = (state: GameState, workerId: string): { success: boolean; newState: GameState; message: string } => {
    const workerIndex = state.workers.findIndex(w => w.id === workerId);
    if (workerIndex === -1) return { success: false, newState: state, message: "员工不存在" };
    if (state.resources.stamina < 5) return { success: false, newState: state, message: "体力不足 (需要5点)" };
    const w = state.workers[workerIndex];
    if (w.mood >= 100) return { success: false, newState: state, message: "员工心情已经很好了" };
    
    // --- REBEL (刺头) LOGIC ---
    let moodGain = 5;
    let msgSuffix = "";
    if (w.personality === 'REBEL') {
        moodGain = 10;
        msgSuffix = " (刺头性格生效: 心情加倍)";
    }

    const newMood = Math.min(100, w.mood + moodGain);
    const newWorkers = [...state.workers];
    const newLog: StatLog = { day: state.day, type: 'MOOD', change: moodGain, reason: '受到夸奖' };

    newWorkers[workerIndex] = { 
        ...w, 
        mood: newMood, 
        diaryHistory: [{ day: state.day, content: "老板今天夸奖了我！" }, ...w.diaryHistory].slice(0, 10),
        statHistory: [newLog, ...(w.statHistory || [])].slice(0, 50)
    };
    return { success: true, newState: { ...state, resources: { ...state.resources, stamina: state.resources.stamina - 5 }, workers: newWorkers }, message: `夸奖成功，心情 +${moodGain}。${msgSuffix}` };
};

// ... assign/remove functions ...
export const assignWorkerToCell = (state: GameState, cellId: string, specificWorkerId?: string): { success: boolean; newState: GameState; message: string } => {
    // Redirect to Master if it's a merged building
    let targetCellId = cellId;
    let rawCell = null;
    for(let r=0; r<state.grid.length; r++) {
        for(let c=0; c<state.grid[0].length; c++) {
            if (state.grid[r][c].id === cellId) { rawCell = state.grid[r][c]; break; }
        }
        if (rawCell) break;
    }
    if (rawCell?.mergeData && !rawCell.mergeData.isMaster && rawCell.mergeData.masterId) {
        targetCellId = rawCell.mergeData.masterId;
    }

    let cell = null;
    let cellX = -1, cellY = -1;
    for(let r=0; r<state.grid.length; r++) {
        for(let c=0; c<state.grid[0].length; c++) {
            if (state.grid[r][c].id === targetCellId) { cell = state.grid[r][c]; cellX = c; cellY = r; break; }
        }
        if (cell) break;
    }
    if (!cell) return { success: false, newState: state, message: "地块错误。" };

    const def = BUILDINGS[cell.type];
    const baseCap = def ? def.workerCapacity : 0;
    const mergeSize = cell.mergeData ? (cell.mergeData.width * cell.mergeData.height) : 1;
    const maxCapacity = baseCap * mergeSize;

    if (maxCapacity === 0) return { success: false, newState: state, message: "该建筑无法分配员工。" };

    const currentWorkers = cell.workerIds || (cell.workerId ? [cell.workerId] : []);
    if (currentWorkers.length >= maxCapacity) {
        return { success: false, newState: state, message: `该建筑人员已满 (${maxCapacity}/${maxCapacity})。` };
    }

    // NEW LOGIC: Require specific worker ID
    if (!specificWorkerId) {
        return { success: false, newState: state, message: "请指定要分配的员工。" };
    }

    const workerIndex = state.workers.findIndex(w => w.id === specificWorkerId);
    if (workerIndex === -1) return { success: false, newState: state, message: "员工不存在。" };
    
    const worker = state.workers[workerIndex];
    if (worker.assignedCellId) return { success: false, newState: state, message: "该员工已有工作，请先从原岗位撤回。" };
    
    if (worker.status === 'UNPAID') return { success: false, newState: state, message: "该员工因被拖欠工资拒绝工作。" };
    if (cell.type !== CellType.CLINIC && (worker.health <= 30 || worker.status === 'HOSPITALIZED')) return { success: false, newState: state, message: "该员工病重，无法从事该工作！" };
    if (worker.satiety <= 0) return { success: false, newState: state, message: "该员工因极度饥饿无法工作！" };

    const newWorkers = [...state.workers];
    newWorkers[workerIndex] = { ...worker, assignedCellId: targetCellId };

    const newGrid = state.grid.map(row => row.map(c => ({...c})));
    const newWorkerList = [...currentWorkers, worker.id];
    newGrid[cellY][cellX] = { 
        ...cell, 
        workerIds: newWorkerList, 
        workerId: newWorkerList[0]
    };

    return { 
        success: true, 
        newState: { ...state, workers: newWorkers, grid: newGrid }, 
        message: `员工 ${worker.name} 已加入 ${def?.name || '建筑'}。` 
    };
};

export const removeWorkerFromCell = (state: GameState, workerId: string): { success: boolean; newState: GameState; message: string; removedCellId?: string } => {
    const workerIndex = state.workers.findIndex(w => w.id === workerId);
    if (workerIndex === -1) return { success: false, newState: state, message: "员工不存在。" };
    
    const worker = state.workers[workerIndex];
    const initialCellId = worker.assignedCellId;
    
    if (!initialCellId) return { success: false, newState: state, message: "该员工当前没有工作。" };

    // Redirect to Master if needed
    let targetCellId = initialCellId;
    let rawCell = null;
    for(let r=0; r<state.grid.length; r++) {
        for(let c=0; c<state.grid[0].length; c++) {
            if (state.grid[r][c].id === initialCellId) { rawCell = state.grid[r][c]; break; }
        }
        if (rawCell) break;
    }
    if (rawCell?.mergeData && !rawCell.mergeData.isMaster && rawCell.mergeData.masterId) {
        targetCellId = rawCell.mergeData.masterId;
    }

    let cellX = -1, cellY = -1;
    for(let r=0; r<state.grid.length; r++) {
        for(let c=0; c<state.grid[0].length; c++) {
            if (state.grid[r][c].id === targetCellId) { cellX = c; cellY = r; break; }
        }
        if (cellX !== -1) break;
    }

    const newWorkers = [...state.workers];
    newWorkers[workerIndex] = { ...worker, assignedCellId: null, consecutiveWorkDays: 0 };

    const newGrid = state.grid.map(row => row.map(c => ({...c})));
    if (cellX !== -1 && cellY !== -1) {
        const cell = newGrid[cellY][cellX];
        const currentWorkers = cell.workerIds || (cell.workerId ? [cell.workerId] : []);
        const newWorkerList = currentWorkers.filter(id => id !== workerId);
        
        newGrid[cellY][cellX] = {
            ...cell,
            workerIds: newWorkerList,
            workerId: newWorkerList.length > 0 ? newWorkerList[0] : null
        };
    }

    return { 
        success: true, 
        newState: { ...state, workers: newWorkers, grid: newGrid }, 
        message: `${worker.name} 已撤离岗位。`,
        removedCellId: targetCellId || undefined
    };
};

export const toggleWorkerAssignment = (state: GameState, cellId: string): { success: boolean; newState: GameState; message: string } => {
    // Redirect to Master if needed for capacity check
    let targetCellId = cellId;
    let rawCell = null;
    for(let r=0; r<state.grid.length; r++) {
        for(let c=0; c<state.grid[0].length; c++) {
            if (state.grid[r][c].id === cellId) { rawCell = state.grid[r][c]; break; }
        }
        if (rawCell) break;
    }
    if (rawCell?.mergeData && !rawCell.mergeData.isMaster && rawCell.mergeData.masterId) {
        targetCellId = rawCell.mergeData.masterId;
    }

    let cell = null;
    for(let r=0; r<state.grid.length; r++) {
        for(let c=0; c<state.grid[0].length; c++) {
            if (state.grid[r][c].id === targetCellId) { cell = state.grid[r][c]; break; }
        }
        if (cell) break;
    }
    if (!cell) return { success: false, newState: state, message: "地块错误。" };

    const def = BUILDINGS[cell.type];
    const mergeSize = cell.mergeData ? (cell.mergeData.width * cell.mergeData.height) : 1;
    const maxCapacity = (def?.workerCapacity || 0) * mergeSize;
    const currentWorkers = cell.workerIds || (cell.workerId ? [cell.workerId] : []);

    if (maxCapacity === 1 && currentWorkers.length === 1) {
        return removeWorkerFromCell(state, currentWorkers[0]);
    }

    if (currentWorkers.length < maxCapacity) {
        const worker = state.workers.find(w => !w.assignedCellId && w.status === 'ACTIVE');
        if (worker) {
            return assignWorkerToCell(state, targetCellId, worker.id);
        }
        return { success: false, newState: state, message: "没有空闲员工。" };
    } else {
        return { success: false, newState: state, message: "该建筑人员已满。请在右侧面板管理。" };
    }
};
