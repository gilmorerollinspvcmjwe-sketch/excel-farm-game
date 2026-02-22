/**
 * 消费建筑数据配置
 * 
 * [收入平衡调整]
 * 所有价格和收入相关数值已减少为原来的1/10
 * 确保游客经济不会破坏游戏平衡
 * 
 * [Phase 1 Task 1] 游客消耗物品类型配置
 * 定义每个游客建筑的日常消耗配置
 */

import { ConsumerBuildingDef, ConsumerBuildingType, ConsumerBuildingCategory } from '../type/visitor';
import { ItemType } from '../type/enums';

// ============================================================================
// 消耗配置类型定义
// ============================================================================

/**
 * 单个消耗物品配置
 */
export interface ConsumptionItem {
    /** 物品类型 */
    itemType: ItemType;
    /** 基础每日消耗数量（每游客） */
    baseAmount: number;
    /** 消耗波动范围 (0-1) */
    variance: number;
}

/**
 * 建筑消耗配置
 */
export interface BuildingConsumptionConfig {
    /** 建筑类型 */
    buildingType: ConsumerBuildingType;
    /** 每日消耗物品列表 */
    dailyConsumption: ConsumptionItem[];
    /** 基础消耗倍率（基于建筑等级） */
    levelMultiplier: number;
    /** 最小消耗游客数（低于此数量不消耗） */
    minVisitorsForConsumption: number;
    /** 消耗优先级（用于库存不足时的分配） */
    priority: number;
}

/**
 * 消耗计算参数
 */
export interface ConsumptionCalcParams {
    /** 建筑等级 */
    buildingLevel: number;
    /** 当前游客数量 */
    visitorCount: number;
    /** 服务质量修正 (0-1) */
    qualityModifier: number;
}

/**
 * 消费建筑定义
 * 基础价格已调整为原来的1/10
 */
export const CONSUMER_BUILDINGS: Record<ConsumerBuildingType, ConsumerBuildingDef> = {
    // 住宿类 - 价格调整为1/10
    HOTEL_1: {
        id: 'HOTEL_1',
        name: '简易旅馆',
        category: 'ACCOMMODATION',
        description: '提供基础住宿服务',
        buildCost: 500,
        capacity: 2,
        serviceQuality: 50,
        maintenanceCost: 10,
        basePrice: 5,  // 原为50，调整为5
        resourceConsumption: {},
        workerRequirement: 1,
        maxLevel: 5,
        upgradeCostMultiplier: 1.5
    },
    HOTEL_2: {
        id: 'HOTEL_2',
        name: '舒适旅馆',
        category: 'ACCOMMODATION',
        description: '提供舒适的住宿体验',
        buildCost: 1500,
        capacity: 4,
        serviceQuality: 70,
        maintenanceCost: 25,
        basePrice: 10,  // 原为100，调整为10
        resourceConsumption: {
            'WOOD': 50,
            'STONE': 30
        },
        workerRequirement: 2,
        maxLevel: 5,
        upgradeCostMultiplier: 1.5
    },
    HOTEL_3: {
        id: 'HOTEL_3',
        name: '豪华旅馆',
        category: 'ACCOMMODATION',
        description: '提供奢华的住宿服务',
        buildCost: 5000,
        capacity: 8,
        serviceQuality: 90,
        maintenanceCost: 50,
        basePrice: 20,  // 原为200，调整为20
        resourceConsumption: {
            'WOOD': 150,
            'STONE': 100,
            'IRON': 50
        },
        workerRequirement: 4,
        maxLevel: 5,
        upgradeCostMultiplier: 1.5
    },
    
    // 餐饮类 - 价格调整为1/10
    RESTAURANT: {
        id: 'RESTAURANT',
        name: '餐厅',
        category: 'FOOD',
        description: '提供各类美食',
        buildCost: 800,
        capacity: 6,
        serviceQuality: 60,
        maintenanceCost: 15,
        basePrice: 3,  // 原为30，调整为3
        resourceConsumption: {
            'WOOD': 40,
            'STONE': 20
        },
        workerRequirement: 2,
        maxLevel: 5,
        upgradeCostMultiplier: 1.5
    },
    SNACK_STAND: {
        id: 'SNACK_STAND',
        name: '小吃摊',
        category: 'FOOD',
        description: '提供快捷小吃',
        buildCost: 200,
        capacity: 3,
        serviceQuality: 40,
        maintenanceCost: 5,
        basePrice: 1,  // 原为10，调整为1
        resourceConsumption: {
            'WOOD': 15
        },
        workerRequirement: 1,
        maxLevel: 3,
        upgradeCostMultiplier: 1.3
    },
    TAVERN: {
        id: 'TAVERN',
        name: '酒馆',
        category: 'FOOD',
        description: '提供酒水和小食',
        buildCost: 600,
        capacity: 5,
        serviceQuality: 55,
        maintenanceCost: 12,
        basePrice: 2,  // 原为25，调整为2
        resourceConsumption: {
            'WOOD': 30,
            'STONE': 15
        },
        workerRequirement: 1,
        maxLevel: 5,
        upgradeCostMultiplier: 1.5
    },
    
    // 购物类 - 商品价格调整为1/10
    EQUIPMENT_SHOP: {
        id: 'EQUIPMENT_SHOP',
        name: '装备商店',
        category: 'SHOPPING',
        description: '出售各类装备',
        buildCost: 1200,
        capacity: 4,
        serviceQuality: 65,
        maintenanceCost: 20,
        basePrice: 0, // 按商品定价
        resourceConsumption: {
            'WOOD': 60,
            'STONE': 40
        },
        workerRequirement: 2,
        maxLevel: 5,
        upgradeCostMultiplier: 1.5
    },
    SOUVENIR_SHOP: {
        id: 'SOUVENIR_SHOP',
        name: '纪念品店',
        category: 'SHOPPING',
        description: '出售特色纪念品',
        buildCost: 600,
        capacity: 5,
        serviceQuality: 55,
        maintenanceCost: 12,
        basePrice: 0, // 按商品定价
        resourceConsumption: {
            'WOOD': 30,
            'STONE': 20
        },
        workerRequirement: 1,
        maxLevel: 5,
        upgradeCostMultiplier: 1.5
    }
};

