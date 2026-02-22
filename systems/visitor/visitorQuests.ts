/**
 * 游客任务系统
 *
 * 复用说明：
 * - 扩展现有 systems/questSystem.ts
 * - 复用 checkQuestProgress, acceptQuest, claimQuestReward 函数
 *
 * [暂存说明]
 * - 文化相关任务已暂存
 * - 未来文化系统实现后可添加文化任务
 */

import { GameState } from '../../type/state';
import {
    VisitorQuest,
    VisitorRequest,
    VisitorRequestType,
    VisitorData,
    QuestObjective,
    VisitorQuestReward
} from '../../type/visitor';
import { ItemType } from '../../type/enums';
import { createLogEntry } from './utils';

/**
 * 生成游客每日任务
 * @param state 游戏状态
 * @param currentDay 当前天数
 * @returns 更新后的状态
 */
export function generateDailyQuests(state: GameState, currentDay: number): GameState {
    const visitors = state.visitors || [];
    const existingQuests = state.visitorQuests || [];
    const newQuests: VisitorQuest[] = [];

    visitors.forEach(visitor => {
        // 检查是否已有任务
        const hasQuest = existingQuests.some(q => q.visitorId === visitor.id && q.status === 'ACTIVE');

        if (!hasQuest && Math.random() < 0.7) { // 70%概率生成任务
            const quest = createVisitorQuest(visitor, currentDay);
            newQuests.push(quest);
        }
    });

    return {
        ...state,
        visitorQuests: [...existingQuests, ...newQuests]
    };
}

/**
 * 创建游客任务
 * @param visitor 游客
 * @param currentDay 当前天数
 * @returns 任务
 */
function createVisitorQuest(visitor: VisitorData, currentDay: number): VisitorQuest {
    const questTypes: Array<'DAILY' | 'SPECIAL' | 'URGENT'> = ['DAILY', 'DAILY', 'DAILY', 'SPECIAL'];
    const questType = questTypes[Math.floor(Math.random() * questTypes.length)];

    const objectives = generateQuestObjectives(visitor);
    const rewards = generateQuestRewards(questType);

    return {
        id: `quest_${visitor.id}_${Date.now()}`,
        visitorId: visitor.id,
        questType,
        title: generateQuestTitle(objectives[0]),
        description: generateQuestDescription(objectives[0], visitor),
        objectives,
        rewards,
        deadlineDay: currentDay + 3,
        status: 'AVAILABLE'
    };
}

/**
 * 生成任务目标
 * @param visitor 游客
 * @returns 目标列表
 */
function generateQuestObjectives(visitor: VisitorData): QuestObjective[] {
    const objectiveTypes = ['VISIT_BUILDING', 'BUY_ITEM', 'REACH_SATISFACTION', 'SPEND_GOLD'];
    const type = objectiveTypes[Math.floor(Math.random() * objectiveTypes.length)];

    switch (type) {
        case 'VISIT_BUILDING':
            return [{
                type: 'VISITOR_SERVE',
                target: 'any',
                required: 1,
                current: 0
            }];
        case 'BUY_ITEM':
            return [{
                type: 'COLLECT',
                target: 'any_item',
                required: Math.floor(Math.random() * 3) + 1,
                current: 0
            }];
        case 'REACH_SATISFACTION':
            return [{
                type: 'VISITOR_SATISFY',
                target: visitor.id,
                required: 90,
                current: visitor.satisfaction
            }];
        case 'SPEND_GOLD':
            return [{
                type: 'SPEND',
                target: 'gold',
                required: (Math.floor(Math.random() * 5) + 1) * 100,
                current: visitor.moneySpent
            }];
        default:
            return [{
                type: 'VISITOR_SERVE',
                target: 'any',
                required: 1,
                current: 0
            }];
    }
}

/**
 * 生成任务奖励
 * @param questType 任务类型
 * @returns 奖励列表
 */
function generateQuestRewards(questType: string): VisitorQuestReward[] {
    const rewards: VisitorQuestReward[] = [];

    // 基础金币奖励
    const baseGold = questType === 'URGENT' ? 500 : questType === 'SPECIAL' ? 300 : 100;
    rewards.push({
        type: 'GOLD',
        value: baseGold + Math.floor(Math.random() * 100)
    });

    // 额外奖励
    if (Math.random() < 0.3) {
        rewards.push({
            type: 'REPUTATION',
            value: Math.floor(Math.random() * 10) + 5
        });
    }

    return rewards;
}

