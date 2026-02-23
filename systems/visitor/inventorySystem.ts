/**
 * 库存管理系统
 * 
 * [Phase 2 Task 5]
 * 实现游客消耗物品的库存检查与扣减机制
 * 
 * 功能：
 * 1. 消耗计算 - 根据建筑类型、游客数量和等级计算每日消耗
 * 2. 库存检查 - 检查玩家仓库是否有足够库存
 * 3. 库存扣减 - 从玩家仓库或建筑存储区扣减物品
 * 4. 服务质量计算 - 根据库存满足率计算服务质量
 * 5. 批量处理 - 处理单个建筑的每日消耗流程
 */

import { ItemType } from '../../type/enums';
import { GameState } from '../../type/state';
import { BuildingStorage, ConsumerBuildingType, StoredItem } from '../../type/visitor';
import { 
    BUILDING_CONSUMPTION, 
    ConsumptionItem, 
    BuildingConsumptionConfig 
} from '../../data/consumerBuildings';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 消耗处理结果
 */
export interface ConsumptionResult {
    /** 是否成功处理 */
    success: boolean;
    /** 实际消耗的物品 */
    consumed: Record<ItemType, number>;
    /** 短缺的物品 */
    shortages: Record<ItemType, number>;
    /** 服务质量百分比 (0-100) */
    serviceQuality: number;
    /** 调整后的收入 */
    adjustedRevenue: number;
    /** 处理日志 */
    logs: string[];
}

/**
 * 库存短缺信息
 */
export interface InventoryShortage {
    /** 物品类型 */
    itemType: ItemType;
    /** 需要数量 */
    required: number;
    /** 可用数量 */
    available: number;
    /** 缺少数量 */
    shortage: number;
}

// ============================================================================
// 消耗计算函数
// ============================================================================

/**
 * 计算每日消耗
 * @param buildingType 建筑类型
 * @param visitorCount 游客数量
 * @param level 建筑等级
 * @returns 各物品的消耗数量映射
 */
export function calculateDailyConsumption(
    buildingType: ConsumerBuildingType,
    visitorCount: number,
    level: number
): Record<ItemType, number> {
    const config = BUILDING_CONSUMPTION[buildingType];
    if (!config) {
        return {} as Record<ItemType, number>;
    }

    // 游客数量不足时不消耗
    if (visitorCount < config.minVisitorsForConsumption) {
        return {} as Record<ItemType, number>;
    }

    const result: Partial<Record<ItemType, number>> = {};

    // 等级倍率: 1 + (level-1) * levelMultiplier
    const levelFactor = 1 + (level - 1) * config.levelMultiplier;

    for (const item of config.dailyConsumption) {
        // 基础消耗 = baseAmount × 游客数 × 等级倍率
        const amount = item.baseAmount * visitorCount * levelFactor;
        
        // 向上取整并确保最小为0
        result[item.itemType] = Math.max(0, Math.ceil(amount));
    }

    return result as Record<ItemType, number>;
}

/**
 * 获取建筑的消耗配置
 * @param buildingType 建筑类型
 * @returns 消耗物品配置列表
 */
export function getBuildingConsumption(buildingType: ConsumerBuildingType): ConsumptionItem[] {
    const config = BUILDING_CONSUMPTION[buildingType];
    if (!config) {
        return [];
    }
    return config.dailyConsumption;
}

/**
 * 获取建筑的完整消耗配置
 * @param buildingType 建筑类型
 * @returns 建筑消耗配置
 */
export function getBuildingConsumptionConfig(
    buildingType: ConsumerBuildingType
): BuildingConsumptionConfig | null {
    return BUILDING_CONSUMPTION[buildingType] || null;
}

// ============================================================================
// 库存检查函数
// ============================================================================

/**
 * 检查玩家仓库是否有足够库存
 * @param state 游戏状态
 * @param requirements 需求物品映射
 * @returns 是否有足够库存
 */
export function checkPlayerInventory(
    state: GameState,
    requirements: Record<ItemType, number>
): boolean {
    const inventory = state.resources.inventory;
    
    for (const [itemType, required] of Object.entries(requirements)) {
        const available = inventory[itemType as ItemType] || 0;
        if (available < required) {
            return false;
        }
    }
    
    return true;
}

/**
 * 计算库存缺口
 * @param state 游戏状态
 * @param requirements 需求物品映射
 * @returns 每种物品缺少的数量
 */