/**
 * 获取建筑定义
 * @param type 建筑类型
 * @returns 建筑定义
 */
export function getConsumerBuildingDef(type: ConsumerBuildingType): ConsumerBuildingDef {
    return CONSUMER_BUILDINGS[type];
}

/**
 * 获取分类下的所有建筑
 * @param category 建筑分类
 * @returns 建筑类型数组
 */
export function getBuildingsByCategory(category: ConsumerBuildingCategory): ConsumerBuildingType[] {
    return Object.entries(CONSUMER_BUILDINGS)
        .filter(([_, def]) => def.category === category)
        .map(([type, _]) => type as ConsumerBuildingType);
}

/**
 * 获取所有消费建筑类型
 * @returns 建筑类型数组
 */
export function getAllConsumerBuildingTypes(): ConsumerBuildingType[] {
    return Object.keys(CONSUMER_BUILDINGS) as ConsumerBuildingType[];
}

/**
 * 计算建筑升级成本
 * @param type 建筑类型
 * @param currentLevel 当前等级
 * @returns 升级成本
 */
export function calculateUpgradeCost(type: ConsumerBuildingType, currentLevel: number): number {
    const def = CONSUMER_BUILDINGS[type];
    return Math.floor(def.buildCost * Math.pow(def.upgradeCostMultiplier, currentLevel));
}

/**
 * 计算建筑容量（考虑等级）
 * @param type 建筑类型
 * @param level 建筑等级
 * @returns 容量
 */
export function calculateBuildingCapacity(type: ConsumerBuildingType, level: number): number {
    const def = CONSUMER_BUILDINGS[type];
    return Math.floor(def.capacity * (1 + (level - 1) * 0.2));
}

/**
 * 计算建筑服务质量（考虑等级）
 * @param type 建筑类型
 * @param level 建筑等级
 * @returns 服务质量
 */
export function calculateBuildingQuality(type: ConsumerBuildingType, level: number): number {
    const def = CONSUMER_BUILDINGS[type];
    return Math.min(100, def.serviceQuality + (level - 1) * 10);
}

/**
 * 建筑可售商品配置
 * 商品价格已调整为原来的1/10
 */
