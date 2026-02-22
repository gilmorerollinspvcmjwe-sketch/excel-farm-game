/**
 * 游客系统配置
 * 
 * [收入平衡调整]
 * 所有收入相关数值已减少为原来的1/10
 * 确保游客经济不会破坏游戏平衡
 */

import { VisitorConfig } from '../type/visitor';

/**
 * 游客系统默认配置
 */
export const DEFAULT_VISITOR_CONFIG: VisitorConfig = {
    generation: {
        baseVisitorCount: 2,  // 减少基础游客数
        maxVisitorsPerDay: 20, // 减少最大游客数
        infrastructureMultiplier: 0.3,
        beautyMultiplier: 0.2
    },
    
    rarity: {
        R: 0.75,      // 75%
        SR: 0.18,     // 18%
        SSR: 0.05,    // 5%
        UR: 0.02      // 2%
    },
    
    economy: {
        baseTaxRate: 0.1
    },
    
    satisfaction: {
        baseSatisfaction: 50,
        maxSatisfaction: 100,
        minSatisfaction: 0,
        serviceWeight: 0.4,
        waitTimeWeight: 0.2,
        spendingWeight: 0.2,
        interestMatchWeight: 0.2
    },
    
    recruitment: {
        baseRecruitmentChance: 0.3,
        satisfactionThreshold: 80,
        minStayDaysForRecruitment: 2
    }
};

/**
 * 稀有度配置
 * 收入倍率已调整为原来的1/10
 */
export const RARITY_CONFIG: Record<string, {
    name: string;
    color: string;
    baseMultiplier: number;  // 消费倍率
    minSalary: number;
    maxSalary: number;
    startLevel: number;
}> = {
    R: {
        name: '普通',
        color: '#808080',
        baseMultiplier: 1.0,
        minSalary: 4,
        maxSalary: 8,
        startLevel: 1
    },
    SR: {
        name: '稀有',
        color: '#4169E1',
        baseMultiplier: 1.2,
        minSalary: 6,
        maxSalary: 12,
        startLevel: 3
    },
    SSR: {
        name: '史诗',
        color: '#9370DB',
        baseMultiplier: 1.5,
        minSalary: 8,
        maxSalary: 16,
        startLevel: 5
    },
    UR: {
        name: '传说',
        color: '#FFD700',
        baseMultiplier: 2.0,
        minSalary: 12,
        maxSalary: 24,
        startLevel: 10
    }
};

/**
 * 游客停留天数配置
 */
export const STAY_DAYS_CONFIG = {
    min: 1,
    max: 5,  // 减少最大停留天数
    rarityBonus: {
        R: 0,
        SR: 1,
        SSR: 1,
        UR: 2
    }
};

/**
 * 建筑等级配置
 */
export const BUILDING_LEVEL_CONFIG = {
    maxLevel: 5,
    upgradeCostMultiplier: 1.5,
    capacityPerLevel: 0.2,
    qualityPerLevel: 10
};

/**
 * 收入倍率 - 调整为1/10
 */
export const REVENUE_MULTIPLIER = 0.1;
