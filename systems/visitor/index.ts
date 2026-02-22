/**
 * 游客系统入口
 *
 * 整合所有游客系统模块，提供统一的接口
 */

export * from './visitorGenerator';
export * from './visitorEconomy';
export * from './consumerSupply';
export * from './recruitmentGenerator';
export * from './visitorQuests';
export * from './visitorAI';
export * from './recruitmentSystem';
export * from './inventorySystem';
export * from './logisticsSystem';

import { GameState } from '../../type/state';
import { generateDailyVisitors } from './visitorGenerator';
import { processVisitorEconomyDaily } from './visitorEconomy';
import { processConsumerSupplyDaily } from './consumerSupply';
import { updateRecruitCandidates } from './recruitmentGenerator';
import { generateDailyQuests, cleanupExpiredQuestsAndRequests } from './visitorQuests';
import { processVisitorAI, updateVisitorActivities } from './visitorAI';
import { createLogEntry } from './utils';
import { processAllDailyConsumption } from './inventorySystem';
import { processAllBuildingLogistics } from './logisticsSystem';

/**
 * 初始化游客系统状态
 * @returns 初始状态
 */
export function createInitialVisitorState() {
    return {
        visitors: [],
        visitorEconomy: {
            totalRevenue: 0,
            totalExpenses: 0,
            totalProfit: 0,
            taxCollected: 0,
            revenueByCategory: {},
            totalVisitors: 0,
            visitorsByRarity: { R: 0, SR: 0, SSR: 0, UR: 0 },
            averageSpending: 0,
            averageSatisfaction: 0
        },
        visitorQuests: [],
        recruitCandidates: [],
        visitorRequests: [],
        visitorStatistics: {
            today: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' },
            thisWeek: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' },
            thisMonth: { visitorCount: 0, totalRevenue: 0, averageSatisfaction: 0, occupancyRate: 0, trend: 'STABLE' }
        }
    };
}

/**
 * 处理建筑库存和物流
 * @param state 游戏状态
 * @returns 更新后的状态
 */
function processInventoryAndLogistics(state: GameState): GameState {
    let newState = { ...state };
    const logs: string[] = [];

    // 1. 处理所有建筑的每日消耗
    const consumptionResults = processAllDailyConsumption(newState);

    // 记录消耗日志
    for (const [buildingId, result] of Object.entries(consumptionResults)) {
        if (result.logs.length > 0) {
            logs.push(...result.logs);
        }

        // 如果有短缺，记录警告日志
        if (Object.keys(result.shortages).length > 0) {
            const shortageItems = Object.entries(result.shortages)
                .map(([item, amount]) => `${item}:${amount}`)
                .join(', ');
            logs.push(`⚠️ 建筑 ${buildingId} 库存短缺: ${shortageItems}`);
        }
    }

    // 2. 处理所有建筑的物流（自动补货）
    const logisticsResult = processAllBuildingLogistics(newState);

    // 记录物流日志
    if (logisticsResult.logs.length > 0) {
        logs.push(...logisticsResult.logs);
    }

    // 记录补货统计
    if (logisticsResult.restocked > 0) {
        logs.push(`📦 自动补货完成: ${logisticsResult.restocked}/${logisticsResult.processed} 个建筑`);
    }

    // 记录短缺统计
    const shortageCount = Object.keys(logisticsResult.shortages).length;
    if (shortageCount > 0) {
        logs.push(`⚠️ ${shortageCount} 个建筑库存不足，无法自动补货`);
    }

    // 添加日志到游戏状态
    if (logs.length > 0) {
        const newLogs = [...newState.logs];
        logs.forEach(message => {
            newLogs.push(createLogEntry(message, 'normal'));
        });
        newState = { ...newState, logs: newLogs };
    }

    return newState;
}

/**
 * 处理游客系统每日循环
 * @param state 游戏状态
 * @returns 更新后的状态
 */
export function processVisitorDailyCycle(state: GameState): GameState {
    const currentDay = state.day || 0;

    // 1. 生成新游客
    let newState = state;
    const { visitors: newVisitors, logs: visitorLogs } = generateDailyVisitors(state, currentDay);

    if (newVisitors.length > 0) {
        newState = {
            ...newState,
            visitors: [...(newState.visitors || []), ...newVisitors]
        };

        // 添加日志
        const newLogs = [...newState.logs];
        visitorLogs.forEach(message => {
            newLogs.push(createLogEntry(message, 'normal'));
        });
        newState = { ...newState, logs: newLogs };
    }

    // 2. 执行游客AI行为
    newState = processVisitorAI(newState);

    // 3. 更新游客活动状态
    newState = updateVisitorActivities(newState);

    // 4. 处理物资供应
    newState = processConsumerSupplyDaily(newState);

    // 4.5 处理建筑物流和库存消耗
    newState = processInventoryAndLogistics(newState);

    // 5. 处理经济结算
    newState = processVisitorEconomyDaily(newState);

    // 6. 更新招募候选人
    newState = updateRecruitCandidates(newState);

    // 7. 生成每日任务
    newState = generateDailyQuests(newState, currentDay);

    // 8. 清理过期任务和请求
    newState = cleanupExpiredQuestsAndRequests(newState, currentDay);

    return newState;
}
