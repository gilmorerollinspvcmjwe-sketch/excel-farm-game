/**
 * 建筑物流系统
 * 
 * [Phase 2 Task 6]
 * 实现游客建筑的独立存储区域和自动补货逻辑
 * 
 * 功能：
 * 1. 存储区初始化 - 根据建筑类型和等级创建存储区
 * 2. 自动补货逻辑 - 阈值触发和定时补货
 * 3. 消耗管理 - 从存储区消耗物品并更新状态
 * 4. 批量处理 - 处理所有建筑的物流
 */

import { ItemType } from '../../type/enums';
import { GameState } from '../../type/state';
import {
    BuildingStorage,
    StoredItem,
    RestockResult,
    RestockStrategy,
    ConsumerBuildingType,
    ConsumerBuildingCategory,
    BuildingStorageState
} from '../../type/visitor';
import { BUILDING_CONSUMPTION } from '../../data/consumerBuildings';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 物流处理结果
 */
export interface LogisticsResult {
    /** 处理建筑数量 */
    processed: number;
    /** 成功补货数量 */
    restocked: number;
    /** 短缺信息：buildingId -> ItemType -> 短缺量 */
    shortages: Record<string, Record<ItemType, number>>;
    /** 总成本 */
    totalCost: number;
    /** 日志 */
    logs: string[];
}

/**
 * 存储区状态摘要
 */
export interface StorageStatus {
    /** 存储区ID */
    storageId: string;
    /** 建筑ID */
    buildingId: string;
    /** 总容量 */
    totalCapacity: number;
    /** 已用容量 */
    usedCapacity: number;
    /** 使用率百分比 */
    usagePercent: number;
    /** 物品列表 */
    items: Array<{ itemType: ItemType; quantity: number; max: number }>;
    /** 是否需要补货 */
    needsRestock: boolean;
}

// ============================================================================
// 常量定义
// ============================================================================

/** 基础容量配置 */
const BASE_CAPACITY: Record<ConsumerBuildingCategory, number> = {
    ACCOMMODATION: 500,  // 住宿类
    FOOD: 300,           // 餐饮类
    SHOPPING: 400        // 购物类
};

/** 每级容量增长比例 */
const CAPACITY_GROWTH_RATE = 0.2;

/** 默认补货阈值（百分比） */
const DEFAULT_RESTOCK_THRESHOLD = 30;

/** 补货目标比例（补到最大容量的90%） */
const RESTOCK_TARGET_RATIO = 0.9;

/** 定时补货时间（早上8点） */
const SCHEDULED_RESTOCK_HOUR = 8;

// ============================================================================
// 存储区初始化
// ============================================================================

/**
 * 获取建筑分类
 * @param buildingType 建筑类型
 * @returns 建筑分类
 */
function getBuildingCategory(buildingType: ConsumerBuildingType): ConsumerBuildingCategory {
    const categoryMap: Record<ConsumerBuildingType, ConsumerBuildingCategory> = {
        'HOTEL_1': 'ACCOMMODATION',
        'HOTEL_2': 'ACCOMMODATION',
        'HOTEL_3': 'ACCOMMODATION',
        'RESTAURANT': 'FOOD',
        'SNACK_STAND': 'FOOD',
        'TAVERN': 'FOOD',
        'EQUIPMENT_SHOP': 'SHOPPING',
        'SOUVENIR_SHOP': 'SHOPPING'
    };
    return categoryMap[buildingType];
}

/**
 * 计算存储容量
 * @param buildingType 建筑类型
 * @param level 建筑等级
 * @returns 存储容量
 */
export function calculateStorageCapacity(buildingType: ConsumerBuildingType, level: number): number {
    const category = getBuildingCategory(buildingType);
    const baseCapacity = BASE_CAPACITY[category];
    // 每升一级增加20%容量
    const multiplier = 1 + (level - 1) * CAPACITY_GROWTH_RATE;
    return Math.floor(baseCapacity * multiplier);
}

/**
 * 初始化建筑存储区
 * @param buildingId 建筑ID
 * @param buildingType 建筑类型
 * @param level 建筑等级
 * @returns 新的建筑存储区
 */
