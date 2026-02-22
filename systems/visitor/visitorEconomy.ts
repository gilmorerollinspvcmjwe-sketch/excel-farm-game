/**
 * 游客经济结算系统
 * 
 * [修复说明]
 * 1. 修复资金重复累加问题 - 不再修改游客moneySpent，只计算当日收入
 * 2. 收入已调整为原来的1/10
 */

import { GameState } from '../../type/state';
import { 
    VisitorData, 
    VisitorEconomyState,
    EconomySettlementResult,
    ConsumerBuildingCategory
} from '../../type/visitor';
import { CellData } from '../../type/buildings';
import { DEFAULT_VISITOR_CONFIG, RARITY_CONFIG, REVENUE_MULTIPLIER } from '../../config/visitorConfig';
import { getConsumerBuildingDef, calculateBuildingCapacity, calculateBuildingQuality } from '../../data/consumerBuildings';
import { createLogEntry } from './utils';

/**
 * 处理每日游客经济结算
 * @param state 游戏状态
 * @returns 更新后的游戏状态
 */
export function processVisitorEconomyDaily(state: GameState): GameState {
    const logs: string[] = [];
    
    // 1. 计算游客消费（修复：只计算当日消费，不修改游客状态）
    const { revenue, spendingLogs } = calculateVisitorSpending(state);
    logs.push(...spendingLogs);
    
    // 2. 计算建筑维护成本
    const { expenses, maintenanceLogs } = calculateMaintenanceCost(state);
    logs.push(...maintenanceLogs);
    
    // 3. 计算税收
    const tax = Math.floor(revenue * DEFAULT_VISITOR_CONFIG.economy.baseTaxRate);
    
    // 4. 计算利润
    const profit = revenue - expenses - tax;
    
    // 5. 更新经济状态
    const visitorEconomy = updateVisitorEconomyState(state, revenue, expenses, tax);
    
    // 6. 更新玩家资金（修复：只加利润，不重复累加）
    const currentGold = state.resources?.gold || 0;
    const newGold = currentGold + profit;
    
    // 7. 记录日志
    if (revenue > 0 || expenses > 0) {
        logs.push(`游客经济结算: 收入 ${revenue}G, 支出 ${expenses}G, 税收 ${tax}G, 利润 ${profit}G`);
    }
    
    // 复用现有日志系统
    const newLogs = [...state.logs];
    logs.forEach(message => {
        newLogs.push(createLogEntry(message, 'normal'));
    });
    
    return {
        ...state,
        resources: {
            ...state.resources,
            gold: newGold
        },
        visitorEconomy,
        logs: newLogs
    };
}

/**
 * 计算游客消费
 * 修复：只计算当日消费，不修改游客moneySpent（避免重复累加）
 * @param state 游戏状态
 * @returns 消费金额和日志
 */
export function calculateVisitorSpending(state: GameState): { 
    revenue: number; 
    spendingLogs: string[] 
} {
    let totalRevenue = 0;
    const logs: string[] = [];
    
    const visitors = state.visitors || [];
    
    visitors.forEach(visitor => {
        if (visitor.currentLocation) {
            // 计算当日消费
            const spending = calculateSingleVisitorSpending(visitor, state);
            // 应用收入倍率
            const adjustedSpending = Math.floor(spending * REVENUE_MULTIPLIER);
            totalRevenue += adjustedSpending;
            
            if (adjustedSpending > 0) {
                logs.push(`${visitor.name} 消费 ${adjustedSpending}G`);
            }
        }
    });
    
    return { revenue: totalRevenue, spendingLogs: logs };
}

/**
 * 计算单个游客消费
 * 修复：只返回计算值，不修改游客状态
 * @param visitor 游客
 * @param state 游戏状态
 * @returns 消费金额
 */
function calculateSingleVisitorSpending(visitor: VisitorData, state: GameState): number {
    if (!visitor.currentLocation) return 0;
    
    // 查找游客所在建筑
    const building = findBuildingById(state, visitor.currentLocation);
    if (!building) return 0;
    
    const def = getConsumerBuildingDef(building.type as any);
    if (!def) return 0;
    
    // 基础消费
    let spending = def.basePrice;
    
    // 等级倍率
    const level = building.level || 1;
    spending *= (1 + (level - 1) * 0.2);
    
    // 服务质量倍率
    const quality = calculateBuildingQuality(building.type as any, level);
    spending *= (0.8 + (quality / 100) * 0.4);
    
    // 稀有度倍率
    const rarityMultiplier = RARITY_CONFIG[visitor.rarity].baseMultiplier;
    spending *= rarityMultiplier;
    
    // 兴趣匹配倍率
    const interestMatch = checkInterestMatch(visitor, def.category);
    if (interestMatch) {
        spending *= 1.3;
    }
    
    // 随机波动
    spending *= (0.9 + Math.random() * 0.2);
    
    return Math.floor(spending);
}

/**
 * 计算建筑维护成本
 * @param state 游戏状态
 * @returns 维护成本和日志
 */
export function calculateMaintenanceCost(state: GameState): { 
    expenses: number; 
    maintenanceLogs: string[] 
} {
    let totalExpenses = 0;
    const logs: string[] = [];
    
    for (const row of state.grid) {
        for (const cell of row) {
            if (cell && isConsumerBuilding(cell.type)) {
                const def = getConsumerBuildingDef(cell.type as any);
                if (def) {
                    const level = cell.level || 1;
                    // 维护成本随等级增加
                    const cost = Math.floor(def.maintenanceCost * (1 + (level - 1) * 0.3));
                    totalExpenses += cost;
                    logs.push(`${def.name} 维护费用 ${cost}G`);
                }
            }
        }
    }
    
    return { expenses: totalExpenses, maintenanceLogs: logs };
}