export function calculateInventoryShortage(
    state: GameState,
    requirements: Record<ItemType, number>
): Record<ItemType, number> {
    const inventory = state.resources.inventory;
    const shortages: Partial<Record<ItemType, number>> = {};
    
    for (const [itemType, required] of Object.entries(requirements)) {
        const available = inventory[itemType as ItemType] || 0;
        const shortage = required - available;
        if (shortage > 0) {
            shortages[itemType as ItemType] = shortage;
        }
    }
    
    return shortages as Record<ItemType, number>;
}

/**
 * 获取详细的库存短缺信息
 * @param state 游戏状态
 * @param requirements 需求物品映射
 * @returns 库存短缺详细信息列表
 */
export function getDetailedShortages(
    state: GameState,
    requirements: Record<ItemType, number>
): InventoryShortage[] {
    const inventory = state.resources.inventory;
    const shortages: InventoryShortage[] = [];
    
    for (const [itemType, required] of Object.entries(requirements)) {
        const available = inventory[itemType as ItemType] || 0;
        const shortage = required - available;
        if (shortage > 0) {
            shortages.push({
                itemType: itemType as ItemType,
                required,
                available,
                shortage
            });
        }
    }
    
    return shortages;
}

// ============================================================================
// 库存扣减函数
// ============================================================================

/**
 * 从玩家仓库扣减物品
 * @param state 游戏状态
 * @param items 要扣减的物品映射
 * @returns 是否成功扣减
 */
export function deductFromPlayerInventory(
    state: GameState,
    items: Record<ItemType, number>
): boolean {
    // 先检查库存是否充足
    if (!checkPlayerInventory(state, items)) {
        return false;
    }
    
    const inventory = state.resources.inventory;
    
    // 执行扣减
    for (const [itemType, amount] of Object.entries(items)) {
        const current = inventory[itemType as ItemType] || 0;
        inventory[itemType as ItemType] = Math.max(0, current - amount);
    }
    
    return true;
}

/**
 * 从建筑存储区扣减物品
 * @param storage 建筑存储区
 * @param items 要扣减的物品映射
 * @returns 是否成功扣减
 */
export function deductFromBuildingStorage(
    storage: BuildingStorage,
    items: Record<ItemType, number>
): boolean {
    // 先检查存储区是否有足够物品
    for (const [itemType, amount] of Object.entries(items)) {
        const storedItem = storage.items.find(item => item.itemType === itemType);
        if (!storedItem || storedItem.quantity < amount) {
            return false;
        }
    }
    
    // 执行扣减
    for (const [itemType, amount] of Object.entries(items)) {
        const storedItem = storage.items.find(item => item.itemType === itemType);
        if (storedItem) {
            storedItem.quantity = Math.max(0, storedItem.quantity - amount);
            storedItem.lastConsumed = Date.now(); // 使用当前时间戳作为消耗记录
        }
    }
    
    // 更新已使用容量
    updateStorageUsedCapacity(storage);
    
    return true;
}

/**
 * 更新存储区已使用容量
 * @param storage 建筑存储区
 */
function updateStorageUsedCapacity(storage: BuildingStorage): void {
    storage.usedCapacity = storage.items.reduce((sum, item) => sum + item.quantity, 0);
}

/**
 * 尝试从玩家仓库扣减物品（允许部分扣减）
 * @param state 游戏状态
 * @param items 要扣减的物品映射
 * @returns 实际扣减的物品映射
 */
export function tryDeductFromPlayerInventory(
    state: GameState,
    items: Record<ItemType, number>
): Record<ItemType, number> {
    const inventory = state.resources.inventory;
    const deducted: Partial<Record<ItemType, number>> = {};
    
    for (const [itemType, required] of Object.entries(items)) {
        const available = inventory[itemType as ItemType] || 0;
        const toDeduct = Math.min(available, required);
        
        if (toDeduct > 0) {
            inventory[itemType as ItemType] = available - toDeduct;
            deducted[itemType as ItemType] = toDeduct;
        }
    }
    
    return deducted as Record<ItemType, number>;
}

// ============================================================================
// 服务质量计算
// ============================================================================

/**
 * 计算服务质量百分比
 * 公式: 平均(每种物品的 min(1, 可用/需求) ) × 100
 * 
 * 示例: 需要{A:10, B:20}，有{A:5, B:20}，质量 = (0.5+1)/2*100 = 75%
 * 
 * @param required 需求物品映射
 * @param available 可用物品映射
 * @returns 服务质量百分比 (0-100)
 */
