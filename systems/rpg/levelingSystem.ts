
import { WorkerData, WorkerRPGData } from '../../types';
import { generateBaseStats } from './rpgSystem';

// 基础经验增量：控制升级节奏的核心常数
const BASE_XP_REQ = 100;
const XP_PER_LEVEL_INC = 30;

/**
 * 计算下一级所需的经验值
 * Formula: 100 + (Level * 30)
 * Linear growth ensures the late game isn't impossible, but requires consistent effort.
 */
export const getNextLevelXp = (level: number): number => {
    return BASE_XP_REQ + (level * XP_PER_LEVEL_INC);
};

/**
 * 获得经验并处理升级
 * Returns updated worker and a boolean indicating if level up occurred
 */
export const gainExperience = (worker: WorkerData, amount: number): { newWorker: WorkerData, leveledUp: boolean, levelsGained: number } => {
    let { rpg } = worker;
    if (!rpg) {
        // Initialize if missing (Fallback)
        rpg = {
            level: 1,
            exp: 0,
            pendingPoints: 0,
            jobId: 'NOVICE',
            baseStats: generateBaseStats(),
            equipment: { mainHand: null, offHand: null, head: null, body: null, accessory1: null, accessory2: null },
            activeSkills: [],
            passiveSkills: []
        };
    }

    let newExp = rpg.exp + amount;
    let currentLevel = rpg.level;
    let currentPendingPoints = rpg.pendingPoints || 0;
    let levelsGained = 0;
    
    // Level Cap
    const MAX_LEVEL = 50;
    if (currentLevel >= MAX_LEVEL) {
        return { newWorker: { ...worker, rpg: { ...rpg, exp: 0 } }, leveledUp: false, levelsGained: 0 };
    }

    // Process Level Up(s)
    let req = getNextLevelXp(currentLevel);
    while (newExp >= req && currentLevel < MAX_LEVEL) {
        newExp -= req;
        currentLevel++;
        levelsGained++;
        // 升级奖励：每级2点
        currentPendingPoints += 2;
        req = getNextLevelXp(currentLevel);
    }

    // Return updated structure
    return {
        newWorker: {
            ...worker,
            rpg: {
                ...rpg,
                level: currentLevel,
                exp: newExp,
                pendingPoints: currentPendingPoints
            }
        },
        leveledUp: levelsGained > 0,
        levelsGained
    };
};

/**
 * 计算某操作的基础 XP 收益
 */
export const getActionXpReward = (actionType: 'FARM' | 'CRAFT' | 'BUILD' | 'GATHER' | 'INTERACT'): number => {
    switch (actionType) {
        case 'BUILD': return 50; // High effort
        case 'CRAFT': return 20; // Medium effort
        case 'FARM': return 10;  // Standard daily
        case 'GATHER': return 10;
        case 'INTERACT': return 15; // Animal care
        default: return 5;
    }
};