export const BUILDING_PRODUCTS: Record<ConsumerBuildingType, Array<{
    itemType: ItemType;
    basePrice: number;
    stock: number;
}>> = {
    HOTEL_1: [],
    HOTEL_2: [],
    HOTEL_3: [],
    RESTAURANT: [
        { itemType: 'BREAD', basePrice: 1, stock: 20 },    // 原为15
        { itemType: 'MEAL', basePrice: 3, stock: 15 },     // 原为30
        { itemType: 'SOUP', basePrice: 2, stock: 15 },     // 原为25
        { itemType: 'FISH', basePrice: 3, stock: 10 }      // 原为35
    ],
    SNACK_STAND: [
        { itemType: 'COOKIE', basePrice: 1, stock: 30 },   // 原为8
        { itemType: 'BREAD', basePrice: 1, stock: 20 }     // 原为12
    ],
    TAVERN: [
        { itemType: 'BEER', basePrice: 2, stock: 25 },     // 原为20
        { itemType: 'MEAL', basePrice: 3, stock: 10 }      // 原为35
    ],
    EQUIPMENT_SHOP: [
        { itemType: 'AXE', basePrice: 10, stock: 5 },      // 原为100
        { itemType: 'PICKAXE', basePrice: 12, stock: 5 },  // 原为120
        { itemType: 'HOE', basePrice: 8, stock: 5 },       // 原为80
        { itemType: 'FISHING_ROD', basePrice: 15, stock: 3 } // 原为150
    ],
    SOUVENIR_SHOP: [
        { itemType: 'FLOWER', basePrice: 1, stock: 50 },   // 原为10
        { itemType: 'WOOL', basePrice: 2, stock: 20 },     // 原为25
        { itemType: 'FEATHER', basePrice: 1, stock: 30 }   // 原为15
    ]
};

/**
 * 获取建筑可售商品
 * @param type 建筑类型
 * @returns 商品列表
 */
export function getBuildingProducts(type: ConsumerBuildingType) {
    return BUILDING_PRODUCTS[type] || [];
}

// ============================================================================
// 建筑日常消耗配置 [Phase 1 Task 1]
// ============================================================================

/**
 * 建筑每日消耗配置
 * 定义每个消费建筑日常运营所需的物品消耗
 * 
 * 消耗规则：
 * 1. 餐厅/小吃摊/酒馆：消耗食材和饮品
 * 2. 装备店/纪念品店：消耗原材料用于制作/补货
 * 3. 住宿类建筑：消耗基础物资（ firewood, cloth等）
 * 
 * 消耗数量计算公式：
 * 实际消耗 = baseAmount × visitorCount × (1 + (level-1) × levelMultiplier) × qualityModifier × (1 ± variance)
 */