export function calculateServiceQuality(
    required: Record<ItemType, number>,
    available: Record<ItemType, number>
): number {
    const itemTypes = Object.keys(required) as ItemType[];
    
    if (itemTypes.length === 0) {
        return 100; // 没有需求时，服务质量为100%
    }
    
    let totalRatio = 0;
    
    for (const itemType of itemTypes) {
        const req = required[itemType] || 0;
        const avail = available[itemType] || 0;
        
        if (req <= 0) {
            continue;
        }
        
        const ratio = Math.min(1, avail / req);
        totalRatio += ratio;
    }
    
    const averageRatio = totalRatio / itemTypes.length;
    return Math.round(averageRatio * 100);
}

/**
 * 根据服务质量计算实际收入
 * @param baseRevenue 基础收入
 * @param quality 服务质量百分比 (0-100)
 * @returns 调整后的收入
 */
export function applyServiceQualityPenalty(
    baseRevenue: number,
    quality: number
): number {
    let multiplier: number;
    
    if (quality >= 90) {
        // 优秀服务 (>90%): 10% 加成
        multiplier = 1.1;
    } else if (quality >= 80) {
        // 良好服务 (80-90%): 5% 加成
        multiplier = 1.05;
    } else if (quality >= 60) {
        // 合格服务 (60-80%): 正常收入
        multiplier = 1.0;
    } else if (quality >= 50) {
        // 较差服务 (50-60%): 20% 惩罚
        multiplier = 0.8;
    } else if (quality >= 30) {
        // 很差服务 (30-50%): 50% 惩罚
        multiplier = 0.5;
    } else {
        // 极差服务 (<30%): 80% 惩罚
        multiplier = 0.2;
    }
    
    return Math.floor(baseRevenue * multiplier);
}

/**
 * 获取服务质量等级描述
 * @param quality 服务质量百分比
 * @returns 服务质量描述
 */
export function getServiceQualityLabel(quality: number): string {
    if (quality >= 90) return '优秀';
    if (quality >= 80) return '良好';
    if (quality >= 60) return '合格';
    if (quality >= 50) return '较差';
    if (quality >= 30) return '很差';
    return '极差';
}

// ============================================================================
// 批量处理函数
// ============================================================================

/**
 * 处理单个建筑的每日消耗
 * @param state 游戏状态
 * @param buildingId 建筑ID
 * @returns 消耗处理结果
 */
