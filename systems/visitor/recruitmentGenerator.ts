/**
 * 游客招募系统
 *
 * [设计原则]
 * 游客 = 未被招募的员工
 * 招募时直接复用游客的WorkerData属性，无需额外生成特质
 * 薪资计算复用 calculateWorkerSalary 函数
 */

import { VisitorData, RecruitCandidate } from '../../type/visitor';
import { WorkerData } from '../../type/systems';
import { GameState } from '../../type/state';
import { calculateWorkerSalary } from '../workers/utils';
import { RARITY_CONFIG, DEFAULT_VISITOR_CONFIG } from '../../config/visitorConfig';

/**
 * 生成招募候选人列表
 * @param state 游戏状态
 * @returns 候选人列表
 */
export function generateRecruitCandidates(state: GameState): RecruitCandidate[] {
    const candidates: RecruitCandidate[] = [];
    const visitors = state.visitors || [];

    visitors.forEach(visitor => {
        if (isRecruitable(visitor)) {
            const candidate = createRecruitCandidate(visitor, state);
            candidates.push(candidate);
        }
    });

    return candidates;
}

/**
 * 检查游客是否可招募
 * @param visitor 游客
 * @returns 是否可招募
 */
export function isRecruitable(visitor: VisitorData): boolean {
    // 基础条件检查
    if (visitor.satisfaction < DEFAULT_VISITOR_CONFIG.recruitment.satisfactionThreshold) {
        return false;
    }

    if (visitor.stayDays < DEFAULT_VISITOR_CONFIG.recruitment.minStayDaysForRecruitment) {
        return false;
    }

    // 随机招募概率
    const recruitChance = DEFAULT_VISITOR_CONFIG.recruitment.baseRecruitmentChance +
        (visitor.satisfaction - 80) * 0.01;

    return Math.random() < recruitChance;
}

/**
 * 创建招募候选人
 * @param visitor 游客
 * @param state 游戏状态
 * @returns 候选人
 */
export function createRecruitCandidate(
    visitor: VisitorData,
    state: GameState
): RecruitCandidate {
    // 复用现有薪资计算 - 游客已经是完整的WorkerData
    const salaryRequirement = calculateWorkerSalary(visitor);

    // 计算入职奖金
    const startingBonus = calculateStartingBonus(visitor.rarity);

    // 是否可协商
    const isNegotiable = visitor.satisfaction > 90;

    return {
        visitorId: visitor.id,
        visitor,
        salaryRequirement,
        startingBonus,
        isNegotiable,
        requirements: {
            reputation: calculateReputationRequirement(visitor.rarity),
            satisfactionThreshold: DEFAULT_VISITOR_CONFIG.recruitment.satisfactionThreshold
        },
        requiredGold: salaryRequirement + startingBonus,
        dailyRecruitLimit: 3,
        maxConcurrentRecruits: 5
    };
}

/**
 * 计算入职奖金
 * @param rarity 稀有度
 * @returns 奖金金额
 */
function calculateStartingBonus(rarity: string): number {
    const baseBonus = 100;
    const multiplier = RARITY_CONFIG[rarity].baseMultiplier;
    return Math.floor(baseBonus * multiplier);
}

/**
 * 计算声望要求
 * @param rarity 稀有度
 * @returns 声望要求
 */
function calculateReputationRequirement(rarity: string): number {
    const requirements: Record<string, number> = {
        'R': 0,
        'SR': 10,
        'SSR': 30,
        'UR': 50
    };
    return requirements[rarity] || 0;
}

/**
 * 将游客转换为正式员工（生成器版本）
 * 游客已经是完整的WorkerData，只需更新ID和状态
 * @param visitor 游客
 * @param candidate 候选人
 * @param hiredDay 雇佣天数
 * @returns 员工数据
 */
export function convertVisitorToWorkerFromGenerator(
    visitor: VisitorData,
    candidate: RecruitCandidate,
    hiredDay: number
): WorkerData {
    // 游客已经是完整的WorkerData，直接复用所有属性
    // 只需更新ID、入职日期和初始日记
    const worker: WorkerData = {
        ...visitor,
        id: `worker_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        daysEmployed: 0,
        diaryHistory: [
            { day: hiredDay, content: "入职第一天。希望能在这里找到归属感。" }
        ],
        statHistory: []
    };

    return worker;
}

/**
 * 获取招募候选人列表
 * @param state 游戏状态
 * @returns 候选人列表
 */
export function getRecruitCandidates(state: GameState): RecruitCandidate[] {
    return state.recruitCandidates || [];
}

/**
 * 更新招募候选人
 * @param state 游戏状态
 * @returns 更新后的状态
 */
export function updateRecruitCandidates(state: GameState): GameState {
    const candidates = generateRecruitCandidates(state);
    return {
        ...state,
        recruitCandidates: candidates
    };
}
