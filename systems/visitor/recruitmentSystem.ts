/**
 * 招募逻辑系统
 *
 * [设计原则]
 * 处理游客招募的完整流程，包括条件检查、成本计算、状态转换
 * 与 recruitmentGenerator.ts 配合，前者负责生成候选人，本文件负责招募逻辑
 */

import {
    VisitorData,
    RecruitmentResult,
    RecruitmentError,
    RecruitCandidate
} from '../../type/visitor';
import { WorkerData } from '../../type/systems';
import { GameState } from '../../type/state';
import { calculateWorkerSalary } from '../workers/utils';
import { RARITY_CONFIG, DEFAULT_VISITOR_CONFIG } from '../../config/visitorConfig';

/**
 * 招募检查结果的接口定义
 */
export interface RecruitmentCheckResult {
    /** 是否通过检查 */
    canRecruit: boolean;
    /** 错误类型（如果有） */
    error?: RecruitmentError;
    /** 错误消息 */
    message?: string;
}

/**
 * 招募配置常量
 * 注意：扩展了类型定义中缺少的字段
 */
const RECRUITMENT_CONFIG = {
    maxDailyRecruits: 3,
    maxConcurrentRecruits: 5,
    baseRecruitmentCost: 100,
    rarityMultipliers: { R: 1, SR: 1.5, SSR: 2.5, UR: 5 },
    satisfactionThreshold: 80,
    minStayDays: 2,
    baseRecruitmentChance: 0.3
};

/**
 * 检查游客是否可招募
 * @param visitor 游客数据
 * @returns 是否可招募
 */
export function checkRecruitmentEligibility(visitor: VisitorData): boolean {
    // 检查满意度阈值
    if (visitor.satisfaction < RECRUITMENT_CONFIG.satisfactionThreshold) {
        return false;
    }

    // 检查最小停留天数
    if (visitor.stayDays < RECRUITMENT_CONFIG.minStayDays) {
        return false;
    }

    // 计算招募概率
    // 基础概率30%，满意度每超过80增加2%
    const excessSatisfaction = Math.max(0, visitor.satisfaction - 80);
    const recruitmentChance = RECRUITMENT_CONFIG.baseRecruitmentChance + (excessSatisfaction * 0.02);

    // 随机概率检查
    return Math.random() < recruitmentChance;
}

/**
 * 检查玩家是否满足招募条件
 * @param state 游戏状态
 * @param cost 招募成本
 * @returns 招募检查结果
 */
export function checkPlayerRequirements(
    state: GameState,
    cost: number
): RecruitmentCheckResult {
    // 检查金币是否足够
    if (state.resources.gold < cost) {
        return {
            canRecruit: false,
            error: RecruitmentError.INSUFFICIENT_GOLD,
            message: `金币不足，需要 ${cost} 金币`
        };
    }

    // 检查每日招募上限
    if (!checkDailyRecruitLimit(state)) {
        return {
            canRecruit: false,
            error: RecruitmentError.DAILY_LIMIT_REACHED,
            message: `已达到每日招募上限 (${RECRUITMENT_CONFIG.maxDailyRecruits} 人)`
        };
    }

    // 检查同时招募上限
    if (!checkConcurrentRecruitLimit(state)) {
        return {
            canRecruit: false,
            error: RecruitmentError.CONCURRENT_LIMIT_REACHED,
            message: `已达到同时招募上限 (${RECRUITMENT_CONFIG.maxConcurrentRecruits} 人)`
        };
    }

    return { canRecruit: true };
}

/**
 * 计算招募成本
 * @param visitor 游客数据
 * @returns 招募所需金币
 */
export function calculateRecruitmentCost(visitor: VisitorData): number {
    // 基础成本
    let cost = RECRUITMENT_CONFIG.baseRecruitmentCost;

    // 稀有度倍率
    const rarityMultiplier = RECRUITMENT_CONFIG.rarityMultipliers[visitor.rarity] || 1;
    cost *= rarityMultiplier;

    // 特质成本：每个特质50金币
    const traitCost = (visitor.traits?.length || 0) * 50;
    cost += traitCost;

    // 等级成本：(等级-1) * 30
    const level = visitor.rpg?.level || 1;
    const levelCost = (level - 1) * 30;
    cost += levelCost;

    return Math.floor(cost);
}

/**
 * 计算起始薪资
 * @param visitor 游客数据
 * @returns 起始日薪
 */