/**
 * 生成任务标题
 * @param objective 目标
 * @returns 标题
 */
function generateQuestTitle(objective: QuestObjective): string {
    const titles: Record<string, string[]> = {
        'VISITOR_SERVE': ['体验服务', '参观建筑', '享受设施'],
        'COLLECT': ['收集物品', '购买特产', '寻找材料'],
        'VISITOR_SATISFY': ['满意之旅', '完美体验', '愉快时光'],
        'SPEND': ['消费体验', '购物之旅', '支持本地']
    };

    const titleList = titles[objective.type] || ['帮助请求'];
    return titleList[Math.floor(Math.random() * titleList.length)];
}

/**
 * 生成任务描述
 * @param objective 目标
 * @param visitor 游客
 * @returns 描述
 */
function generateQuestDescription(objective: QuestObjective, visitor: VisitorData): string {
    switch (objective.type) {
        case 'VISITOR_SERVE':
            return `${visitor.name}希望体验您的服务设施。`;
        case 'COLLECT':
            return `${visitor.name}正在寻找特定的物品。`;
        case 'VISITOR_SATISFY':
            return `${visitor.name}希望获得更好的服务体验。`;
        case 'SPEND':
            return `${visitor.name}想要消费一定金额。`;
        default:
            return `${visitor.name}有一个请求需要帮助。`;
    }
}

/**
 * 接受任务
 * @param state 游戏状态
 * @param questId 任务ID
 * @returns 更新后的状态
 */
export function acceptVisitorQuest(state: GameState, questId: string): GameState {
    const quests = state.visitorQuests || [];
    const updatedQuests = quests.map(quest => {
        if (quest.id === questId) {
            return { ...quest, status: 'ACTIVE' as const };
        }
        return quest;
    });

    return {
        ...state,
        visitorQuests: updatedQuests
    };
}

/**
 * 更新任务进度
 * @param state 游戏状态
 * @param questId 任务ID
 * @param progress 进度
 * @returns 更新后的状态
 */
export function updateQuestProgress(
    state: GameState,
    questId: string,
    progress: Partial<QuestObjective>
): GameState {
    const quests = state.visitorQuests || [];
    const updatedQuests = quests.map(quest => {
        if (quest.id === questId && quest.status === 'ACTIVE') {
            const updatedObjectives = quest.objectives.map(obj => {
                if (obj.type === progress.type) {
                    return { ...obj, current: Math.min(obj.required, obj.current + (progress.current || 0)) };
                }
                return obj;
            });

            // 检查是否完成
            const isCompleted = updatedObjectives.every(obj => obj.current >= obj.required);

            return {
                ...quest,
                objectives: updatedObjectives,
                status: isCompleted ? 'COMPLETED' as const : quest.status
            };
        }
        return quest;
    });

    return {
        ...state,
        visitorQuests: updatedQuests
    };
}

/**
 * 完成任务并发放奖励
 * @param state 游戏状态
 * @param questId 任务ID
 * @returns 更新后的状态
 */
export function completeVisitorQuest(state: GameState, questId: string): GameState {
    const quests = state.visitorQuests || [];
    const quest = quests.find(q => q.id === questId);

    if (!quest || quest.status !== 'COMPLETED') {
        return state;
    }

    // 发放奖励
    let newGold = state.resources?.gold || 0;
    quest.rewards.forEach(reward => {
        if (reward.type === 'GOLD') {
            newGold += reward.value;
        }
    });

    // 更新任务状态
    const updatedQuests = quests.filter(q => q.id !== questId);

    // 记录日志
    const newLogs = [...state.logs];
    newLogs.push(createLogEntry(`完成任务: ${quest.title}`, 'success'));

    return {
        ...state,
        resources: {
            ...state.resources,
            gold: newGold
        },
        visitorQuests: updatedQuests,
        logs: newLogs
    };
}

/**
 * 生成游客请求
 * @param state 游戏状态
 * @param visitorId 游客ID
 * @returns 更新后的状态
 */