export const BUILDING_CONSUMPTION: Record<ConsumerBuildingType, BuildingConsumptionConfig> = {
    // --- 住宿类 ---
    HOTEL_1: {
        buildingType: 'HOTEL_1',
        dailyConsumption: [
            { itemType: 'FIREWOOD', baseAmount: 2, variance: 0.2 },      // 取暖/烹饪
            { itemType: 'WATER', baseAmount: 3, variance: 0.3 },         // 生活用水
        ],
        levelMultiplier: 0.15,
        minVisitorsForConsumption: 1,
        priority: 1
    },
    HOTEL_2: {
        buildingType: 'HOTEL_2',
        dailyConsumption: [
            { itemType: 'FIREWOOD', baseAmount: 4, variance: 0.2 },
            { itemType: 'WATER', baseAmount: 5, variance: 0.3 },
            { itemType: 'CLOTH', baseAmount: 0.5, variance: 0.1 },       // 床上用品
            { itemType: 'BREAD', baseAmount: 1, variance: 0.2 },         // 早餐供应
        ],
        levelMultiplier: 0.2,
        minVisitorsForConsumption: 1,
        priority: 2
    },
    HOTEL_3: {
        buildingType: 'HOTEL_3',
        dailyConsumption: [
            { itemType: 'FIREWOOD', baseAmount: 8, variance: 0.2 },
            { itemType: 'WATER', baseAmount: 10, variance: 0.3 },
            { itemType: 'CLOTH', baseAmount: 1, variance: 0.1 },
            { itemType: 'BREAD', baseAmount: 2, variance: 0.2 },
            { itemType: 'CAKE', baseAmount: 0.5, variance: 0.1 },        // 高级点心
            { itemType: 'HERB', baseAmount: 0.3, variance: 0.1 },        // 香薰/卫生
        ],
        levelMultiplier: 0.25,
        minVisitorsForConsumption: 1,
        priority: 3
    },

    // --- 餐饮类 ---
    RESTAURANT: {
        buildingType: 'RESTAURANT',
        dailyConsumption: [
            // 主食食材
            { itemType: 'BREAD', baseAmount: 2, variance: 0.3 },
            { itemType: 'CHICKEN_MEAT', baseAmount: 1.5, variance: 0.4 },
            { itemType: 'BEEF', baseAmount: 1, variance: 0.4 },
            { itemType: 'PORK', baseAmount: 1, variance: 0.4 },
            // 蔬菜
            { itemType: 'CARROT', baseAmount: 1, variance: 0.3 },
            { itemType: 'CABBAGE', baseAmount: 1, variance: 0.3 },
            // 水产
            { itemType: 'FISH', baseAmount: 1, variance: 0.5 },
            { itemType: 'GRASS_CARP', baseAmount: 0.8, variance: 0.5 },
            { itemType: 'BASS', baseAmount: 0.5, variance: 0.5 },
            // 调料/其他
            { itemType: 'HERB', baseAmount: 0.5, variance: 0.2 },
            { itemType: 'FIREWOOD', baseAmount: 3, variance: 0.2 },      // 烹饪燃料
            { itemType: 'WATER', baseAmount: 2, variance: 0.2 },
        ],
        levelMultiplier: 0.2,
        minVisitorsForConsumption: 1,
        priority: 5
    },
    SNACK_STAND: {
        buildingType: 'SNACK_STAND',
        dailyConsumption: [
            { itemType: 'BREAD', baseAmount: 3, variance: 0.3 },
            { itemType: 'BERRY', baseAmount: 2, variance: 0.4 },
            { itemType: 'CORN', baseAmount: 1.5, variance: 0.3 },
            { itemType: 'COOKIE', baseAmount: 1, variance: 0.2 },
            { itemType: 'EGG', baseAmount: 1, variance: 0.3 },
            { itemType: 'FLOUR', baseAmount: 1, variance: 0.2 },
        ],
        levelMultiplier: 0.15,
        minVisitorsForConsumption: 1,
        priority: 4
    },
    TAVERN: {
        buildingType: 'TAVERN',
        dailyConsumption: [
            // 饮品
            { itemType: 'WHEAT_ALE', baseAmount: 3, variance: 0.4 },
            { itemType: 'BERRY_WINE', baseAmount: 2, variance: 0.4 },
            { itemType: 'BEER', baseAmount: 2.5, variance: 0.4 },
            { itemType: 'CORN_WHISKEY', baseAmount: 1, variance: 0.3 },
            { itemType: 'MILK', baseAmount: 1, variance: 0.3 },          // 调制饮品
            // 下酒菜
            { itemType: 'CHICKEN_MEAT', baseAmount: 1, variance: 0.4 },
            { itemType: 'PORK', baseAmount: 0.8, variance: 0.4 },
            { itemType: 'NUTS', baseAmount: 1, variance: 0.3 },          // 假设存在
            { itemType: 'BREAD', baseAmount: 1.5, variance: 0.3 },
        ],
        levelMultiplier: 0.2,
        minVisitorsForConsumption: 1,
        priority: 4
    },

    // --- 购物类 ---
    EQUIPMENT_SHOP: {
        buildingType: 'EQUIPMENT_SHOP',
        dailyConsumption: [
            // 制作材料
            { itemType: 'WOOD', baseAmount: 5, variance: 0.3 },
            { itemType: 'STONE', baseAmount: 3, variance: 0.3 },
            { itemType: 'IRON_ORE', baseAmount: 2, variance: 0.4 },
            { itemType: 'COPPER_ORE', baseAmount: 1, variance: 0.4 },
            { itemType: 'LEATHER', baseAmount: 1, variance: 0.3 },
            { itemType: 'FIBER', baseAmount: 2, variance: 0.3 },
            // 燃料
            { itemType: 'COAL', baseAmount: 2, variance: 0.2 },
            { itemType: 'FIREWOOD', baseAmount: 3, variance: 0.2 },
        ],
        levelMultiplier: 0.25,
        minVisitorsForConsumption: 1,
        priority: 3
    },
    SOUVENIR_SHOP: {
        buildingType: 'SOUVENIR_SHOP',
        dailyConsumption: [
            // 纺织材料
            { itemType: 'WOOL', baseAmount: 2, variance: 0.3 },
            { itemType: 'FEATHER', baseAmount: 3, variance: 0.4 },
            { itemType: 'COTTON', baseAmount: 2, variance: 0.3 },
            { itemType: 'CLOTH', baseAmount: 1.5, variance: 0.2 },
            // 装饰材料
            { itemType: 'FLOWER', baseAmount: 2, variance: 0.4 },
            { itemType: 'HERB', baseAmount: 1, variance: 0.3 },
            { itemType: 'BONE', baseAmount: 0.5, variance: 0.2 },
            { itemType: 'WOOD', baseAmount: 2, variance: 0.3 },
        ],
        levelMultiplier: 0.2,
        minVisitorsForConsumption: 1,
        priority: 2
    }
};

