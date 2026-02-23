/**
 * 游客AI行为系统
 *
 * [修复说明]
 * 1. 修复游客永不离开问题 - 正确处理shouldLeave逻辑
 * 2. 修复建筑容量检查 - 使用calculateBuildingCapacity计算实际容量
 */

import { GameState } from '../../type/state';
import {
    VisitorData,
    VisitorActivity
} from '../../type/visitor';
import { CellData } from '../../type/buildings';
import { getConsumerBuildingDef, calculateBuildingCapacity, calculateBuildingQuality } from '../../data/consumerBuildings';
import { DEFAULT_VISITOR_CONFIG } from '../../config/visitorConfig';
import { createLogEntry } from './utils';

/**
 * 行为树节点类型
 */
type BehaviorNodeType = 'SEQUENCE' | 'SELECTOR' | 'ACTION' | 'CONDITION';

/**
 * 行为树节点
 */
interface BehaviorNode {
    type: BehaviorNodeType;
    name: string;
    execute: (visitor: VisitorData, state: GameState) => boolean;
    children?: BehaviorNode[];
}

/**
 * 执行游客每日AI行为
 * 修复：正确处理离开逻辑
 * @param state 游戏状态
 * @returns 更新后的状态
 */
export function processVisitorAI(state: GameState): GameState {
    let visitors = [...(state.visitors || [])];
    const logs: string[] = [];
    const leavingVisitors: string[] = [];

    visitors = visitors.map(visitor => {
        // 更新停留天数
        const updatedVisitor = { ...visitor, stayDays: visitor.stayDays + 1 };

        // 检查是否离开 - 修复：正确处理离开逻辑
        if (shouldLeave(updatedVisitor)) {
            logs.push(`${visitor.name} 结束了旅程，离开了农场`);
            leavingVisitors.push(visitor.id);
            return { ...updatedVisitor, currentActivity: 'LEAVING' as VisitorActivity };
        }

        // 执行行为树 - 修复：明确处理行为树执行结果
        const behaviorTree = buildBehaviorTree();
        const behaviorSuccess = executeBehaviorTree(behaviorTree, updatedVisitor, state);
        
        // 如果行为树执行失败且游客没有特定活动，尝试随机探索
        if (!behaviorSuccess && updatedVisitor.currentActivity === 'ARRIVING') {
            // 尝试随机探索
            if (Math.random() < 0.5) {
                exploreInterest(updatedVisitor, state);
            }
        }

        // 更新满意度
        const satisfactionChange = calculateSatisfactionChange(updatedVisitor, state);
        updatedVisitor.satisfaction = Math.max(0, Math.min(100,
            updatedVisitor.satisfaction + satisfactionChange
        ));

        return updatedVisitor;
    }).filter(v => v.currentActivity !== 'LEAVING'); // 修复：过滤掉离开的游客

    // 记录日志
    const newLogs = [...state.logs];
    logs.forEach(message => {
        newLogs.push(createLogEntry(message, 'normal'));
    });

    return {
        ...state,
        visitors,
        logs: newLogs
    };
}

/**
 * 检查游客是否应该离开
 * 修复：确保逻辑正确执行
 * @param visitor 游客
 * @returns 是否应该离开
 */
function shouldLeave(visitor: VisitorData): boolean {
    // 停留天数达到上限
    if (visitor.stayDays >= visitor.maxStayDays) {
        return true;
    }

    // 满意度极低
    if (visitor.satisfaction < 10) {
        return true;
    }

    // 健康值过低
    if (visitor.health < 20) {
        return true;
    }

    return false;
}

/**
 * 构建行为树
 * @returns 行为树根节点
 */
function buildBehaviorTree(): BehaviorNode {
    return {
        type: 'SELECTOR',
        name: 'Root',
        execute: () => true,
        children: [
            // 优先级1: 饥饿检查
            {
                type: 'SEQUENCE',
                name: 'HungryCheck',
                execute: () => true,
                children: [
                    {
                        type: 'CONDITION',
                        name: 'IsHungry',
                        execute: (visitor) => isHungry(visitor)
                    },
                    {
                        type: 'ACTION',
                        name: 'GoEat',
                        execute: (visitor, state) => goEat(visitor, state)
                    }
                ]
            },
            // 优先级2: 疲惫检查
            {
                type: 'SEQUENCE',
                name: 'TiredCheck',
                execute: () => true,
                children: [
                    {
                        type: 'CONDITION',
                        name: 'IsTired',
                        execute: (visitor) => isTired(visitor)
                    },
                    {
                        type: 'ACTION',
                        name: 'GoRest',
                        execute: (visitor, state) => goRest(visitor, state)
                    }
                ]
            },
            // 优先级3: 探索兴趣点
            {
                type: 'ACTION',
                name: 'ExploreInterest',
                execute: (visitor, state) => exploreInterest(visitor, state)
            },
            // 优先级4: 购物
            {
                type: 'ACTION',
                name: 'GoShopping',
                execute: (visitor, state) => goShopping(visitor, state)
            },
            // 优先级5: 随机探索
            {
                type: 'ACTION',
                name: 'RandomExplore',
                execute: (visitor, state) => randomExplore(visitor, state)
            }
        ]
    };
}

