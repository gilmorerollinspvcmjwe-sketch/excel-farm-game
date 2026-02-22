/**
 * 游客系统类型定义
 * 
 * [设计原则]
 * 游客 = 未被招募的员工
 * VisitorData 扩展 WorkerData，复用所有员工属性
 * 包括：名字、性别、薪资、特质、简历、面试等
 */

import { ItemType } from './enums';
import { WorkerData } from './systems';

/**
 * 游客活动状态
 */
export type VisitorActivity = 
    | 'ARRIVING'        // 到达中
    | 'EXPLORING'       // 探索中
    | 'EATING'          // 就餐中
    | 'SHOPPING'        // 购物中
    | 'STAYING'         // 住宿中
    | 'INTERACTING'     // 互动中
    | 'LEAVING';        // 离开中

/**
 * 游客数据 - 扩展WorkerData
 * 游客本质上是未被招募的员工，拥有完整的员工属性
 */
export type VisitorData = WorkerData & {
    /** 当前所在建筑ID */
    currentLocation: string | null;
    /** 满意度 0-100 */
    satisfaction: number;
    /** 已花费金钱 */
    moneySpent: number;
    /** 购买物品数 */
    itemsPurchased: number;
    /** 已停留天数 */
    stayDays: number;
    /** 最大停留天数 */
    maxStayDays: number;
    /** 是否可招募为员工 */
    isRecruitable: boolean;
    /** 当前活动 */
    currentActivity: VisitorActivity;
    /** 活动计时器 */
    activityTimer: number;
    /** 路径队列 */
    pathQueue: string[];
    /** 来访日期 */
    visitDate: number;
    /** 最后互动日期 */
    lastInteractionDay: number;
};

/**
 * 区域吸引力参数
 */
export interface AttractionParams {
    /** 基础设施评分 */
    infrastructureScore: number;
    /** 美观评分 */
    beautyScore: number;
    /** 服务质量 */
    serviceQuality: number;
}

/**
 * 游客经济状态
 */
export interface VisitorEconomyState {
    /** 总收入 */
    totalRevenue: number;
    /** 总支出 */
    totalExpenses: number;
    /** 总利润 */
    totalProfit: number;
    /** 税收 */
    taxCollected: number;
    /** 分类收入 */
    revenueByCategory: Record<string, number>;
    /** 游客总数 */
    totalVisitors: number;
    /** 按稀有度统计 */
    visitorsByRarity: Record<string, number>;
    /** 平均消费 */
    averageSpending: number;
    /** 平均满意度 */
    averageSatisfaction: number;
}

/**
 * 消费建筑类型
 */
export type ConsumerBuildingType =
    | 'HOTEL_1' | 'HOTEL_2' | 'HOTEL_3'
    | 'RESTAURANT' | 'SNACK_STAND'
    | 'TAVERN'
    | 'EQUIPMENT_SHOP'
    | 'SOUVENIR_SHOP';

/**
 * 消费建筑分类
 */
export type ConsumerBuildingCategory =
    | 'ACCOMMODATION'
    | 'FOOD'
    | 'SHOPPING';

/**
 * 消费建筑定义
 */
export interface ConsumerBuildingDef {
    id: ConsumerBuildingType;
    name: string;
    category: ConsumerBuildingCategory;
    description: string;
    /** 建造成本 */
    buildCost: number;
    /** 容量 */
    capacity: number;
    /** 服务质量 */
    serviceQuality: number;
    /** 每日维护成本 */
    maintenanceCost: number;
    /** 基础价格 */
    basePrice: number;
    /** 资源消耗 */
    resourceConsumption: Partial<Record<ItemType, number>>;
    /** 员工需求 */
    workerRequirement: number;
    /** 最大等级 */
    maxLevel: number;
    /** 升级成本倍率 */
    upgradeCostMultiplier: number;
}

/**
 * 招募候选人
 */
export interface RecruitCandidate {
    visitorId: string;
    visitor: VisitorData;
    salaryRequirement: number;
    startingBonus: number;
    isNegotiable: boolean;
    requirements: {
        reputation?: number;
        satisfactionThreshold?: number;
    };
    /** 招募所需金币 */
    requiredGold: number;
    /** 每日招募限制 */
    dailyRecruitLimit: number;
    /** 同时最大招募数 */
    maxConcurrentRecruits: number;
}

/**
 * 招募结果
 */
export interface RecruitmentResult {
    /** 是否成功 */
    success: boolean;
    /** 结果消息 */
    message: string;
    /** 转换后的员工 */
    worker: WorkerData | null;
    /** 实际花费 */
    cost: number;
}

/**
 * 招募配置
 */
export interface RecruitmentConfig {
    /** 每日最大招募数 */
    maxDailyRecruits: number;
    /** 同时最大招募数 */
    maxConcurrentRecruits: number;
    /** 基础招募成本 */
    baseRecruitmentCost: number;
    /** 稀有度倍率 */
    rarityMultipliers: Record<string, number>;
}

/**
 * 招募错误类型
 */
export enum RecruitmentError {
    /** 金币不足 */
    INSUFFICIENT_GOLD = 'INSUFFICIENT_GOLD',
    /** 满意度不足 */
    INSUFFICIENT_SATISFACTION = 'INSUFFICIENT_SATISFACTION',
    /** 达到每日限制 */
    DAILY_LIMIT_REACHED = 'DAILY_LIMIT_REACHED',
    /** 达到同时招募限制 */
    CONCURRENT_LIMIT_REACHED = 'CONCURRENT_LIMIT_REACHED',
    /** 游客不可招募 */
    VISITOR_NOT_RECRUITABLE = 'VISITOR_NOT_RECRUITABLE'
}