export function processDailyConsumption(
    state: GameState,
    buildingId: string
): ConsumptionResult {
    const logs: string[] = [];
    
    // 查找建筑存储区
    const storage = state.buildingStorages?.storages?.find(s => s.buildingId === buildingId);
    
    if (!storage) {
        return {
            success: false,
            consumed: {} as Record<ItemType, number>,
            shortages: {} as Record<ItemType, number>,
            serviceQuality: 0,
            adjustedRevenue: 0,
            logs: [`错误: 未找到建筑 ${buildingId} 的存储区`]
        };
    }
    
    // 获取建筑类型
    const buildingType = storage.buildingType;
    
    // 获取消耗配置
    const config = getBuildingConsumptionConfig(buildingType);
    if (!config) {
        return {
            success: true,
            consumed: {} as Record<ItemType, number>,
            shortages: {} as Record<ItemType, number>,
            serviceQuality: 100,
            adjustedRevenue: 0,
            logs: [`建筑 ${buildingType} 没有消耗配置`]
        };
    }
    
    // 计算每日消耗
    // 修复：从state.grid获取建筑等级，从state.visitors获取游客数
    let buildingLevel = 1;
    let visitorCount = 0;
    
    // 从grid中查找建筑数据
    for (const row of state.grid) {
        for (const cell of row) {
            if (cell.id === buildingId) {
                buildingLevel = cell.level || 1;
                break;
            }
        }
    }
    
    // 统计建筑中的游客数
    visitorCount = state.visitors?.filter(
        v => v.currentLocation === buildingId
    ).length || 0;
    
    const requirements = calculateDailyConsumption(buildingType, visitorCount, buildingLevel);
    
    if (Object.keys(requirements).length === 0) {
        return {
            success: true,
            consumed: {} as Record<ItemType, number>,
            shortages: {} as Record<ItemType, number>,
            serviceQuality: 100,
            adjustedRevenue: 0,
            logs: [`建筑 ${buildingType} 今日无需消耗`]
        };
    }
    
    // 从存储区获取可用物品
    const available: Partial<Record<ItemType, number>> = {};
    for (const item of storage.items) {
        available[item.itemType] = item.quantity;
    }
    
    // 计算服务质量
    const serviceQuality = calculateServiceQuality(
        requirements,
        available as Record<ItemType, number>
    );
    
    // 尝试扣减物品（允许部分扣减）
    const consumed: Partial<Record<ItemType, number>> = {};
    const shortages: Partial<Record<ItemType, number>> = {};
    
    for (const [itemType, required] of Object.entries(requirements)) {
        const storedItem = storage.items.find(item => item.itemType === itemType);
        const availableQty = storedItem?.quantity || 0;
        const toDeduct = Math.min(availableQty, required);
        
        if (toDeduct > 0) {
            storedItem!.quantity -= toDeduct;
            consumed[itemType as ItemType] = toDeduct;
            logs.push(`消耗 ${itemType}: ${toDeduct}`);
        }
        
        if (toDeduct < required) {
            shortages[itemType as ItemType] = required - toDeduct;
            logs.push(`短缺 ${itemType}: 需要${required}, 可用${availableQty}, 缺少${required - toDeduct}`);
        }
    }
    
    // 更新已使用容量
    updateStorageUsedCapacity(storage);
    
    // 计算调整后的收入（这里假设基础收入为0，实际应从建筑数据获取）
    const baseRevenue = 0;
    const adjustedRevenue = applyServiceQualityPenalty(baseRevenue, serviceQuality);
    
    logs.push(`服务质量: ${serviceQuality}% (${getServiceQualityLabel(serviceQuality)})`);
    
    return {
        success: Object.keys(shortages).length === 0,
        consumed: consumed as Record<ItemType, number>,
        shortages: shortages as Record<ItemType, number>,
        serviceQuality,
        adjustedRevenue,
        logs
    };
}

/**
 * 处理所有建筑的每日消耗
 * @param state 游戏状态
 * @returns 所有建筑的消耗结果
 */
export function processAllDailyConsumption(
    state: GameState
): Record<string, ConsumptionResult> {
    const results: Record<string, ConsumptionResult> = {};
    
    if (!state.buildingStorages?.storages) {
        return results;
    }
    
    for (const storage of state.buildingStorages.storages) {
        results[storage.buildingId] = processDailyConsumption(state, storage.buildingId);
    }
    
    return results;
}

// ============================================================================
// 库存补充函数
// ============================================================================

/**
 * 向建筑存储区添加物品
 * @param storage 建筑存储区
 * @param itemType 物品类型
 * @param quantity 数量
 * @returns 实际添加的数量
 */
export function addToBuildingStorage(
    storage: BuildingStorage,
    itemType: ItemType,
    quantity: number
): number {
    // 检查是否允许存储该类型
    if (storage.allowedTypes && storage.allowedTypes.length > 0) {
        if (!storage.allowedTypes.includes(itemType)) {
            return 0;
        }
    }
    
    // 检查容量
    const availableCapacity = storage.capacity - storage.usedCapacity;
    const toAdd = Math.min(quantity, availableCapacity);
    
    if (toAdd <= 0) {
        return 0;
    }
    
    // 查找或创建存储项
    let storedItem = storage.items.find(item => item.itemType === itemType);
    if (!storedItem) {
        storedItem = {
            itemType,
            quantity: 0,
            maxQuantity: quantity * 2, // 默认最大容量为当前添加量的2倍
            dailyConsumption: 0,
            lastConsumed: 0
        };
        storage.items.push(storedItem);
    }
    
    // 添加物品
    storedItem.quantity += toAdd;
    storage.usedCapacity += toAdd;
    
    return toAdd;
}

/**
 * 从玩家仓库转移物品到建筑存储区
 * @param state 游戏状态
 * @param storage 建筑存储区
 * @param items 要转移的物品映射
 * @returns 转移结果
 */