export function generateVisitorRequest(state: GameState, visitorId: string): GameState {
    const visitor = state.visitors?.find(v => v.id === visitorId);
    if (!visitor) return state;

    const requestTypes: VisitorRequestType[] = ['ITEM', 'SERVICE', 'INFORMATION', 'CUSTOM'];
    const requestType = requestTypes[Math.floor(Math.random() * requestTypes.length)];

    const request: VisitorRequest = {
        id: `request_${visitorId}_${Date.now()}`,
        visitorId,
        requestType,
        description: generateRequestDescription(requestType),
        urgency: Math.random() < 0.3 ? 'HIGH' : Math.random() < 0.6 ? 'MEDIUM' : 'LOW',
        requirements: generateRequestRequirements(requestType),
        reward: generateRequestReward(requestType),
        status: 'PENDING',
        timeoutDay: (state.day || 0) + 2
    };

    const existingRequests = state.visitorRequests || [];
    return {
        ...state,
        visitorRequests: [...existingRequests, request]
    };
}

/**
 * 生成请求描述
 * @param type 请求类型
 * @returns 描述
 */
function generateRequestDescription(type: VisitorRequestType): string {
    const descriptions: Record<VisitorRequestType, string[]> = {
        'ITEM': ['我需要一些物品', '能帮我找些东西吗？', '我在寻找特定的物品'],
        'SERVICE': ['我需要一些帮助', '能为我提供服务吗？', '我需要协助'],
        'INFORMATION': ['我想了解一些信息', '能告诉我一些事情吗？', '我需要一些指引'],
        'CUSTOM': ['我有一个特殊的请求', '能帮我一个忙吗？', '我需要特别的帮助']
    };

    const descList = descriptions[type];
    return descList[Math.floor(Math.random() * descList.length)];
}

/**
 * 生成请求需求
 * @param type 请求类型
 * @returns 需求
 */
function generateRequestRequirements(type: VisitorRequestType): { itemType?: ItemType; amount?: number } {
    switch (type) {
        case 'ITEM':
            const items: ItemType[] = ['WHEAT', 'CARROT', 'FISH', 'WOOD', 'STONE'];
            return {
                itemType: items[Math.floor(Math.random() * items.length)],
                amount: Math.floor(Math.random() * 5) + 1
            };
        case 'SERVICE':
            return { amount: 1 };
        default:
            return {};
    }
}

/**
 * 生成请求奖励
 * @param type 请求类型
 * @returns 奖励
 */
function generateRequestReward(type: VisitorRequestType): { gold?: number; satisfaction?: number } {
    const baseReward = type === 'ITEM' ? 50 : type === 'SERVICE' ? 30 : 20;
    return {
        gold: baseReward + Math.floor(Math.random() * 20),
        satisfaction: Math.floor(Math.random() * 10) + 5
    };
}

/**
 * 处理游客请求
 * @param state 游戏状态
 * @param requestId 请求ID
 * @returns 更新后的状态
 */
export function fulfillVisitorRequest(state: GameState, requestId: string): GameState {
    const requests = state.visitorRequests || [];
    const request = requests.find(r => r.id === requestId);

    if (!request || request.status !== 'PENDING') {
        return state;
    }

    // 发放奖励
    let newGold = state.resources?.gold || 0;
    if (request.reward.gold) {
        newGold += request.reward.gold;
    }

    // 更新游客满意度
    const visitors = state.visitors || [];
    const updatedVisitors = visitors.map(v => {
        if (v.id === request.visitorId && request.reward.satisfaction) {
            return {
                ...v,
                satisfaction: Math.min(100, v.satisfaction + request.reward.satisfaction!)
            };
        }
        return v;
    });

    // 更新请求状态
    const updatedRequests = requests.filter(r => r.id !== requestId);

    // 记录日志
    const newLogs = [...state.logs];
    newLogs.push(createLogEntry(`完成游客请求，获得 ${request.reward.gold || 0}G`, 'success'));

    return {
        ...state,
        resources: {
            ...state.resources,
            gold: newGold
        },
        visitors: updatedVisitors,
        visitorRequests: updatedRequests,
        logs: newLogs
    };
}

/**
 * 清理过期任务和请求
 * @param state 游戏状态
 * @param currentDay 当前天数
 * @returns 更新后的状态
 */
export function cleanupExpiredQuestsAndRequests(state: GameState, currentDay: number): GameState {
    const quests = state.visitorQuests || [];
    const requests = state.visitorRequests || [];

    // 清理过期任务
    const activeQuests = quests.filter(q => {
        if (q.status === 'COMPLETED') return false;
        if (q.deadlineDay < currentDay) return false;
        return true;
    });

    // 清理过期请求
    const activeRequests = requests.filter(r => {
        if (r.status === 'FULFILLED') return false;
        if (r.timeoutDay < currentDay) return false;
        return true;
    });

    return {
        ...state,
        visitorQuests: activeQuests,
        visitorRequests: activeRequests
    };
}