/**
 * 存储物品
 */
export interface StoredItem {
    /** 物品类型 */
    itemType: ItemType;
    /** 当前数量 */
    quantity: number;
    /** 最大容量 */
    maxQuantity: number;
    /** 每日消耗率 */
    dailyConsumption: number;
    /** 上次消耗时间（游戏天数） */
    lastConsumed: number;
}

/**
 * 补货策略类型
 */
export type RestockStrategy =
    | 'THRESHOLD'   // 阈值触发（库存低于阈值时补货）
    | 'SCHEDULED'   // 定时补货（每天特定时间）
    | 'MANUAL';     // 手动补货

/**
 * 补货结果
 */
export interface RestockResult {
    /** 是否成功 */
    success: boolean;
    /** 成功转移的物品 */
    transferred: Record<ItemType, number>;
    /** 短缺的物品 */
    shortages: Record<ItemType, number>;
    /** 补货总成本 */
    totalCost: number;
}

/**
 * 建筑存储
 */
export interface BuildingStorage {
    /** 存储区唯一ID */
    storageId: string;
    /** 建筑ID */
    buildingId: string;
    /** 关联的建筑类型 */
    buildingType: ConsumerBuildingType;
    /** 存储容量 */
    capacity: number;
    /** 当前已使用容量 */
    usedCapacity: number;
    /** 存储的物品列表 */
    items: StoredItem[];
    /** 存储类型限制（可选，空数组表示无限制） */
    allowedTypes?: ItemType[];
    /** 是否允许存入 */
    canStore: boolean;
    /** 是否允许取出 */
    canRetrieve: boolean;
    /** 上次补货时间（游戏天数） */
    lastRestock: number;
    /** 补货阈值百分比（0-100） */
    restockThreshold: number;
    /** 是否自动补货 */
    autoRestock: boolean;
    /** 每日消耗率 */
    consumptionRate: number;
    /** 补货策略 */
    restockStrategy: RestockStrategy;
}

/**
 * 建筑存储区状态
 */
export interface BuildingStorageState {
    /** 所有存储区 */
    storages: BuildingStorage[];
    /** 每日消耗统计：buildingId -> ItemType -> 消耗量 */
    dailyConsumption: Record<string, Record<ItemType, number>>;
    /** 上次更新时间（游戏天数） */
    lastUpdateDay: number;
}

/**
 * 游客请求类型
 */
export type VisitorRequestType =
    | 'ITEM'
    | 'SERVICE'
    | 'INFORMATION'
    | 'CUSTOM';

/**
 * 游客请求
 */
export interface VisitorRequest {
    id: string;
    visitorId: string;
    requestType: VisitorRequestType;
    description: string;
    urgency: 'LOW' | 'MEDIUM' | 'HIGH';
    requirements: {
        itemType?: ItemType;
        amount?: number;
    };
    reward: {
        gold?: number;
        satisfaction?: number;
    };
    status: 'PENDING' | 'IN_PROGRESS' | 'FULFILLED';
    timeoutDay: number;
}

/**
 * 游客任务
 */
export interface VisitorQuest {
    id: string;
    visitorId: string;
    questType: 'DAILY' | 'SPECIAL' | 'URGENT';
    title: string;
    description: string;
    objectives: QuestObjective[];
    rewards: VisitorQuestReward[];
    deadlineDay: number;
    status: 'AVAILABLE' | 'ACTIVE' | 'COMPLETED';
}

/**
 * 任务目标
 */
export interface QuestObjective {
    type: string;
    target: string;
    required: number;
    current: number;
}

/**
 * 游客任务奖励
 */
export interface VisitorQuestReward {
    type: 'GOLD' | 'ITEM' | 'SATISFACTION' | 'REPUTATION';
    value: number;
    itemType?: ItemType;
}

/**
 * 游客数据看板数据
 */
export interface VisitorDashboardData {
    today: VisitorStats;
    thisWeek: VisitorStats;
    thisMonth: VisitorStats;
}

/**
 * 游客统计
 */
export interface VisitorStats {
    visitorCount: number;
    totalRevenue: number;
    averageSatisfaction: number;
    occupancyRate: number;
    trend: 'UP' | 'DOWN' | 'STABLE';
}

/**
 * 游客配置
 */
export interface VisitorConfig {
    generation: {
        baseVisitorCount: number;
        maxVisitorsPerDay: number;
        infrastructureMultiplier: number;
        beautyMultiplier: number;
    };
    rarity: Record<string, number>;
    economy: {
        baseTaxRate: number;
    };
    satisfaction: {
        baseSatisfaction: number;
        maxSatisfaction: number;
        minSatisfaction: number;
        serviceWeight: number;
        waitTimeWeight: number;
        spendingWeight: number;
        interestMatchWeight: number;
    };
    recruitment: {
        baseRecruitmentChance: number;
        satisfactionThreshold: number;
        minStayDaysForRecruitment: number;
    };
}

/**
 * 游客生成结果
 */
export interface VisitorGenerationResult {
    visitors: VisitorData[];
    logs: string[];
}

/**
 * 经济结算结果
 */
export interface EconomySettlementResult {
    revenue: number;
    expenses: number;
    profit: number;
    tax: number;
    logs: string[];
}