/**
 * 执行行为树
 * @param node 当前节点
 * @param visitor 游客
 * @param state 游戏状态
 * @returns 是否成功
 */
function executeBehaviorTree(
    node: BehaviorNode,
    visitor: VisitorData,
    state: GameState
): boolean {
    switch (node.type) {
        case 'SEQUENCE':
            // 顺序执行，全部成功才算成功
            if (node.children) {
                for (const child of node.children) {
                    if (!executeBehaviorTree(child, visitor, state)) {
                        return false;
                    }
                }
                return true;
            }
            return node.execute(visitor, state);

        case 'SELECTOR':
            // 选择执行，有一个成功就算成功
            if (node.children) {
                for (const child of node.children) {
                    if (executeBehaviorTree(child, visitor, state)) {
                        return true;
                    }
                }
                return false;
            }
            return node.execute(visitor, state);

        case 'ACTION':
        case 'CONDITION':
        default:
            return node.execute(visitor, state);
    }
}

/**
 * 检查是否饥饿
 * @param visitor 游客
 * @returns 是否饥饿
 */
function isHungry(visitor: VisitorData): boolean {
    // 基于饱腹度和随机因素
    const hungerThreshold = visitor.maxSatiety * 0.3;
    return visitor.satiety < hungerThreshold && visitor.currentActivity !== 'EATING';
}

/**
 * 检查是否疲惫
 * @param visitor 游客
 * @returns 是否疲惫
 */
function isTired(visitor: VisitorData): boolean {
    // 基于体力和停留天数
    const staminaThreshold = visitor.maxStamina * 0.3;
    const tiredChance = visitor.stayDays / visitor.maxStayDays;
    return (visitor.stamina < staminaThreshold || Math.random() < tiredChance * 0.3) 
        && visitor.currentActivity !== 'STAYING';
}

/**
 * 去就餐
 * @param visitor 游客
 * @param state 游戏状态
 * @returns 是否成功
 */
function goEat(visitor: VisitorData, state: GameState): boolean {
    const restaurant = findAvailableBuilding(state, ['RESTAURANT', 'SNACK_STAND', 'TAVERN']);

    if (restaurant) {
        visitor.currentLocation = restaurant.id;
        visitor.currentActivity = 'EATING';
        visitor.activityTimer = 2;
        // 恢复饱腹度
        visitor.satiety = Math.min(visitor.maxSatiety, visitor.satiety + 30);
        return true;
    }

    return false;
}

/**
 * 去休息
 * @param visitor 游客
 * @param state 游戏状态
 * @returns 是否成功
 */
function goRest(visitor: VisitorData, state: GameState): boolean {
    const hotel = findAvailableBuilding(state, ['HOTEL_1', 'HOTEL_2', 'HOTEL_3']);

    if (hotel) {
        visitor.currentLocation = hotel.id;
        visitor.currentActivity = 'STAYING';
        visitor.activityTimer = 4;
        // 恢复体力
        visitor.stamina = Math.min(visitor.maxStamina, visitor.stamina + 50);
        return true;
    }

    return false;
}

/**
 * 探索兴趣点
 * @param visitor 游客
 * @param state 游戏状态
 * @returns 是否成功
 */
function exploreInterest(visitor: VisitorData, state: GameState): boolean {
    // 根据特质选择建筑类型
    const traitBuildingMap: Record<string, string[]> = {
        'BOTANIST': ['FARM', 'GREENHOUSE'],
        'TAMER': ['BARN', 'PASTURE'],
        'WORKAHOLIC': ['WORKSHOP', 'CRAFT_TABLE'],
        'GLUTTON': ['RESTAURANT', 'SNACK_STAND', 'TAVERN'],
        'LUXURY': ['HOTEL_3', 'EQUIPMENT_SHOP'],
        'ADVENTURE': ['EQUIPMENT_SHOP']
    };

    // 随机选择一个特质对应的建筑
    if (visitor.traits.length > 0) {
        const trait = visitor.traits[Math.floor(Math.random() * visitor.traits.length)];
        const buildingTypes = traitBuildingMap[trait] || [];

        if (buildingTypes.length > 0) {
            const building = findAvailableBuilding(state, buildingTypes);
            if (building) {
                visitor.currentLocation = building.id;
                visitor.currentActivity = 'EXPLORING';
                visitor.activityTimer = 3;
                return true;
            }
        }
    }

    return false;
}

/**
 * 去购物
 * @param visitor 游客
 * @param state 游戏状态
 * @returns 是否成功
 */