export function calculateStartingSalary(visitor: VisitorData): number {
    // 基础薪资
    let baseSalary = 10;

    // 根据稀有度调整 - 使用RARITY_CONFIG中的薪资范围
    const rarityConfig = RARITY_CONFIG[visitor.rarity];
    if (rarityConfig) {
        // 使用稀有度配置中的薪资范围的中值
        const raritySalaryBonus = (rarityConfig.minSalary + rarityConfig.maxSalary) / 2;
        baseSalary += raritySalaryBonus;
    } else {
        // 如果找不到配置，使用默认值
        const defaultBonus: Record<string, number> = {
            'R': 6,
            'SR': 9,
            'SSR': 12,
            'UR': 18
        };
        baseSalary += defaultBonus[visitor.rarity] || 6;
    }

    // 根据等级调整
    const level = visitor.rpg?.level || 1;
    const levelBonus = (level - 1) * 2;
    baseSalary += levelBonus;

    // 特质加成：每个特质增加1金币
    const traitBonus = visitor.traits?.length || 0;
    baseSalary += traitBonus;

    return Math.floor(baseSalary);
}

/**
 * 处理招募流程
 * @param state 游戏状态
 * @param visitorId 游客ID
 * @returns 招募结果
 */
export function processRecruitment(
    state: GameState,
    visitorId: string
): RecruitmentResult {
    // 查找游客
    const visitor = state.visitors.find(v => v.id === visitorId);
    if (!visitor) {
        return {
            success: false,
            message: '找不到该游客',
            worker: null,
            cost: 0
        };
    }

    // 检查游客是否可招募
    if (!visitor.isRecruitable) {
        return {
            success: false,
            message: '该游客暂不可招募',
            worker: null,
            cost: 0
        };
    }

    // 计算招募成本
    const cost = calculateRecruitmentCost(visitor);

    // 检查玩家条件
    const playerCheck = checkPlayerRequirements(state, cost);
    if (!playerCheck.canRecruit) {
        return {
            success: false,
            message: playerCheck.message || '招募条件不满足',
            worker: null,
            cost: 0
        };
    }

    // 扣除金币
    const newGold = state.resources.gold - cost;

    // 转换游客为员工
    const worker = convertVisitorToWorker(visitor, state.day);

    // 更新游戏状态
    const updatedState: GameState = {
        ...state,
        resources: {
            ...state.resources,
            gold: newGold
        },
        workers: [...state.workers, worker],
        visitors: state.visitors.filter(v => v.id !== visitorId),
        recruitCandidates: state.recruitCandidates.filter(
            c => c.visitorId !== visitorId
        )
    };

    return {
        success: true,
        message: `成功招募 ${visitor.name}！`,
        worker,
        cost
    };
}

/**
 * 将游客转换为员工
 * @param visitor 游客数据
 * @param hiredDay 雇佣日期
 * @returns 员工数据
 */