export function initializeBuildingStorage(
    buildingId: string,
    buildingType: ConsumerBuildingType,
    level: number
): BuildingStorage {
    const capacity = calculateStorageCapacity(buildingType, level);
    
    // 根据建筑消耗配置初始化存储物品
    const items: StoredItem[] = [];
    const consumptionConfig = BUILDING_CONSUMPTION[buildingType];
    
    if (consumptionConfig) {
        for (const item of consumptionConfig.dailyConsumption) {
            // 根据每日消耗计算最大存储量（假设存储7天的量）
            const maxQuantity = Math.ceil(item.baseAmount * 7 * 10); // 10单位重量
            items.push({
                itemType: item.itemType,
                quantity: 0,
                maxQuantity,
                dailyConsumption: item.baseAmount,
                lastConsumed: 0
            });
        }
    }

    return {
        storageId: `storage_${buildingId}_${Date.now()}`,
        buildingId,
        buildingType,
        capacity,
        usedCapacity: 0,
        items,
        canStore: true,
        canRetrieve: true,
        lastRestock: 0,
        restockThreshold: DEFAULT_RESTOCK_THRESHOLD,
        autoRestock: true,
        consumptionRate: 1.0,
        restockStrategy: 'THRESHOLD'
    };
}

// ============================================================================
// 自动补货逻辑
// ============================================================================

/**
 * 检查是否需要补货
 * @param storage 建筑存储区
 * @returns 是否需要补货
 */
export function checkRestockNeeded(storage: BuildingStorage): boolean {
    if (!storage.autoRestock) return false;
    
    for (const item of storage.items) {
        const thresholdAmount = item.maxQuantity * (storage.restockThreshold / 100);
        if (item.quantity < thresholdAmount) {
            return true;
        }
    }
    return false;
}

/**
 * 计算需要补货的数量
 * @param current 当前数量
 * @param max 最大数量
 * @param consumption 每日消耗
 * @returns 需要补货的数量
 */
export function calculateRestockAmount(current: number, max: number, consumption: number): number {
    // 目标：补到max的90%
    const targetAmount = Math.floor(max * RESTOCK_TARGET_RATIO);
    const needed = targetAmount - current;
    return Math.max(0, needed);
}

/**
 * 执行补货操作
 * @param storage 建筑存储区
 * @param playerInventory 玩家仓库
 * @param buildingConsumption 建筑消耗配置
 * @returns 补货结果
 */
export function performRestock(
    storage: BuildingStorage,
    playerInventory: Record<ItemType, number>,
    buildingConsumption: Record<ItemType, number>
): RestockResult {
    const transferred: Record<ItemType, number> = {};
    const shortages: Record<ItemType, number> = {};
    let totalCost = 0;

    for (const item of storage.items) {
        const needed = calculateRestockAmount(
            item.quantity,
            item.maxQuantity,
            item.dailyConsumption
        );

        if (needed <= 0) continue;

        const available = playerInventory[item.itemType] || 0;
        const toTransfer = Math.min(needed, available);

        if (toTransfer > 0) {
            // 执行转移
            item.quantity += toTransfer;
            transferred[item.itemType] = toTransfer;
            
            // 更新玩家库存（这里只记录，实际扣除需要在外部处理）
            // playerInventory[item.itemType] -= toTransfer;
        }

        // 记录短缺
        if (toTransfer < needed) {
            shortages[item.itemType] = needed - toTransfer;
        }
    }

    // 更新已用容量
    updateStorageStatus(storage);

    const success = Object.keys(transferred).length > 0;
    
    if (success) {
        storage.lastRestock = Date.now(); // 使用当前时间戳，实际应该用游戏天数
    }

    return {
        success,
        transferred,
        shortages,
        totalCost
    };
}

// ============================================================================
// 消耗管理
// ============================================================================

/**
 * 从存储区消耗物品
 * @param storage 建筑存储区
 * @param consumption 消耗需求
 * @returns 是否成功消耗（即使部分成功也返回true）
 */
export function consumeItems(
    storage: BuildingStorage,
    consumption: Record<ItemType, number>
): boolean {
    let hasConsumed = false;

    for (const [itemType, amount] of Object.entries(consumption)) {
        const type = itemType as ItemType;
        const storedItem = storage.items.find(item => item.itemType === type);
        
        if (storedItem && storedItem.quantity > 0) {
            const toConsume = Math.min(storedItem.quantity, amount);
            storedItem.quantity -= toConsume;
            storedItem.lastConsumed = Date.now(); // 实际应该用游戏天数
            hasConsumed = true;
        }
    }

    // 更新存储区状态
    updateStorageStatus(storage);

    return hasConsumed;
}