function goShopping(visitor: VisitorData, state: GameState): boolean {
    const shop = findAvailableBuilding(state, ['EQUIPMENT_SHOP', 'SOUVENIR_SHOP']);

    if (shop) {
        visitor.currentLocation = shop.id;
        visitor.currentActivity = 'SHOPPING';
        visitor.activityTimer = 2;
        return true;
    }

    return false;
}

/**
 * 随机探索
 * @param visitor 游客
 * @param state 游戏状态
 * @returns 是否成功
 */
function randomExplore(visitor: VisitorData, state: GameState): boolean {
    // 随机选择一个消费建筑
    const allBuildings = findAllConsumerBuildings(state);

    if (allBuildings.length > 0) {
        const building = allBuildings[Math.floor(Math.random() * allBuildings.length)];
        visitor.currentLocation = building.id;
        visitor.currentActivity = 'EXPLORING';
        visitor.activityTimer = 2;
        return true;
    }

    visitor.currentActivity = 'ARRIVING';
    return true;
}

/**
 * 查找可用建筑
 * 修复：使用calculateBuildingCapacity计算实际容量
 * @param state 游戏状态
 * @param buildingTypes 建筑类型列表
 * @returns 可用建筑
 */
function findAvailableBuilding(state: GameState, buildingTypes: string[]): CellData | null {
    const available: CellData[] = [];

    for (const row of state.grid) {
        for (const cell of row) {
            if (cell && buildingTypes.includes(cell.type)) {
                // 修复：使用calculateBuildingCapacity计算实际容量
                const def = getConsumerBuildingDef(cell.type as any);
                if (def) {
                    const level = cell.level || 1;
                    const capacity = calculateBuildingCapacity(cell.type as any, level);
                    const currentVisitors = countVisitorsInBuilding(state, cell.id);
                    if (currentVisitors < capacity) {
                        available.push(cell);
                    }
                }
            }
        }
    }

    if (available.length > 0) {
        return available[Math.floor(Math.random() * available.length)];
    }

    return null;
}

/**
 * 查找所有消费建筑
 * @param state 游戏状态
 * @returns 建筑列表
 */
function findAllConsumerBuildings(state: GameState): CellData[] {
    const buildings: CellData[] = [];
    const consumerTypes = [
        'HOTEL_1', 'HOTEL_2', 'HOTEL_3',
        'RESTAURANT', 'SNACK_STAND', 'TAVERN',
        'EQUIPMENT_SHOP', 'SOUVENIR_SHOP'
    ];

    for (const row of state.grid) {
        for (const cell of row) {
            if (cell && consumerTypes.includes(cell.type)) {
                buildings.push(cell);
            }
        }
    }

    return buildings;
}

/**
 * 统计建筑中的游客数量
 * @param state 游戏状态
 * @param buildingId 建筑ID
 * @returns 游客数量
 */
function countVisitorsInBuilding(state: GameState, buildingId: string): number {
    const visitors = state.visitors || [];
    return visitors.filter(v => v.currentLocation === buildingId).length;
}

/**
 * 计算满意度变化
 * @param visitor 游客
 * @param state 游戏状态
 * @returns 满意度变化值
 */
export function calculateSatisfactionChange(visitor: VisitorData, state: GameState): number {
    let change = 0;
    const config = DEFAULT_VISITOR_CONFIG.satisfaction;

    // 服务质量加成
    if (visitor.currentLocation) {
        const building = findBuildingById(state, visitor.currentLocation);
        if (building) {
            const quality = calculateBuildingQuality(building.type as any, building.level || 1);
            change += (quality - 50) / 50 * config.serviceWeight * 5;
        }
    }

    // 等待时间惩罚
    if (visitor.activityTimer > 3) {
        change -= config.waitTimeWeight * 2;
    }

    // 消费体验加成
    if (visitor.currentActivity === 'SHOPPING' || visitor.currentActivity === 'EATING') {
        change += config.spendingWeight * 3;
    }

    // 体力状态影响
    if (visitor.stamina < visitor.maxStamina * 0.2) {
        change -= 2;
    }

    // 饱腹度影响
    if (visitor.satiety < visitor.maxSatiety * 0.2) {
        change -= 3;
    }

    // 随机波动
    change += (Math.random() - 0.5) * 2;

    // 限制变化范围
    return Math.max(-10, Math.min(10, change));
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
 * 更新游客活动状态
 * @param state 游戏状态
 * @returns 更新后的状态
 */
export function updateVisitorActivities(state: GameState): GameState {
    const visitors = (state.visitors || []).map(visitor => {
        if (visitor.activityTimer > 0) {
            return {
                ...visitor,
                activityTimer: visitor.activityTimer - 1
            };
        } else if (visitor.currentActivity !== 'ARRIVING' && visitor.currentActivity !== 'LEAVING') {
            // 活动结束，回到到达状态
            return {
                ...visitor,
                currentActivity: 'ARRIVING' as VisitorActivity,
                currentLocation: null
            };
        }
        return visitor;
    });

    return {
        ...state,
        visitors
    };
}