// ============================================================================
// 消耗计算函数
// ============================================================================

/**
 * 计算建筑每日消耗
 * @param buildingType 建筑类型
 * @param params 计算参数
 * @returns 各物品的消耗数量映射
 */
export function calculateDailyConsumption(
    buildingType: ConsumerBuildingType,
    params: ConsumptionCalcParams
): Record<ItemType, number> {
    const config = BUILDING_CONSUMPTION[buildingType];
    if (!config) {
        return {} as Record<ItemType, number>;
    }

    // 游客数量不足时不消耗
    if (params.visitorCount < config.minVisitorsForConsumption) {
        return {} as Record<ItemType, number>;
    }

    const result: Partial<Record<ItemType, number>> = {};

    // 等级倍率: 1 + (level-1) * levelMultiplier
    const levelFactor = 1 + (params.buildingLevel - 1) * config.levelMultiplier;

    for (const item of config.dailyConsumption) {
        // 基础消耗 = baseAmount * 游客数 * 等级倍率 * 服务质量修正
        let amount = item.baseAmount * params.visitorCount * levelFactor * params.qualityModifier;
        
        // 应用随机波动
        const variance = (Math.random() * 2 - 1) * item.variance; // -variance 到 +variance
        amount = amount * (1 + variance);
        
        // 向上取整并确保最小为1（如果有消耗）
        result[item.itemType] = Math.max(0, Math.ceil(amount));
    }

    return result as Record<ItemType, number>;
}

/**
 * 获取建筑的消耗配置
 * @param buildingType 建筑类型
 * @returns 消耗配置
 */
export function getBuildingConsumptionConfig(buildingType: ConsumerBuildingType): BuildingConsumptionConfig | null {
    return BUILDING_CONSUMPTION[buildingType] || null;
}

/**
 * 计算所有建筑的总消耗预览
 * @param buildings 建筑列表（包含类型、等级、游客数）
 * @returns 总消耗物品映射
 */
export function calculateTotalConsumptionPreview(
    buildings: Array<{
        type: ConsumerBuildingType;
        level: number;
        visitorCount: number;
        qualityModifier?: number;
    }>
): Record<ItemType, number> {
    const total: Partial<Record<ItemType, number>> = {};

    for (const building of buildings) {
        const consumption = calculateDailyConsumption(building.type, {
            buildingLevel: building.level,
            visitorCount: building.visitorCount,
            qualityModifier: building.qualityModifier ?? 1.0
        });

        for (const [itemType, amount] of Object.entries(consumption)) {
            const type = itemType as ItemType;
            total[type] = (total[type] || 0) + amount;
        }
    }

    return total as Record<ItemType, number>;
}

/**
 * 获取所有消耗物品类型列表
 * @returns 去重后的物品类型数组
 */
export function getAllConsumptionItemTypes(): ItemType[] {
    const types = new Set<ItemType>();
    
    for (const config of Object.values(BUILDING_CONSUMPTION)) {
        for (const item of config.dailyConsumption) {
            types.add(item.itemType);
        }
    }
    
    return Array.from(types);
}

/**
 * 检查消耗物品是否存在于游戏中
 * 注意：需要在游戏初始化时调用，确保所有消耗物品都已定义
 * @param availableItems 游戏中可用的物品类型集合
 * @returns 缺失的物品类型列表
 */
export function validateConsumptionItems(availableItems: Set<ItemType>): ItemType[] {
    const allConsumptionTypes = getAllConsumptionItemTypes();
    const missing: ItemType[] = [];
    
    for (const type of allConsumptionTypes) {
        if (!availableItems.has(type)) {
            missing.push(type);
        }
    }
    
    return missing;
}