/**
 * 更新存储区状态
 * @param storage 建筑存储区
 */
export function updateStorageStatus(storage: BuildingStorage): void {
    // 计算已用容量（简化计算：假设每个物品占用1单位容量）
    let usedCapacity = 0;
    for (const item of storage.items) {
        usedCapacity += item.quantity;
    }
    storage.usedCapacity = usedCapacity;
}

// ============================================================================
// 补货策略实现
// ============================================================================

/**
 * 阈值触发补货
 * @param storage 建筑存储区
 * @param state 游戏状态
 * @returns 补货结果
 */
export function thresholdRestock(storage: BuildingStorage, state: GameState): RestockResult {
    if (!checkRestockNeeded(storage)) {
        return {
            success: false,
            transferred: {},
            shortages: {},
            totalCost: 0
        };
    }

    // 获取玩家库存
    const playerInventory = state.resources.inventory || {};
    
    // 获取建筑消耗配置
    const consumptionConfig = BUILDING_CONSUMPTION[storage.buildingType];
    const buildingConsumption: Record<ItemType, number> = {};
    
    if (consumptionConfig) {
        for (const item of consumptionConfig.dailyConsumption) {
            buildingConsumption[item.itemType] = item.baseAmount;
        }
    }

    return performRestock(storage, playerInventory, buildingConsumption);
}

/**
 * 定时补货（每天早上8点）
 * @param storage 建筑存储区
 * @param state 游戏状态
 * @param currentHour 当前小时
 * @returns 补货结果，如果不是8点返回null
 */
export function scheduledRestock(
    storage: BuildingStorage,
    state: GameState,
    currentHour: number
): RestockResult | null {
    if (currentHour !== SCHEDULED_RESTOCK_HOUR) {
        return null;
    }

    // 获取玩家库存
    const playerInventory = state.resources.inventory || {};
    
    // 获取建筑消耗配置
    const consumptionConfig = BUILDING_CONSUMPTION[storage.buildingType];
    const buildingConsumption: Record<ItemType, number> = {};
    
    if (consumptionConfig) {
        for (const item of consumptionConfig.dailyConsumption) {
            buildingConsumption[item.itemType] = item.baseAmount;
        }
    }

    return performRestock(storage, playerInventory, buildingConsumption);
}

// ============================================================================
// 批量处理函数
// ============================================================================

/**
 * 处理所有游客建筑的物流
 * @param state 游戏状态
 * @returns 物流处理结果
 */
export function processAllBuildingLogistics(state: GameState): LogisticsResult {
    const result: LogisticsResult = {
        processed: 0,
        restocked: 0,
        shortages: {},
        totalCost: 0,
        logs: []
    };

    const storageState = state.buildingStorages;
    if (!storageState || !storageState.storages) {
        result.logs.push('没有建筑存储区需要处理');
        return result;
    }

    for (const storage of storageState.storages) {
        result.processed++;

        // 根据补货策略执行补货
        let restockResult: RestockResult | null = null;

        switch (storage.restockStrategy) {
            case 'THRESHOLD':
                restockResult = thresholdRestock(storage, state);
                break;
            case 'SCHEDULED':
                // 假设当前时间是早上8点（实际应该从state中获取）
                restockResult = scheduledRestock(storage, state, SCHEDULED_RESTOCK_HOUR);
                break;
            case 'MANUAL':
                // 手动补货，跳过
                continue;
        }

        if (restockResult && restockResult.success) {
            result.restocked++;
            result.totalCost += restockResult.totalCost;
            
            // 记录转移的物品
            for (const [itemType, amount] of Object.entries(restockResult.transferred)) {
                result.logs.push(`${storage.buildingId} 补货: ${itemType} x${amount}`);
            }
        }

        // 记录短缺
        if (restockResult && Object.keys(restockResult.shortages).length > 0) {
            result.shortages[storage.buildingId] = restockResult.shortages;
            
            for (const [itemType, amount] of Object.entries(restockResult.shortages)) {
                result.logs.push(`${storage.buildingId} 短缺: ${itemType} x${amount}`);
            }
        }
    }

    // 更新最后处理时间
    storageState.lastUpdateDay = state.day;

    return result;
}

/**
 * 获取存储区状态摘要
 * @param storage 建筑存储区
 * @returns 存储区状态
 */