export function convertVisitorToWorker(
    visitor: VisitorData,
    hiredDay: number
): WorkerData {
    // 生成新的员工ID
    const newWorkerId = `worker_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // 计算起始薪资
    const startingSalary = calculateStartingSalary(visitor);

    // 创建员工数据，保留所有WorkerData字段
    const worker: WorkerData = {
        // 基础信息
        id: newWorkerId,
        name: visitor.name,
        assignedCellId: null, // 新入职员工未分配工作
        homeCellId: null,     // 新入职员工未分配住宿
        personality: visitor.personality,
        rarity: visitor.rarity,
        gender: visitor.gender,
        age: visitor.age,
        birthday: visitor.birthday,
        height: visitor.height,
        weight: visitor.weight,
        hairColor: visitor.hairColor,
        traits: [...visitor.traits], // 复制特质数组
        recruitCost: startingSalary, // 使用计算的起始薪资
        avatarRef: visitor.avatarRef,

        // 档案信息
        profile: visitor.profile,
        narrative: visitor.narrative,

        // 体力系统
        stamina: visitor.stamina,
        maxStamina: visitor.maxStamina,

        // 饱腹系统
        satiety: visitor.satiety,
        maxSatiety: visitor.maxSatiety,
        starvationDays: visitor.starvationDays,

        // 健康与心情
        health: visitor.health,
        maxHealth: visitor.maxHealth,
        mood: visitor.mood,
        consecutiveWorkDays: 0, // 重置连续工作天数
        daysEmployed: 0,        // 新入职，雇佣天数为0

        status: 'ACTIVE',       // 新入职员工状态为活跃

        // 食物偏好
        favoriteFood: visitor.favoriteFood,
        likedTags: [...visitor.likedTags],
        dislikedTags: [...visitor.dislikedTags],

        // RPG数据
        rpg: {
            ...visitor.rpg,
            exp: visitor.rpg?.exp || 0 // 确保经验值存在
        },

        // 日记历史 - 初始化员工日记
        diaryHistory: [
            {
                day: hiredDay,
                content: `今天正式成为这里的员工。作为${visitor.rarity}级人才，我会努力工作的！`
            }
        ],

        // 状态历史
        statHistory: [],

        // 对话队列
        dialogueQueue: []
    };

    return worker;
}

/**
 * 检查每日招募限制
 * @param state 游戏状态
 * @returns 是否未达到限制
 */
export function checkDailyRecruitLimit(state: GameState): boolean {
    const dailyCount = getDailyRecruitCount(state);
    return dailyCount < RECRUITMENT_CONFIG.maxDailyRecruits;
}

/**
 * 检查同时招募限制
 * @param state 游戏状态
 * @returns 是否未达到限制
 */
export function checkConcurrentRecruitLimit(state: GameState): boolean {
    // 获取当前正在进行的招募数（如果有追踪的话）
    // 这里简化处理，基于员工总数和候选人数量来判断
    const currentWorkers = state.workers?.length || 0;
    const candidates = state.recruitCandidates?.length || 0;

    // 如果同时招募数超过限制，返回false
    return candidates < RECRUITMENT_CONFIG.maxConcurrentRecruits;
}

/**
 * 获取每日招募数量
 * @param state 游戏状态
 * @returns 今日已招募数量
 */
export function getDailyRecruitCount(state: GameState): number {
    // 从季节性统计中获取今日招募数
    if (state.currentSeasonStats && state.currentSeasonStats.workersHired) {
        return state.currentSeasonStats.workersHired;
    }

    // 如果没有统计数据，返回0
    return 0;
}

/**
 * 获取招募配置
 * @returns 招募配置
 */
export function getRecruitmentConfig() {
    return { ...RECRUITMENT_CONFIG };
}

/**
 * 获取游客的招募信息
 * @param visitor 游客数据
 * @returns 招募信息对象
 */
export function getVisitorRecruitmentInfo(visitor: VisitorData): {
    cost: number;
    salary: number;
    isEligible: boolean;
    eligibilityReason: string;
} {
    const cost = calculateRecruitmentCost(visitor);
    const salary = calculateStartingSalary(visitor);

    let isEligible = true;
    const reasons: string[] = [];

    if (visitor.satisfaction < RECRUITMENT_CONFIG.satisfactionThreshold) {
        isEligible = false;
        reasons.push(`满意度不足 (${visitor.satisfaction}/${RECRUITMENT_CONFIG.satisfactionThreshold})`);
    }

    if (visitor.stayDays < RECRUITMENT_CONFIG.minStayDays) {
        isEligible = false;
        reasons.push(`停留天数不足 (${visitor.stayDays}/${RECRUITMENT_CONFIG.minStayDays}天)`);
    }

    if (!visitor.isRecruitable) {
        isEligible = false;
        reasons.push('该游客暂不可招募');
    }

    return {
        cost,
        salary,
        isEligible,
        eligibilityReason: reasons.join(', ') || '满足所有条件'
    };
}

/**
 * 批量检查游客招募资格
 * @param visitors 游客列表
 * @returns 可招募的游客列表
 */
export function filterRecruitableVisitors(visitors: VisitorData[]): VisitorData[] {
    return visitors.filter(visitor => {
        return visitor.satisfaction >= RECRUITMENT_CONFIG.satisfactionThreshold &&
               visitor.stayDays >= RECRUITMENT_CONFIG.minStayDays &&
               visitor.isRecruitable;
    });
}

/**
 * 计算招募成功率
 * @param visitor 游客数据
 * @returns 成功率 (0-1)
 */
export function calculateRecruitmentSuccessRate(visitor: VisitorData): number {
    let baseRate = RECRUITMENT_CONFIG.baseRecruitmentChance;

    // 满意度加成
    const excessSatisfaction = Math.max(0, visitor.satisfaction - RECRUITMENT_CONFIG.satisfactionThreshold);
    baseRate += excessSatisfaction * 0.02;

    // 稀有度修正
    const rarityModifiers: Record<string, number> = {
        'R': 0.1,
        'SR': 0,
        'SSR': -0.1,
        'UR': -0.2
    };
    baseRate += rarityModifiers[visitor.rarity] || 0;

    // 停留天数加成（超过最低要求的天数）
    const extraDays = visitor.stayDays - RECRUITMENT_CONFIG.minStayDays;
    baseRate += extraDays * 0.05;

    // 限制在0-1之间
    return Math.max(0, Math.min(1, baseRate));
}