/**
 * 更新游客经济状态
 * @param state 游戏状态
 * @param revenue 收入
 * @param expenses 支出
 * @param tax 税收
 * @returns 更新后的经济状态
 */
function updateVisitorEconomyState(
    state: GameState,
    revenue: number,
    expenses: number,
    tax: number
): VisitorEconomyState {
    const currentEconomy = state.visitorEconomy || createDefaultVisitorEconomy();
    const visitors = state.visitors || [];
    
    // 计算分类收入（修复：使用当日收入，不是累加值）
    const revenueByCategory: Record<string, number> = { ...currentEconomy.revenueByCategory };
    visitors.forEach(visitor => {
        if (visitor.currentLocation) {
            const building = findBuildingById(state, visitor.currentLocation);
            if (building) {
                const def = getConsumerBuildingDef(building.type as any);
                if (def) {
                    const category = def.category;
                    // 计算当日消费并累加到分类
                    const dailySpending = calculateSingleVisitorSpending(visitor, state);
                    const adjustedSpending = Math.floor(dailySpending * REVENUE_MULTIPLIER);
                    revenueByCategory[category] = (revenueByCategory[category] || 0) + adjustedSpending;
                }
            }
        }
    });
    
    // 统计稀有度分布
    const visitorsByRarity = { R: 0, SR: 0, SSR: 0, UR: 0 };
    visitors.forEach(v => {
        visitorsByRarity[v.rarity as keyof typeof visitorsByRarity]++;
    });
    
    // 计算平均消费和满意度
    const averageSpending = visitors.length > 0 
        ? visitors.reduce((sum, v) => sum + v.moneySpent, 0) / visitors.length 
        : 0;
    const averageSatisfaction = visitors.length > 0 
        ? visitors.reduce((sum, v) => sum + v.satisfaction, 0) / visitors.length 
        : 0;
    
    return {
        totalRevenue: currentEconomy.totalRevenue + revenue,
        totalExpenses: currentEconomy.totalExpenses + expenses,
        totalProfit: currentEconomy.totalProfit + (revenue - expenses - tax),
        taxCollected: currentEconomy.taxCollected + tax,
        revenueByCategory,
        totalVisitors: visitors.length,
        visitorsByRarity,
        averageSpending,
        averageSatisfaction
    };
}

/**
 * 创建默认游客经济状态
 * @returns 默认经济状态
 */
function createDefaultVisitorEconomy(): VisitorEconomyState {
    return {
        totalRevenue: 0,
        totalExpenses: 0,
        totalProfit: 0,
        taxCollected: 0,
        revenueByCategory: {},
        totalVisitors: 0,
        visitorsByRarity: { R: 0, SR: 0, SSR: 0, UR: 0 },
        averageSpending: 0,
        averageSatisfaction: 0
    };
}

/**
 * 检查是否为消费建筑
 * @param type 建筑类型
 * @returns 是否为消费建筑
 */
function isConsumerBuilding(type: string): boolean {
    const consumerTypes = [
        'HOTEL_1', 'HOTEL_2', 'HOTEL_3',
        'RESTAURANT', 'SNACK_STAND', 'TAVERN',
        'EQUIPMENT_SHOP', 'SOUVENIR_SHOP'
    ];
    return consumerTypes.includes(type);
}

/**
 * 根据ID查找建筑
 * @param state 游戏状态
 * @param buildingId 建筑ID
 * @returns 建筑数据
 */
function findBuildingById(state: GameState, buildingId: string): CellData | null {
    for (const row of state.grid) {
        for (const cell of row) {
            if (cell && cell.id === buildingId) {
                return cell;
            }
        }
    }
    return null;
}

/**
 * 检查兴趣匹配
 * @param visitor 游客
 * @param category 建筑分类
 * @returns 是否匹配
 */
function checkInterestMatch(visitor: VisitorData, category: string): boolean {
    // 游客的兴趣通过traits体现，简化处理
    const interestCategoryMap: Record<string, string[]> = {
        'ACCOMMODATION': [],
        'FOOD': ['GLUTTON', 'GOURMET'],
        'SHOPPING': ['LUXURY', 'BARGAIN_HUNTER']
    };
    
    const relatedTraits = interestCategoryMap[category] || [];
    return visitor.traits.some(trait => relatedTraits.includes(trait));
}

/**
 * 获取经济统计摘要
 * @param state 游戏状态
 * @returns 统计摘要
 */
export function getEconomySummary(state: GameState): {
    dailyRevenue: number;
    dailyExpenses: number;
    dailyProfit: number;
    visitorCount: number;
    averageSatisfaction: number;
} {
    const economy = state.visitorEconomy || createDefaultVisitorEconomy();
    const visitors = state.visitors || [];
    
    // 计算今日数据（简化计算，实际应记录每日数据）
    const dailyRevenue = economy.totalRevenue > 0 ? economy.totalRevenue / (state.day || 1) : 0;
    const dailyExpenses = economy.totalExpenses > 0 ? economy.totalExpenses / (state.day || 1) : 0;
    
    return {
        dailyRevenue: Math.floor(dailyRevenue),
        dailyExpenses: Math.floor(dailyExpenses),
        dailyProfit: Math.floor(dailyRevenue - dailyExpenses),
        visitorCount: visitors.length,
        averageSatisfaction: economy.averageSatisfaction
    };
}