export function getStorageStatus(storage: BuildingStorage): StorageStatus {
    const usagePercent = storage.capacity > 0 
        ? Math.round((storage.usedCapacity / storage.capacity) * 100) 
        : 0;

    return {
        storageId: storage.storageId,
        buildingId: storage.buildingId,
        totalCapacity: storage.capacity,
        usedCapacity: storage.usedCapacity,
        usagePercent,
        items: storage.items.map(item => ({
            itemType: item.itemType,
            quantity: item.quantity,
            max: item.maxQuantity
        })),
        needsRestock: checkRestockNeeded(storage)
    };
}

// ============================================================================
// 辅助函数
// ============================================================================

/**
 * 为建筑创建存储区并添加到游戏状态
 * @param state 游戏状态
 * @param buildingId 建筑ID
 * @param buildingType 建筑类型
 * @param level 建筑等级
 * @returns 创建的存储区
 */
export function createBuildingStorage(
    state: GameState,
    buildingId: string,
    buildingType: ConsumerBuildingType,
    level: number
): BuildingStorage {
    // 确保buildingStorages存在
    if (!state.buildingStorages) {
        state.buildingStorages = {
            storages: [],
            dailyConsumption: {},
            lastUpdateDay: state.day
        };
    }

    // 检查是否已存在
    const existingStorage = state.buildingStorages.storages.find(
        s => s.buildingId === buildingId
    );
    
    if (existingStorage) {
        return existingStorage;
    }

    // 创建新存储区
    const storage = initializeBuildingStorage(buildingId, buildingType, level);
    state.buildingStorages.storages.push(storage);

    return storage;
}

/**
 * 获取建筑的存储区
 * @param state 游戏状态
 * @param buildingId 建筑ID
 * @returns 存储区或null
 */
export function getBuildingStorage(
    state: GameState,
    buildingId: string
): BuildingStorage | null {
    if (!state.buildingStorages || !state.buildingStorages.storages) {
        return null;
    }

    return state.buildingStorages.storages.find(
        s => s.buildingId === buildingId
    ) || null;
}

/**
 * 删除建筑的存储区
 * @param state 游戏状态
 * @param buildingId 建筑ID
 * @returns 是否成功删除
 */
export function removeBuildingStorage(state: GameState, buildingId: string): boolean {
    if (!state.buildingStorages || !state.buildingStorages.storages) {
        return false;
    }

    const index = state.buildingStorages.storages.findIndex(
        s => s.buildingId === buildingId
    );
    
    if (index >= 0) {
        state.buildingStorages.storages.splice(index, 1);
        return true;
    }

    return false;
}

/**
 * 更新存储区等级（建筑升级时调用）
 * @param storage 建筑存储区
 * @param newLevel 新等级
 */
export function upgradeStorageLevel(storage: BuildingStorage, newLevel: number): void {
    const newCapacity = calculateStorageCapacity(storage.buildingType, newLevel);
    storage.capacity = newCapacity;
    
    // 升级时增加物品的最大存储量
    for (const item of storage.items) {
        item.maxQuantity = Math.ceil(item.maxQuantity * 1.2); // 增加20%
    }
    
    updateStorageStatus(storage);
}

/**
 * 手动触发补货
 * @param storage 建筑存储区
 * @param state 游戏状态
 * @returns 补货结果
 */
export function manualRestock(storage: BuildingStorage, state: GameState): RestockResult {
    const playerInventory = state.resources.inventory || {};
    
    const consumptionConfig = BUILDING_CONSUMPTION[storage.buildingType];
    const buildingConsumption: Record<ItemType, number> = {};
    
    if (consumptionConfig) {
        for (const item of consumptionConfig.dailyConsumption) {
            buildingConsumption[item.itemType] = item.baseAmount;
        }
    }

    return performRestock(storage, playerInventory, buildingConsumption);
}

/**
 * 设置存储区补货策略
 * @param storage 建筑存储区
 * @param strategy 补货策略
 */
export function setRestockStrategy(storage: BuildingStorage, strategy: RestockStrategy): void {
    storage.restockStrategy = strategy;
}

/**
 * 设置存储区补货阈值
 * @param storage 建筑存储区
 * @param threshold 阈值百分比（0-100）
 */
export function setRestockThreshold(storage: BuildingStorage, threshold: number): void {
    storage.restockThreshold = Math.max(0, Math.min(100, threshold));
}