export function transferToBuildingStorage(
    state: GameState,
    storage: BuildingStorage,
    items: Record<ItemType, number>
): { success: boolean; transferred: Record<ItemType, number>; failed: Record<ItemType, number> } {
    const transferred: Partial<Record<ItemType, number>> = {};
    const failed: Partial<Record<ItemType, number>> = {};
    
    for (const [itemType, quantity] of Object.entries(items)) {
        const inventoryQty = state.resources.inventory[itemType as ItemType] || 0;
        
        if (inventoryQty < quantity) {
            failed[itemType as ItemType] = quantity;
            continue;
        }
        
        const added = addToBuildingStorage(storage, itemType as ItemType, quantity);
        
        if (added > 0) {
            // 从玩家仓库扣减
            state.resources.inventory[itemType as ItemType] = inventoryQty - added;
            transferred[itemType as ItemType] = added;
        }
        
        if (added < quantity) {
            failed[itemType as ItemType] = quantity - added;
        }
    }
    
    return {
        success: Object.keys(failed).length === 0,
        transferred: transferred as Record<ItemType, number>,
        failed: failed as Record<ItemType, number>
    };
}

// ============================================================================
// 统计与查询函数
// ============================================================================

/**
 * 获取玩家库存摘要
 * @param state 游戏状态
 * @returns 库存摘要信息
 */
export function getInventorySummary(state: GameState): {
    totalItems: number;
    totalTypes: number;
    items: Array<{ itemType: ItemType; quantity: number }>;
} {
    const inventory = state.resources.inventory;
    const items: Array<{ itemType: ItemType; quantity: number }> = [];
    let totalItems = 0;
    
    for (const [itemType, quantity] of Object.entries(inventory)) {
        if (quantity > 0) {
            items.push({ itemType: itemType as ItemType, quantity });
            totalItems += quantity;
        }
    }
    
    return {
        totalItems,
        totalTypes: items.length,
        items
    };
}

/**
 * 获取建筑存储区摘要
 * @param storage 建筑存储区
 * @returns 存储区摘要信息
 */
export function getBuildingStorageSummary(storage: BuildingStorage): {
    storageId: string;
    buildingType: ConsumerBuildingType;
    capacity: number;
    usedCapacity: number;
    usagePercent: number;
    itemCount: number;
    items: Array<{ itemType: ItemType; quantity: number; percent: number }>;
} {
    const items = storage.items
        .filter(item => item.quantity > 0)
        .map(item => ({
            itemType: item.itemType,
            quantity: item.quantity,
            percent: storage.capacity > 0 ? (item.quantity / storage.capacity) * 100 : 0
        }));
    
    return {
        storageId: storage.storageId,
        buildingType: storage.buildingType,
        capacity: storage.capacity,
        usedCapacity: storage.usedCapacity,
        usagePercent: storage.capacity > 0 ? (storage.usedCapacity / storage.capacity) * 100 : 0,
        itemCount: items.length,
        items
    };
}

/**
 * 获取所有需要补货的建筑存储区
 * @param state 游戏状态
 * @returns 需要补货的存储区列表
 */
export function getRestockNeededStorages(state: GameState): Array<{
    storage: BuildingStorage;
    summary: ReturnType<typeof getBuildingStorageSummary>;
}> {
    const result: Array<{
        storage: BuildingStorage;
        summary: ReturnType<typeof getBuildingStorageSummary>;
    }> = [];
    
    if (!state.buildingStorages?.storages) {
        return result;
    }
    
    for (const storage of state.buildingStorages.storages) {
        const summary = getBuildingStorageSummary(storage);
        
        // 检查是否需要补货（使用率低于阈值或自动补货开启）
        if (storage.autoRestock || summary.usagePercent < storage.restockThreshold) {
            result.push({ storage, summary });
        }
    }
    
    return result;
}

// ============================================================================
// 导出默认对象
// ============================================================================

export default {
    // 消耗计算
    calculateDailyConsumption,
    getBuildingConsumption,
    getBuildingConsumptionConfig,
    
    // 库存检查
    checkPlayerInventory,
    calculateInventoryShortage,
    getDetailedShortages,
    
    // 库存扣减
    deductFromPlayerInventory,
    deductFromBuildingStorage,
    tryDeductFromPlayerInventory,
    
    // 服务质量
    calculateServiceQuality,
    applyServiceQualityPenalty,
    getServiceQualityLabel,
    
    // 批量处理
    processDailyConsumption,
    processAllDailyConsumption,
    
    // 库存补充
    addToBuildingStorage,
    transferToBuildingStorage,
    
    // 统计查询
    getInventorySummary,
    getBuildingStorageSummary,
    getRestockNeededStorages
};
