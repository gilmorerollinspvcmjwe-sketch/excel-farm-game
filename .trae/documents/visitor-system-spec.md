
# Excel Farm - 游客系统完整设计文档

## 一、系统架构概览

```
┌─────────────────────────────────────────────────────────────────┐
│                     游客系统架构图                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐  │
│  │ 游客生成系统  │────▶│ 消费建筑系统  │────▶│ 经济统计系统  │  │
│  │ (VisitorGen) │     │ (Buildings)  │     │ (Economy)    │  │
│  └──────────────┘     └──────────────┘     └──────────────┘  │
│         │                    │                    │              │
│         ▼                    ▼                    ▼              │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐  │
│  │ 物资供应链   │────▶│ 员工招募系统  │────▶│ 文化科技树   │  │
│  │ (Supply)     │     │ (Staffing)    │     │ (Culture)    │  │
│  └──────────────┘     └──────────────┘     └──────────────┘  │
│         │                    │                    │              │
│         └────────────────────┴────────────────────┘              │
│                              ▼                                  │
│                     ┌──────────────┐                          │
│                     │ 任务互动系统  │                          │
│                     │ (Quests)     │                          │
│                     └──────────────┘                          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 二、游客生成与行为系统

### 2.1 数据结构定义

```typescript
// type/visitor.ts
export interface VisitorData {
    id: string;
    name: string;
    gender: '男' | '女';
    age: number;
    
    // 游客属性
    rarity: VisitorRarity;      // R/SR/SSR/UR
    personality: string;       // MBTI 类型
    interests: InterestTag[];  // 兴趣标签
    culturalTaste: number;     // 文化品味 0-100
    
    // 状态
    currentLocation: string;    // 当前所在建筑ID
    satisfaction: number;      // 满意度 0-100
    moneySpent: number;        // 已花费金钱
    itemsPurchased: number;     // 购买物品数
    stayDays: number;          // 已停留天数
    maxStayDays: number;       // 最大停留天数
    isRecruitable: boolean;    // 是否可招募为员工
    
    // AI 行为状态
    currentActivity: VisitorActivity;
    activityTimer: number;
    pathQueue: string[];       // 路径队列
    
    // 记录
    visitDate: number;         // 来访日期
    lastInteractionDay: number;
}

export type VisitorRarity = 'R' | 'SR' | 'SSR' | 'UR';

export type InterestTag = 
    | 'FARMING'      // 农业
    | 'RANCHING'     // 畜牧
    | 'FISHING'      // 渔业
    | 'CRAFTING'     // 手工艺
    | 'FOOD'         // 美食
    | 'CULTURE'      // 文化
    | 'ADVENTURE'    // 冒险
    | 'SHOPPING';    // 购物

export type VisitorActivity = 
    | 'ARRIVING'        // 到达中
    | 'EXPLORING'       // 探索中
    | 'EATING'          // 就餐中
    | 'SHOPPING'        // 购物中
    | 'STAYING'         // 住宿中
    | 'INTERACTING'     // 互动中
    | 'LEAVING';        // 离开中

// 区域吸引力计算参数
export interface AttractionParams {
    culturalLevel: number;        // 文化等级
    infrastructureScore: number;    // 基础设施评分
    beautyScore: number;          // 美观评分
    serviceQuality: number;       // 服务质量
}
```

### 2.2 游客生成算法

```typescript
// systems/visitor/visitorGenerator.ts

/**
 * 每日游客生成
 */
export function generateDailyVisitors(
    currentDay: number,
    attractionParams: AttractionParams,
    maxVisitors: number
): VisitorData[] {
    const visitors: VisitorData[] = [];
    
    // 基础游客数
    let baseCount = Math.floor(attractionParams.culturalLevel * 0.5);
    
    // 文化等级加成
    baseCount = Math.floor(baseCount * (1 + attractionParams.culturalLevel * 0.1));
    
    // 基础设施加成
    baseCount = Math.floor(baseCount * (1 + attractionParams.infrastructureScore * 0.05));
    
    // 美观度加成
    baseCount = Math.floor(baseCount * (1 + attractionParams.beautyScore * 0.03));
    
    // 随机波动 ±20%
    const fluctuation = 0.8 + Math.random() * 0.4;
    const actualCount = Math.min(
        maxVisitors,
        Math.max(1, Math.floor(baseCount * fluctuation))
    );
    
    // 生成游客
    for (let i = 0; i &lt; actualCount; i++) {
        visitors.push(generateSingleVisitor(attractionParams));
    }
    
    return visitors;
}

/**
 * 生成单个游客
 */
function generateSingleVisitor(params: AttractionParams): VisitorData {
    // 稀有度分布
    const rarity = rollRarity(params.culturalLevel);
    
    // 兴趣标签
    const interests = generateInterests(rarity);
    
    // 停留天数
    const baseStay = rarity === 'UR' ? 10 : 
                    rarity === 'SSR' ? 7 : 
                    rarity === 'SR' ? 5 : 3;
    const maxStayDays = baseStay + Math.floor(Math.random() * 3);
    
    return {
        id: `visitor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: generateVisitorName(),
        gender: Math.random() &gt; 0.5 ? '男' : '女',
        age: 18 + Math.floor(Math.random() * 50),
        rarity,
        personality: getRandomMBTI(),
        interests,
        culturalTaste: 30 + Math.random() * 70,
        
        currentLocation: null,
        satisfaction: 50 + Math.random() * 20,
        moneySpent: 0,
        itemsPurchased: 0,
        stayDays: 0,
        maxStayDays,
        isRecruitable: rarity !== 'R' &amp;&amp; Math.random() &gt; 0.7,
        
        currentActivity: 'ARRIVING',
        activityTimer: 0,
        pathQueue: [],
        
        visitDate: currentDay,
        lastInteractionDay: currentDay
    };
}

/**
 * 稀有度抽取
 */
function rollRarity(culturalLevel: number): VisitorRarity {
    const roll = Math.random() * 100;
    
    // 文化等级影响 SR/SSR/UR 概率
    const srBonus = Math.min(10, culturalLevel * 0.5);
    const ssrBonus = Math.min(5, culturalLevel * 0.25);
    const urBonus = Math.min(2, culturalLevel * 0.1);
    
    if (roll &lt; 1 + urBonus) return 'UR';
    if (roll &lt; 6 + urBonus + ssrBonus) return 'SSR';
    if (roll &lt; 21 + urBonus + ssrBonus + srBonus) return 'SR';
    return 'R';
}
```

### 2.3 游客 AI 行为树

```typescript
// systems/visitor/visitorAI.ts

export interface VisitorBehaviorTree {
    selector: CompositeNode;
}

export type BehaviorNode = 
    | SelectorNode 
    | SequenceNode 
    | ActionNode 
    | ConditionNode;

export interface SelectorNode {
    type: 'SELECTOR';
    children: BehaviorNode[];
    currentChildIndex: number;
}

export interface SequenceNode {
    type: 'SEQUENCE';
    children: BehaviorNode[];
    currentChildIndex: number;
}

export interface ActionNode {
    type: 'ACTION';
    action: VisitorAction;
    duration: number;
    progress: number;
}

export interface ConditionNode {
    type: 'CONDITION';
    condition: (visitor: VisitorData, state: GameState) =&gt; boolean;
}

export type VisitorAction =
    | 'EXPLORE'
    | 'EAT'
    | 'SHOP'
    | 'REST'
    | 'INTERACT'
    | 'LEAVE';

/**
 * 游客每日行为决策
 */
export function processVisitorDaily(
    visitor: VisitorData,
    gameState: GameState,
    deltaTicks: number
): VisitorBehaviorResult {
    const result: VisitorBehaviorResult = {
        actions: [],
        stateUpdates: {},
        satisfactionChange: 0
    };
    
    // 执行行为树
    const behaviorTree = buildBehaviorTree(visitor);
    const actionResult = executeBehaviorTree(behaviorTree, visitor, gameState, deltaTicks);
    
    result.actions = actionResult.actions;
    
    // 更新满意度
    result.satisfactionChange = calculateSatisfactionChange(visitor, actionResult);
    
    return result;
}

/**
 * 构建行为树
 */
function buildBehaviorTree(visitor: VisitorData): VisitorBehaviorTree {
    return {
        selector: {
            type: 'SELECTOR',
            currentChildIndex: 0,
            children: [
                // 优先级 1: 检查是否离开
                buildLeaveCheck(visitor),
                // 优先级 2: 检查是否饥饿
                buildHungerCheck(visitor),
                // 优先级 3: 检查是否疲惫
                buildTirednessCheck(visitor),
                // 优先级 4: 探索兴趣点
                buildExploreBehavior(visitor),
                // 优先级 5: 购物
                buildShoppingBehavior(visitor),
                // 优先级 6: 互动
                buildInteractBehavior(visitor)
            ]
        }
    };
}

/**
 * 满意度计算
 */
function calculateSatisfactionChange(
    visitor: VisitorData,
    actions: VisitorAction[]
): number {
    let change = 0;
    
    // 服务质量影响
    const serviceBonus = visitor.satisfaction &gt; 80 ? 2 : 
                         visitor.satisfaction &gt; 50 ? 1 : 0;
    change += serviceBonus;
    
    // 等待时间惩罚
    const waitPenalty = actions.filter(a =&gt; a === 'WAITING').length * -1;
    change += waitPenalty;
    
    // 消费体验加成
    const shoppingBonus = actions.filter(a =&gt; a === 'SHOPPING').length * 2;
    change += shoppingBonus;
    
    // 兴趣匹配加成
    const interestMatchBonus = calculateInterestMatchBonus(visitor);
    change += interestMatchBonus;
    
    // 限制在 ±10
    return Math.max(-10, Math.min(10, change));
}
```

---

## 三、消费建筑体系

### 3.1 建筑数据结构

```typescript
// type/consumerBuildings.ts

export interface ConsumerBuildingDef {
    type: ConsumerBuildingType;
    name: string;
    category: ConsumerBuildingCategory;
    
    // 等级系统
    maxLevel: number;
    baseCost: BuildingCost;
    upgradeCost: (level: number) =&gt; BuildingCost;
    
    // 容量与服务
    capacity: number;           // 基础容量
    capacityPerLevel: number;    // 每级增加容量
    serviceQuality: number;      // 服务质量 0-100
    serviceQualityPerLevel: number;
    
    // 经济模型
    maintenanceCost: number;     // 每日维护成本
    maintenanceCostPerLevel: number;
    basePrice: number;          // 基础消费价格
    priceMultiplier: number;     // 价格倍率
    taxRate: number;            // 税率
    
    // 资源消耗
    resourceConsumption: Record&lt;ItemType, number&gt;;
    productionOutput?: Record&lt;ItemType, number&gt;;
    
    // 员工配置
    requiredWorkers: number;
    workerRoles: WorkerRole[];
}

export type ConsumerBuildingType =
    // 基础消费设施
    | 'HOTEL_1' | 'HOTEL_2' | 'HOTEL_3'  // 旅馆（1-3星）
    | 'RESTAURANT' | 'SNACK_STAND'        // 餐饮
    | 'TAVERN'                           // 酒馆
    // 特色商业
    | 'EQUIPMENT_SHOP'
    | 'SOUVENIR_SHOP'
    | 'CULTURAL_CENTER'
    | 'ENTERTAINMENT_HALL';

export type ConsumerBuildingCategory =
    | 'ACCOMMODATION'  // 住宿
    | 'FOOD'          // 餐饮
    | 'SHOPPING'      // 购物
    | 'CULTURE'       // 文化
    | 'ENTERTAINMENT'; // 娱乐

export interface HotelDef extends ConsumerBuildingDef {
    starRating: 1 | 2 | 3;
    roomCount: number;
    amenities: string[];
    pricePerNight: number;
}

export interface RestaurantDef extends ConsumerBuildingDef {
    cuisineType: string[];
    menuItems: MenuItem[];
    seatingCapacity: number;
    priceRange: { min: number; max: number };
}

export interface MenuItem {
    id: string;
    name: string;
    requiredIngredients: Record&lt;ItemType, number&gt;;
    price: number;
    satisfactionBonus: number;
    preparationTime: number;
}
```

### 3.2 三级消费建筑配置

```typescript
// data/consumerBuildings.ts

export const CONSUMER_BUILDINGS: Record&lt;ConsumerBuildingType, ConsumerBuildingDef&gt; = {
    
    // ===== 基础消费设施：旅馆 =====
    [ConsumerBuildingType.HOTEL_1]: {
        type: ConsumerBuildingType.HOTEL_1,
        name: "简易旅馆",
        category: 'ACCOMMODATION',
        maxLevel: 3,
        baseCost: { gold: 500, wood: 100 },
        upgradeCost: (level) =&gt; ({ 
            gold: 300 * level, 
            wood: 50 * level 
        }),
        capacity: 2,
        capacityPerLevel: 1,
        serviceQuality: 50,
        serviceQualityPerLevel: 10,
        maintenanceCost: 10,
        maintenanceCostPerLevel: 5,
        basePrice: 50,
        priceMultiplier: 1.0,
        taxRate: 0.1,
        resourceConsumption: {},
        requiredWorkers: 1,
        workerRoles: ['RECEPTIONIST', 'CLEANER']
    },
    
    [ConsumerBuildingType.HOTEL_2]: {
        type: ConsumerBuildingType.HOTEL_2,
        name: "舒适旅馆",
        category: 'ACCOMMODATION',
        maxLevel: 3,
        baseCost: { gold: 1500, wood: 200, stone: 100 },
        upgradeCost: (level) =&gt; ({ 
            gold: 800 * level, 
            wood: 100 * level,
            stone: 50 * level
        }),
        capacity: 4,
        capacityPerLevel: 2,
        serviceQuality: 70,
        serviceQualityPerLevel: 10,
        maintenanceCost: 25,
        maintenanceCostPerLevel: 10,
        basePrice: 100,
        priceMultiplier: 1.2,
        taxRate: 0.12,
        resourceConsumption: {
            [ItemType.WATER]: 2,
            [ItemType.FIBER]: 1
        },
        requiredWorkers: 2,
        workerRoles: ['RECEPTIONIST', 'CLEANER', 'CONCIERGE']
    },
    
    [ConsumerBuildingType.HOTEL_3]: {
        type: ConsumerBuildingType.HOTEL_3,
        name: "豪华旅馆",
        category: 'ACCOMMODATION',
        maxLevel: 3,
        baseCost: { gold: 5000, wood: 400, stone: 300 },
        upgradeCost: (level) =&gt; ({ 
            gold: 2500 * level, 
            wood: 200 * level,
            stone: 150 * level
        }),
        capacity: 8,
        capacityPerLevel: 4,
        serviceQuality: 90,
        serviceQualityPerLevel: 5,
        maintenanceCost: 50,
        maintenanceCostPerLevel: 20,
        basePrice: 200,
        priceMultiplier: 1.5,
        taxRate: 0.15,
        resourceConsumption: {
            [ItemType.WATER]: 5,
            [ItemType.FIBER]: 3,
            [ItemType.FLOWER]: 1
        },
        requiredWorkers: 4,
        workerRoles: ['RECEPTIONIST', 'CLEANER', 'CONCIERGE', 'CHEF']
    },
    
    // ===== 餐饮供应区 =====
    [ConsumerBuildingType.RESTAURANT]: {
        type: ConsumerBuildingType.RESTAURANT,
        name: "餐厅",
        category: 'FOOD',
        maxLevel: 3,
        baseCost: { gold: 800, wood: 150 },
        upgradeCost: (level) =&gt; ({ 
            gold: 500 * level, 
            wood: 80 * level 
        }),
        capacity: 6,
        capacityPerLevel: 3,
        serviceQuality: 60,
        serviceQualityPerLevel: 10,
        maintenanceCost: 15,
        maintenanceCostPerLevel: 8,
        basePrice: 30,
        priceMultiplier: 1.0,
        taxRate: 0.1,
        resourceConsumption: {
            [ItemType.WATER]: 3,
            [ItemType.WOOD]: 1
        },
        requiredWorkers: 2,
        workerRoles: ['CHEF', 'WAITER']
    },
    
    [ConsumerBuildingType.SNACK_STAND]: {
        type: ConsumerBuildingType.SNACK_STAND,
        name: "小吃摊",
        category: 'FOOD',
        maxLevel: 2,
        baseCost: { gold: 200, wood: 50 },
        upgradeCost: (level) =&gt; ({ 
            gold: 100 * level, 
            wood: 25 * level 
        }),
        capacity: 3,
        capacityPerLevel: 2,
        serviceQuality: 40,
        serviceQualityPerLevel: 10,
        maintenanceCost: 5,
        maintenanceCostPerLevel: 2,
        basePrice: 10,
        priceMultiplier: 1.0,
        taxRate: 0.08,
        resourceConsumption: {},
        requiredWorkers: 1,
        workerRoles: ['VENDOR']
    },
    
    // ===== 特色商业设施 =====
    [ConsumerBuildingType.EQUIPMENT_SHOP]: {
        type: ConsumerBuildingType.EQUIPMENT_SHOP,
        name: "装备商店",
        category: 'SHOPPING',
        maxLevel: 3,
        baseCost: { gold: 1200, wood: 100, stone: 50 },
        upgradeCost: (level) =&gt; ({ 
            gold: 800 * level, 
            wood: 50 * level,
            stone: 30 * level
        }),
        capacity: 4,
        capacityPerLevel: 2,
        serviceQuality: 65,
        serviceQualityPerLevel: 10,
        maintenanceCost: 20,
        maintenanceCostPerLevel: 10,
        basePrice: 0,
        priceMultiplier: 1.2,
        taxRate: 0.12,
        resourceConsumption: {},
        requiredWorkers: 2,
        workerRoles: ['SHOPKEEPER', 'CRAFTSMAN']
    },
    
    [ConsumerBuildingType.SOUVENIR_SHOP]: {
        type: ConsumerBuildingType.SOUVENIR_SHOP,
        name: "纪念品店",
        category: 'SHOPPING',
        maxLevel: 3,
        baseCost: { gold: 600, wood: 80 },
        upgradeCost: (level) =&gt; ({ 
            gold: 400 * level, 
            wood: 40 * level 
        }),
        capacity: 5,
        capacityPerLevel: 2,
        serviceQuality: 55,
        serviceQualityPerLevel: 10,
        maintenanceCost: 12,
        maintenanceCostPerLevel: 5,
        basePrice: 0,
        priceMultiplier: 1.5,
        taxRate: 0.1,
        resourceConsumption: {},
        requiredWorkers: 1,
        workerRoles: ['SHOPKEEPER']
    },
    
    [ConsumerBuildingType.CULTURAL_CENTER]: {
        type: ConsumerBuildingType.CULTURAL_CENTER,
        name: "文化中心",
        category: 'CULTURE',
        maxLevel: 3,
        baseCost: { gold: 2000, wood: 200, stone: 100 },
        upgradeCost: (level) =&gt; ({ 
            gold: 1500 * level, 
            wood: 100 * level,
            stone: 50 * level
        }),
        capacity: 10,
        capacityPerLevel: 5,
        serviceQuality: 80,
        serviceQualityPerLevel: 10,
        maintenanceCost: 30,
        maintenanceCostPerLevel: 15,
        basePrice: 20,
        priceMultiplier: 1.0,
        taxRate: 0.05,
        resourceConsumption: {
            [ItemType.FLOWER]: 2
        },
        requiredWorkers: 3,
        workerRoles: ['GUIDE', 'ARTIST', 'CURATOR']
    }
};
```

### 3.3 消费建筑经济模型

```typescript
// systems/visitor/consumerEconomy.ts

export interface BuildingEconomyResult {
    revenue: number;
    maintenanceCost: number;
    taxPaid: number;
    profit: number;
    resourceConsumed: Record&lt;ItemType, number&gt;;
    itemsProduced: Record&lt;ItemType, number&gt;;
}

/**
 * 每日消费建筑经济结算
 */
export function processConsumerBuildingDaily(
    building: CellData,
    visitors: VisitorData[],
    resources: ResourceState,
    day: number
): BuildingEconomyResult {
    const def = CONSUMER_BUILDINGS[building.type as ConsumerBuildingType];
    const result: BuildingEconomyResult = {
        revenue: 0,
        maintenanceCost: 0,
        taxPaid: 0,
        profit: 0,
        resourceConsumed: {},
        itemsProduced: {}
    };
    
    // 1. 计算维护成本
    result.maintenanceCost = calculateMaintenanceCost(building, def, day);
    
    // 2. 计算资源消耗
    result.resourceConsumed = calculateResourceConsumption(building, def, visitors.length);
    
    // 3. 计算消费收入
    result.revenue = calculateVisitorSpending(building, def, visitors);
    
    // 4. 计算税收
    result.taxPaid = result.revenue * def.taxRate;
    
    // 5. 计算利润
    result.profit = result.revenue - result.maintenanceCost - result.taxPaid;
    
    return result;
}

/**
 * 计算维护成本
 */
function calculateMaintenanceCost(
    building: CellData,
    def: ConsumerBuildingDef,
    day: number
): number {
    const level = building.level || 1;
    let cost = def.maintenanceCost + def.maintenanceCostPerLevel * (level - 1);
    
    // 天气影响
    if (isStormyDay(day)) {
        cost *= 1.2; // 暴风雨增加 20% 维护
    }
    
    return Math.floor(cost);
}

/**
 * 计算游客消费
 */
function calculateVisitorSpending(
    building: CellData,
    def: ConsumerBuildingDef,
    visitors: VisitorData[]
): number {
    let totalRevenue = 0;
    const level = building.level || 1;
    
    // 筛选在该建筑的游客
    const relevantVisitors = visitors.filter(v =&gt; 
        v.currentLocation === building.id &amp;&amp; 
        v.currentActivity === getActivityForBuilding(def.category)
    );
    
    for (const visitor of relevantVisitors) {
        // 基础消费
        let spending = def.basePrice;
        
        // 等级倍率
        spending *= (1 + (level - 1) * 0.2);
        
        // 服务质量影响
        const serviceQuality = def.serviceQuality + def.serviceQualityPerLevel * (level - 1);
        spending *= 0.8 + (serviceQuality / 100) * 0.4; // 80%-120%
        
        // 游客稀有度影响
        const rarityMultiplier = visitor.rarity === 'UR' ? 2.0 :
                              visitor.rarity === 'SSR' ? 1.5 :
                              visitor.rarity === 'SR' ? 1.2 : 1.0;
        spending *= rarityMultiplier;
        
        // 兴趣匹配加成
        if (hasMatchingInterest(visitor, def.category)) {
            spending *= 1.3; // 兴趣匹配 +30%
        }
        
        totalRevenue += Math.floor(spending);
        
        // 更新游客消费记录
        visitor.moneySpent += Math.floor(spending);
        visitor.itemsPurchased++;
        visitor.satisfaction = Math.min(100, visitor.satisfaction + 5);
    }
    
    return totalRevenue;
}
```

---

## 四、物资供应系统

### 4.1 供应链数据结构

```typescript
// type/supplyChain.ts

export interface SupplyChainNode {
    id: string;
    type: 'PRODUCER' | 'PROCESSOR' | 'RETAILER';
    buildingId: string;
    itemTypes: ItemType[];
    capacity: number;
    currentStock: Record&lt;ItemType, number&gt;;
    maxStock: Record&lt;ItemType, number&gt;;
    productionRate: Record&lt;ItemType, number&gt;;  // 每日产量
    consumptionRate: Record&lt;ItemType, number&gt;; // 每日消耗
}

export interface SupplyLink {
    fromNodeId: string;
    toNodeId: string;
    itemType: ItemType;
    quantity: number;
    priority: number;
    autoRestock: boolean;
    restockThreshold: number;
    restockAmount: number;
}

export interface SupplyChainState {
    nodes: SupplyChainNode[];
    links: SupplyLink[];
    shortages: Record&lt;ItemType, number&gt;;
    surplus: Record&lt;ItemType, number&gt;;
}
```

### 4.2 餐饮供应链

```typescript
// systems/supplyChain/foodSupply.ts

/**
 * 餐饮物资供应链
 */
export const FOOD_SUPPLY_CHAIN: SupplyChainConfig = {
    // 生产者：农场、牧场、渔场
    producers: [
        {
            id: 'farm_producer',
            buildingTypes: [CellType.FARM],
            produces: [
                ItemType.WHEAT,
                ItemType.CARROT,
                ItemType.POTATO,
                ItemType.STRAWBERRY,
                ItemType.COTTON
            ]
        },
        {
            id: 'ranch_producer',
            buildingTypes: [CellType.BARN],
            produces: [
                ItemType.EGG,
                ItemType.MILK,
                ItemType.WOOL,
                ItemType.CHICKEN_MEAT,
                ItemType.BEEF,
                ItemType.MUTTON,
                ItemType.PORK
            ]
        },
        {
            id: 'fishery_producer',
            buildingTypes: [CellType.FISHING_HUT],
            produces: [
                ItemType.FISH,
                ItemType.SHRIMP,
                ItemType.CRAB
            ]
        }
    ],
    
    // 处理器：厨房、磨坊
    processors: [
        {
            id: 'kitchen_processor',
            buildingTypes: [CellType.KITCHEN],
            consumes: [
                ItemType.WHEAT,
                ItemType.EGG,
                ItemType.MILK,
                ItemType.CARROT,
                ItemType.POTATO,
                ItemType.FISH,
                ItemType.CHICKEN_MEAT
            ],
            produces: [
                ItemType.BREAD,
                ItemType.CAKE,
                ItemType.COOKIE,
                ItemType.MEAL,
                ItemType.SOUP,
                ItemType.CHEESE,
                ItemType.BUTTER
            ]
        },
        {
            id: 'mill_processor',
            buildingTypes: [CellType.MILL],
            consumes: [ItemType.WHEAT],
            produces: [ItemType.FLOUR]
        }
    ],
    
    // 零售商：餐厅、小吃摊、酒馆
    retailers: [
        {
            id: 'restaurant_retailer',
            buildingTypes: [ConsumerBuildingType.RESTAURANT],
            requires: [
                ItemType.BREAD,
                ItemType.MEAL,
                ItemType.SOUP,
                ItemType.CHEESE,
                ItemType.BUTTER,
                ItemType.FISH,
                ItemType.CHICKEN_MEAT,
                ItemType.BEEF
            ]
        },
        {
            id: 'snack_retailer',
            buildingTypes: [ConsumerBuildingType.SNACK_STAND],
            requires: [
                ItemType.COOKIE,
                ItemType.BREAD,
                ItemType.FRUIT
            ]
        },
        {
            id: 'tavern_retailer',
            buildingTypes: [CellType.TAVERN],
            requires: [
                ItemType.BEER,
                ItemType.MEAL,
                ItemType.SNACK
            ]
        }
    ],
    
    // 自动补货阈值
    autoRestock: {
        enabled: true,
        threshold: 0.3,  // 库存低于30%时补货
        checkInterval: 1,  // 每日检查
        logisticsCostMultiplier: 1.0
    }
};

/**
 * 供应链每日处理
 */
export function processSupplyChainDaily(
    state: SupplyChainState,
    grid: CellData[][],
    day: number
): SupplyChainResult {
    const result: SupplyChainResult = {
        transported: {},
        shortages: {},
        surplus: {},
        logisticsCost: 0
    };
    
    // 1. 生产阶段
    for (const node of state.nodes.filter(n =&gt; n.type === 'PRODUCER')) {
        processProducerNode(node, grid);
    }
    
    // 2. 处理阶段
    for (const node of state.nodes.filter(n =&gt; n.type === 'PROCESSOR')) {
        processProcessorNode(node, grid);
    }
    
    // 3. 运输阶段
    for (const link of state.links) {
        const transportResult = processSupplyLink(link, state);
        if (transportResult.transported &gt; 0) {
            result.transported[link.itemType] = 
                (result.transported[link.itemType] || 0) + transportResult.transported;
            result.logisticsCost += transportResult.cost;
        }
        if (transportResult.shortage) {
            result.shortages[link.itemType] = 
                (result.shortages[link.itemType] || 0) + transportResult.shortage;
        }
    }
    
    // 4. 零售阶段
    for (const node of state.nodes.filter(n =&gt; n.type === 'RETAILER')) {
        processRetailerNode(node, grid);
    }
    
    // 5. 短缺预警
    for (const [itemType, amount] of Object.entries(result.shortages)) {
        if (amount &gt; 0) {
            triggerShortageAlert(itemType as ItemType, amount);
        }
    }
    
    return result;
}
```

### 4.3 库存管理与自动补货

```typescript
// systems/supplyChain/inventoryManager.ts

export interface InventoryAlert {
    itemType: ItemType;
    alertType: 'SHORTAGE' | 'SURPLUS' | 'CRITICAL';
    currentStock: number;
    threshold: number;
    buildingId: string;
}

export class InventoryManager {
    private alerts: InventoryAlert[] = [];
    
    /**
     * 检查库存状态
     */
    checkInventoryStatus(
        node: SupplyChainNode,
        day: number
    ): InventoryAlert[] {
        const nodeAlerts: InventoryAlert[] = [];
        
        for (const [itemType, currentStock] of Object.entries(node.currentStock)) {
            const maxStock = node.maxStock[itemType as ItemType] || 100;
            const stockRatio = currentStock / maxStock;
            
            // 短缺检查
            if (stockRatio &lt; 0.1) {
                nodeAlerts.push({
                    itemType: itemType as ItemType,
                    alertType: 'CRITICAL',
                    currentStock,
                    threshold: maxStock * 0.1,
                    buildingId: node.buildingId
                });
            } else if (stockRatio &lt; 0.3) {
                nodeAlerts.push({
                    itemType: itemType as ItemType,
                    alertType: 'SHORTAGE',
                    currentStock,
                    threshold: maxStock * 0.3,
                    buildingId: node.buildingId
                });
            }
            
            // 过剩检查
            if (stockRatio &gt; 0.95) {
                nodeAlerts.push({
                    itemType: itemType as ItemType,
                    alertType: 'SURPLUS',
                    currentStock,
                    threshold: maxStock * 0.95,
                    buildingId: node.buildingId
                });
            }
        }
        
        this.alerts.push(...nodeAlerts);
        return nodeAlerts;
    }
    
    /**
     * 自动补货
     */
    autoRestock(
        node: SupplyChainNode,
        links: SupplyLink[],
        day: number
    ): RestockResult {
        const result: RestockResult = {
            restocked: {},
            cost: 0,
            success: true
        };
        
        for (const link of links.filter(l =&gt; l.autoRestock &amp;&amp; l.toNodeId === node.id)) {
            const currentStock = node.currentStock[link.itemType] || 0;
            
            if (currentStock &lt; link.restockThreshold) {
                const amountToRestock = Math.min(
                    link.restockAmount,
                    (node.maxStock[link.itemType] || 100) - currentStock
                );
                
                if (amountToRestock &gt; 0) {
                    const fromNode = links.find(l =&gt; l.fromNodeId === link.fromNodeId);
                    if (fromNode) {
                        const transportCost = calculateTransportCost(link, amountToRestock);
                        result.restocked[link.itemType] = amountToRestock;
                        result.cost += transportCost;
                        
                        // 更新库存
                        node.currentStock[link.itemType] = currentStock + amountToRestock;
                    }
                }
            }
        }
        
        return result;
    }
}
```

---

## 五、员工招募系统

### 5.1 员工招募数据结构

```typescript
// type/visitorStaffing.ts

export interface RecruitCandidate {
    visitorId: string;
    visitor: VisitorData;
    salaryRequirement: number;  // 复用现有薪资计算
    startingBonus: number;
    isNegotiable: boolean;
    
    // 招募条件
    requirements: {
        culturalLevel?: number;
        reputation?: number;
        satisfactionThreshold?: number;
    };
}
```

### 5.2 可招募游客生成

```typescript
// systems/visitor/recruitmentGenerator.ts
import { calculateWorkerSalary } from '../workers/utils';

/**
 * 从游客中生成可招募候选人
 */
export function generateRecruitCandidates(
    visitors: VisitorData[],
    gameState: GameState
): RecruitCandidate[] {
    const candidates: RecruitCandidate[] = [];
    
    for (const visitor of visitors) {
        if (!visitor.isRecruitable) continue;
        
        // 检查招募条件
        if (!checkRecruitmentRequirements(visitor, gameState)) continue;
        
        const candidate = createRecruitCandidate(visitor, gameState);
        candidates.push(candidate);
    }
    
    // 按稀有度排序
    return candidates.sort((a, b) =&gt; {
        const rarityOrder = { UR: 0, SSR: 1, SR: 2, R: 3 };
        return rarityOrder[a.visitor.rarity] - rarityOrder[b.visitor.rarity];
    });
}

/**
 * 创建招募候选人
 */
function createRecruitCandidate(
    visitor: VisitorData,
    gameState: GameState
): RecruitCandidate {
    // 创建临时WorkerData用于计算薪资
    const tempWorker = createTempWorkerFromVisitor(visitor);
    
    // 复用现有薪资计算公式
    const salaryRequirement = calculateWorkerSalary(tempWorker);
    
    return {
        visitorId: visitor.id,
        visitor,
        salaryRequirement,
        startingBonus: Math.floor(salaryRequirement * 0.5),
        isNegotiable: visitor.rarity !== 'UR',
        
        requirements: {
            culturalLevel: Math.max(1, Math.floor(visitor.culturalTaste * 0.1)),
            reputation: Math.floor(visitor.satisfaction * 0.5),
            satisfactionThreshold: 80
        }
    };
}

/**
 * 从游客创建临时员工数据（用于薪资计算）
 */
function createTempWorkerFromVisitor(visitor: VisitorData): any {
    // 根据游客稀有度设置初始等级
    const startLevel = visitor.rarity === 'UR' ? 10 :
                      visitor.rarity === 'SSR' ? 5 :
                      visitor.rarity === 'SR' ? 3 : 1;
    
    // 根据游客兴趣生成特质
    const traits = generateTraitsFromVisitor(visitor);
    
    return {
        rarity: visitor.rarity,
        rpg: {
            level: startLevel
        },
        traits
    };
}

/**
 * 从游客兴趣生成特质
 */
function generateTraitsFromVisitor(visitor: VisitorData): string[] {
    const traits: string[] = [];
    
    // 根据兴趣标签生成对应特质
    if (visitor.interests.includes('FARMING')) {
        traits.push('HARD_WORKER');
    }
    if (visitor.interests.includes('CRAFTING')) {
        traits.push('CRAFTY');
    }
    if (visitor.interests.includes('FOOD')) {
        traits.push('GOURMET');
    }
    
    return traits;
}
```

### 5.3 现有薪资计算说明

游客转为员工后，**完全复用现有的薪资计算系统**，无需额外开发。

```typescript
// 复用 systems/workers/utils.ts 中的 calculateWorkerSalary

/**
 * 现有薪资计算公式：
 * 基础日薪(3) + (等级 - 1) + (特质数量 + 1(性格))
 * 然后应用特质修正
 */

// 示例计算：
// - 基础: 3
// - 等级2: +1
// - 2个特质 + 1个性格: +3
// - 合计: 7
// - 应用特质修正后取整
```

---

## 六、任务与互动系统

### 6.1 游客任务系统

```typescript
// type/visitorQuests.ts

export interface VisitorQuest {
    id: string;
    visitorId: string;
    questType: VisitorQuestType;
    title: string;
    description: string;
    
    // 任务目标
    objectives: QuestObjective[];
    
    // 奖励
    rewards: {
        gold?: number;
        reputation?: number;
        items?: Record&lt;ItemType, number&gt;;
        visitorSatisfaction?: number;
        recruitmentBonus?: number;
    };
    
    // 时间限制
    deadlineDay?: number;
    isUrgent: boolean;
    
    // 状态
    status: 'AVAILABLE' | 'ACTIVE' | 'COMPLETED' | 'FAILED' | 'EXPIRED';
    progress: number;
    acceptedDay?: number;
    completedDay?: number;
}

export type VisitorQuestType =
    | 'DAILY'        // 日常任务
    | 'SPECIAL'      // 特殊事件任务
    | 'LONG_TERM'    // 长期发展任务
    | 'URGENT';      // 紧急任务

export interface QuestObjective {
    type: ObjectiveType;
    target: string | number;
    current: number;
    required: number;
    description: string;
}

export type ObjectiveType =
    | 'COLLECT'       // 收集物品
    | 'BUILD'         // 建造建筑
    | 'UPGRADE'       // 升级建筑
    | 'SERVE'         // 服务游客
    | 'ACHIEVE'       // 达成目标
    | 'INTERACT';     // 互动

export interface VisitorRequest {
    id: string;
    visitorId: string;
    requestType: VisitorRequestType;
    description: string;
    urgency: 'LOW' | 'MEDIUM' | 'HIGH';
    
    // 需求
    requirements: {
        itemType?: ItemType;
        amount?: number;
        buildingType?: string;
        serviceType?: string;
    };
    
    // 奖励
    reward: {
        gold?: number;
        satisfaction?: number;
        tip?: number;
    };
    
    // 状态
    status: 'PENDING' | 'IN_PROGRESS' | 'FULFILLED' | 'REJECTED';
    timeoutDay: number;
}

export type VisitorRequestType =
    | 'ITEM'          // 需要物品
    | 'SERVICE'       // 需要服务
    | 'INFORMATION'   // 需要信息
    | 'ESCORT'        // 需要陪同
    | 'CUSTOM';       // 特殊需求
```

### 6.2 任务生成与管理

```typescript
// systems/visitor/questManager.ts

export class VisitorQuestManager {
    private activeQuests: Map&lt;string, VisitorQuest&gt; = new Map();
    private questHistory: string[] = [];
    
    /**
     * 生成每日任务
     */
    generateDailyQuests(
        visitors: VisitorData[],
        day: number
    ): VisitorQuest[] {
        const quests: VisitorQuest[] = [];
        
        // 每个游客最多1个日常任务
        for (const visitor of visitors) {
            if (Math.random() &gt; 0.3) continue; // 70%概率生成任务
            
            const quest = this.createDailyQuest(visitor, day);
            quests.push(quest);
            this.activeQuests.set(quest.id, quest);
        }
        
        return quests;
    }
    
    /**
     * 创建日常任务
     */
    private createDailyQuest(
        visitor: VisitorData,
        day: number
    ): VisitorQuest {
        const questType = this.selectQuestType(visitor);
        const objectives = this.generateObjectives(questType, visitor);
        const rewards = this.generateRewards(questType, visitor);
        
        return {
            id: `quest_${day}_${visitor.id}`,
            visitorId: visitor.id,
            questType,
            title: this.getQuestTitle(questType, visitor),
            description: this.getQuestDescription(questType, visitor),
            objectives,
            rewards,
            deadlineDay: day + 3,
            isUrgent: false,
            status: 'AVAILABLE',
            progress: 0,
            acceptedDay: undefined,
            completedDay: undefined
        };
    }
    
    /**
     * 处理游客请求
     */
    handleVisitorRequest(
        request: VisitorRequest,
        gameState: GameState
    ): RequestResult {
        const result: RequestResult = {
            success: false,
            rewards: {},
            satisfactionChange: 0
        };
        
        // 检查是否能满足请求
        const canFulfill = this.checkRequestFulfillment(request, gameState);
        if (!canFulfill) {
            result.satisfactionChange = -5;
            return result;
        }
        
        // 执行请求
        const executeResult = this.executeRequest(request, gameState);
        result.success = executeResult.success;
        result.rewards = executeResult.rewards;
        result.satisfactionChange = 10;
        
        return result;
    }
    
    /**
     * 更新任务进度
     */
    updateQuestProgress(
        questId: string,
        objectiveType: ObjectiveType,
        progressDelta: number
    ): QuestUpdateResult {
        const quest = this.activeQuests.get(questId);
        if (!quest || quest.status !== 'ACTIVE') {
            return { questUpdated: false, questCompleted: false };
        }
        
        const objective = quest.objectives.find(o =&gt; o.type === objectiveType);
        if (objective) {
            objective.current = Math.min(objective.required, objective.current + progressDelta);
        }
        
        // 检查是否完成
        const allCompleted = quest.objectives.every(o =&gt; o.current &gt;= o.required);
        
        if (allCompleted) {
            quest.status = 'COMPLETED';
            return { questUpdated: true, questCompleted: true, rewards: quest.rewards };
        }
        
        return { questUpdated: true, questCompleted: false };
    }
}
```

---

## 七、经济与数据统计

### 7.1 游客经济模型

```typescript
// systems/visitor/visitorEconomy.ts

export interface VisitorEconomyState {
    totalRevenue: number;
    totalExpenses: number;
    totalProfit: number;
    taxCollected: number;
    moneyInCirculation: number;
    
    // 分类收入
    revenueByCategory: Record&lt;ConsumerBuildingCategory, number&gt;;
    
    // 游客统计
    totalVisitors: number;
    visitorsByRarity: Record&lt;VisitorRarity, number&gt;;
    averageSpending: number;
    averageSatisfaction: number;
    
    // 经济指标
    inflationRate: number;
    unemploymentRate: number;
    gdpGrowth: number;
}

export interface EconomicBalanceConfig {
    targetInflation: number;
    maxInflation: number;
    minInflation: number;
    taxRateAdjustment: number;
    priceAdjustmentFactor: number;
}

export const ECONOMIC_BALANCE_CONFIG: EconomicBalanceConfig = {
    targetInflation: 0.02,      // 目标通胀率 2%
    maxInflation: 0.10,         // 最大通胀率 10%
    minInflation: -0.05,        // 最小通胀率 -5%
    taxRateAdjustment: 0.01,    // 税率调整幅度 1%
    priceAdjustmentFactor: 0.05  // 价格调整幅度 5%
};

/**
 * 每日经济结算
 */
export function processVisitorEconomyDaily(
    state: VisitorEconomyState,
    visitors: VisitorData[],
    buildings: CellData[],
    day: number
): VisitorEconomyResult {
    const result: VisitorEconomyResult = {
        dailyRevenue: 0,
        dailyExpenses: 0,
        dailyProfit: 0,
        dailyTax: 0,
        inflationChange: 0,
        statsUpdate: {}
    };
    
    // 1. 计算各建筑收入
    for (const building of buildings.filter(b =&gt; 
        Object.values(ConsumerBuildingType).includes(b.type as ConsumerBuildingType)
    )) {
        const economyResult = processConsumerBuildingDaily(building, visitors, state as any, day);
        result.dailyRevenue += economyResult.revenue;
        result.dailyExpenses += economyResult.maintenanceCost;
        result.dailyTax += economyResult.taxPaid;
    }
    
    // 2. 计算员工薪资支出
    result.dailyExpenses += calculateDailySalaries();
    
    // 3. 计算利润
    result.dailyProfit = result.dailyRevenue - result.dailyExpenses - result.dailyTax;
    
    // 4. 更新经济状态
    state.totalRevenue += result.dailyRevenue;
    state.totalExpenses += result.dailyExpenses;
    state.totalProfit += result.dailyProfit;
    state.taxCollected += result.dailyTax;
    
    // 5. 计算通胀率
    result.inflationChange = calculateInflation(state);
    
    // 6. 经济平衡调节
    applyEconomicBalance(state, result.inflationChange);
    
    // 7. 更新统计数据
    result.statsUpdate = updateVisitorStatistics(state, visitors, day);
    
    return result;
}

/**
 * 计算通胀率
 */
function calculateInflation(state: VisitorEconomyState): number {
    const moneySupplyGrowth = state.moneyInCirculation &gt; 0 
        ? (state.totalRevenue / state.moneyInCirculation) 
        : 0;
    
    const baseInflation = moneySupplyGrowth * 0.5;
    
    // 限制在合理范围内
    return Math.max(
        ECONOMIC_BALANCE_CONFIG.minInflation,
        Math.min(ECONOMIC_BALANCE_CONFIG.maxInflation, baseInflation)
    );
}

/**
 * 应用经济平衡调节
 */
function applyEconomicBalance(
    state: VisitorEconomyState,
    inflation: number
): void {
    const config = ECONOMIC_BALANCE_CONFIG;
    
    // 通胀过高：提高税率
    if (inflation &gt; config.targetInflation + 0.02) {
        // 临时提高税率
    }
    
    // 通胀过低（通缩）：降低税率
    if (inflation &lt; config.targetInflation - 0.02) {
        // 临时降低税率
    }
    
    // 价格自动调节
    const priceAdjustment = inflation * config.priceAdjustmentFactor;
}
```

### 7.2 游客数据看板

```typescript
// type/visitorStatistics.ts

export interface VisitorDashboardData {
    // 客流量统计
    visitorCount: {
        total: number;
        daily: number;
        weekly: number;
        monthly: number;
        byRarity: Record&lt;VisitorRarity, number&gt;;
    };
    
    // 消费分析
    spending: {
        total: number;
        dailyAverage: number;
        perVisitor: number;
        byCategory: Record&lt;ConsumerBuildingCategory, number&gt;;
        byRarity: Record&lt;VisitorRarity, number&gt;;
    };
    
    // 满意度趋势
    satisfaction: {
        average: number;
        trend: 'UP' | 'DOWN' | 'STABLE';
        byRarity: Record&lt;VisitorRarity, number&gt;;
        history: number[];
    };
    
    // 员工效率
    staffEfficiency: {
        average: number;
        byRole: Record&lt;WorkerRole, number&gt;;
        productivity: number;
        satisfaction: number;
    };
    
    // 建筑利用率
    buildingUtilization: {
        byType: Record&lt;ConsumerBuildingType, number&gt;;
        peakHours: number[];
        capacityUsed: number;
    };
    
    // 经济指标
    economy: {
        revenue: number;
        expenses: number;
        profit: number;
        profitMargin: number;
        roi: number;
        inflation: number;
    };
}

export interface VisitorDataPoint {
    day: number;
    value: number;
    label: string;
}

/**
 * 生成游客数据看板
 */
export function generateVisitorDashboard(
    state: GameState,
    history: SeasonalStats[]
): VisitorDashboardData {
    const dashboard: VisitorDashboardData = {
        visitorCount: {
            total: 0,
            daily: 0,
            weekly: 0,
            monthly: 0,
            byRarity: { R: 0, SR: 0, SSR: 0, UR: 0 }
        },
        spending: {
            total: 0,
            dailyAverage: 0,
            perVisitor: 0,
            byCategory: {},
            byRarity: { R: 0, SR: 0, SSR: 0, UR: 0 }
        },
        satisfaction: {
            average: 0,
            trend: 'STABLE',
            byRarity: { R: 0, SR: 0, SSR: 0, UR: 0 },
            history: []
        },
        staffEfficiency: {
            average: 0,
            byRole: {},
            productivity: 0,
            satisfaction: 0
        },
        buildingUtilization: {
            byType: {},
            peakHours: [],
            capacityUsed: 0
        },
        economy: {
            revenue: 0,
            expenses: 0,
            profit: 0,
            profitMargin: 0,
            roi: 0,
            inflation: 0
        }
    };
    
    // 填充数据...
    
    return dashboard;
}
```

---

## 八、文化科技发展

### 8.1 游客科技树

```typescript
// data/visitorTech.ts

export interface VisitorTechNode {
    id: string;
    name: string;
    description: string;
    category: VisitorTechCategory;
    
    // 研究成本
    cost: {
        gold: number;
        researchPoints: number;
        requiredCulturalLevel: number;
    };
    
    // 前置科技
    prerequisites: string[];
    
    // 效果
    effects: TechEffect[];
    
    // UI
    icon: string;
    tier: 1 | 2 | 3 | 4;
}

export type VisitorTechCategory =
    | 'SERVICE'        // 服务提升
    | 'INFRASTRUCTURE' // 设施升级
    | 'ATTRACTION'    // 吸引力增强
    | 'CULTURE';      // 文化发展

export interface TechEffect {
    type: TechEffectType;
    value: number;
    target?: string;
    description: string;
}

export type TechEffectType =
    | 'SERVICE_QUALITY_BOOST'
    | 'CAPACITY_INCREASE'
    | 'ATTRACTION_BOOST'
    | 'PRICE_MULTIPLIER'
    | 'MAINTENANCE_REDUCTION'
    | 'VISITOR_GENERATION_BOOST'
    | 'RARE_VISITOR_CHANCE'
    | 'SATISFACTION_BOOST'
    | 'CULTURAL_LEVEL_INCREASE';

export const VISITOR_TECH_TREE: Record&lt;string, VisitorTechNode&gt; = {
    // ===== 服务提升 =====
    'BASIC_SERVICE': {
        id: 'BASIC_SERVICE',
        name: '基础服务培训',
        description: '提升员工基本服务技能',
        category: 'SERVICE',
        cost: { gold: 500, researchPoints: 10, requiredCulturalLevel: 1 },
        prerequisites: [],
        effects: [
            { type: 'SERVICE_QUALITY_BOOST', value: 10, description: '服务质量+10' },
            { type: 'SATISFACTION_BOOST', value: 5, description: '游客满意度+5' }
        ],
        icon: 'Heart',
        tier: 1
    },
    
    'ADVANCED_SERVICE': {
        id: 'ADVANCED_SERVICE',
        name: '高级服务培训',
        description: '员工掌握高级服务技巧',
        category: 'SERVICE',
        cost: { gold: 1500, researchPoints: 25, requiredCulturalLevel: 2 },
        prerequisites: ['BASIC_SERVICE'],
        effects: [
            { type: 'SERVICE_QUALITY_BOOST', value: 20, description: '服务质量+20' },
            { type: 'PRICE_MULTIPLIER', value: 1.1, description: '价格可提升10%' }
        ],
        icon: 'Star',
        tier: 2
    },
    
    'LUXURY_SERVICE': {
        id: 'LUXURY_SERVICE',
        name: '奢华服务',
        description: '提供五星级服务体验',
        category: 'SERVICE',
        cost: { gold: 5000, researchPoints: 50, requiredCulturalLevel: 3 },
        prerequisites: ['ADVANCED_SERVICE'],
        effects: [
            { type: 'SERVICE_QUALITY_BOOST', value: 35, description: '服务质量+35' },
            { type: 'RARE_VISITOR_CHANCE', value: 0.05, description: '稀有游客概率+5%' },
            { type: 'PRICE_MULTIPLIER', value: 1.25, description: '价格可提升25%' }
        ],
        icon: 'Crown',
        tier: 3
    },
    
    // ===== 设施升级 =====
    'BASIC_INFRASTRUCTURE': {
        id: 'BASIC_INFRASTRUCTURE',
        name: '基础设施改善',
        description: '改善道路和基础设施',
        category: 'INFRASTRUCTURE',
        cost: { gold: 800, researchPoints: 15, requiredCulturalLevel: 1 },
        prerequisites: [],
        effects: [
            { type: 'CAPACITY_INCREASE', value: 1.2, description: '建筑容量+20%' },
            { type: 'ATTRACTION_BOOST', value: 5, description: '区域吸引力+5' }
        ],
        icon: 'Road',
        tier: 1
    },
    
    'ADVANCED_INFRASTRUCTURE': {
        id: 'ADVANCED_INFRASTRUCTURE',
        name: '设施升级改造',
        description: '全面升级基础设施',
        category: 'INFRASTRUCTURE',
        cost: { gold: 2500, researchPoints: 40, requiredCulturalLevel: 2 },
        prerequisites: ['BASIC_INFRASTRUCTURE'],
        effects: [
            { type: 'CAPACITY_INCREASE', value: 1.4, description: '建筑容量+40%' },
            { type: 'MAINTENANCE_REDUCTION', value: 0.8, description: '维护成本-20%' },
            { type: 'ATTRACTION_BOOST', value: 15, description: '区域吸引力+15' }
        ],
        icon: 'Building2',
        tier: 2
    },
    
    'MODERN_INFRASTRUCTURE': {
        id: 'MODERN_INFRASTRUCTURE',
        name: '现代化设施',
        description: '打造世界级基础设施',
        category: 'INFRASTRUCTURE',
        cost: { gold: 8000, researchPoints: 80, requiredCulturalLevel: 4 },
        prerequisites: ['ADVANCED_INFRASTRUCTURE'],
        effects: [
            { type: 'CAPACITY_INCREASE', value: 1.7, description: '建筑容量+70%' },
            { type: 'MAINTENANCE_REDUCTION', value: 0.6, description: '维护成本-40%' },
            { type: 'ATTRACTION_BOOST', value: 30, description: '区域吸引力+30' }
        ],
        icon: 'City',
        tier: 4
    },
    
    // ===== 吸引力增强 =====
    'MARKETING_BASIC': {
        id: 'MARKETING_BASIC',
        name: '基础营销',
        description: '开展基础宣传活动',
        category: 'ATTRACTION',
        cost: { gold: 600, researchPoints: 12, requiredCulturalLevel: 1 },
        prerequisites: [],
        effects: [
            { type: 'VISITOR_GENERATION_BOOST', value: 1.2, description: '游客生成+20%' },
            { type: 'ATTRACTION_BOOST', value: 8, description: '区域吸引力+8' }
        ],
        icon: 'Megaphone',
        tier: 1
    },
    
    'MARKETING_ADVANCED': {
        id: 'MARKETING_ADVANCED',
        name: '品牌营销',
        description: '建立品牌知名度',
        category: 'ATTRACTION',
        cost: { gold: 2000, researchPoints: 35, requiredCulturalLevel: 3 },
        prerequisites: ['MARKETING_BASIC'],
        effects: [
            { type: 'VISITOR_GENERATION_BOOST', value: 1.5, description: '游客生成+50%' },
            { type: 'RARE_VISITOR_CHANCE', value: 0.03, description: '稀有游客概率+3%' },
            { type: 'ATTRACTION_BOOST', value: 20, description: '区域吸引力+20' }
        ],
        icon: 'Globe',
        tier: 3
    },
    
    // ===== 文化发展 =====
    'CULTURE_FESTIVAL': {
        id: 'CULTURE_FESTIVAL',
        name: '文化节庆',
        description: '举办年度文化庆典',
        category: 'CULTURE',
        cost: { gold: 1000, researchPoints: 20, requiredCulturalLevel: 2 },
        prerequisites: [],
        effects: [
            { type: 'CULTURAL_LEVEL_INCREASE', value: 1, description: '文化等级+1' },
            { type: 'SATISFACTION_BOOST', value: 10, description: '游客满意度+10' },
            { type: 'RARE_VISITOR_CHANCE', value: 0.02, description: '稀有游客概率+2%' }
        ],
        icon: 'PartyPopper',
        tier: 2
    },
    
    'CULTURE_HERITAGE': {
        id: 'CULTURE_HERITAGE',
        name: '文化遗产保护',
        description: '保护和传承地方文化',
        category: 'CULTURE',
        cost: { gold: 3000, researchPoints: 50, requiredCulturalLevel: 4 },
        prerequisites: ['CULTURE_FESTIVAL'],
        effects: [
            { type: 'CULTURAL_LEVEL_INCREASE', value: 2, description: '文化等级+2' },
            { type: 'ATTRACTION_BOOST', value: 25, description: '区域吸引力+25' },
            { type: 'RARE_VISITOR_CHANCE', value: 0.08, description: '稀有游客概率+8%' }
        ],
        icon: 'Landmark',
        tier: 4
    }
};
```

### 8.2 文化传播系统

```typescript
// systems/visitor/cultureSystem.ts

export interface CultureSpreadState {
    culturalLevel: number;
    culturalInfluence: number;
    reputation: number;
    unlockedContent: string[];
    culturalEvents: CulturalEvent[];
}

export interface CulturalEvent {
    id: string;
    type: CulturalEventType;
    name: string;
    description: string;
    startDay: number;
    duration: number;
    effects: CultureEffect[];
    isActive: boolean;
}

export type CulturalEventType = 
    | 'FESTIVAL'      // 节庆
    | 'EXHIBITION'    // 展览
    | 'PERFORMANCE'   // 表演
    | 'WORKSHOP';     // 工作坊

export interface CultureEffect {
    type: CultureEffectType;
    value: number;
    duration: number;
}

export type CultureEffectType =
    | 'ATTRACTION_BOOST'
    | 'SATISFACTION_BOOST'
    | 'SPENDING_BOOST'
    | 'RARE_VISITOR_BOOST';

/**
 * 每日文化传播处理
 */
export function processCultureSpreadDaily(
    state: CultureSpreadState,
    visitors: VisitorData[],
    day: number
): CultureSpreadResult {
    const result: CultureSpreadResult = {
        influenceChange: 0,
        eventsTriggered: [],
        unlockedContent: [],
        satisfactionBoost: 0
    };
    
    // 1. 通过游客互动提升文化影响力
    for (const visitor of visitors) {
        if (visitor.interests.includes('CULTURE')) {
            state.culturalInfluence += 0.1 * (visitor.rarity === 'UR' ? 5 : 
                                               visitor.rarity === 'SSR' ? 3 : 
                                               visitor.rarity === 'SR' ? 2 : 1);
            result.influenceChange += 0.1;
        }
    }
    
    // 2. 检查文化等级提升
    const newCulturalLevel = calculateCulturalLevel(state.culturalInfluence);
    if (newCulturalLevel > state.culturalLevel) {
        state.culturalLevel = newCulturalLevel;
        const unlocks = unlockCulturalContent(newCulturalLevel);
        result.unlockedContent = unlocks;
        state.unlockedContent.push(...unlocks);
    }
    
    // 3. 检查文化事件触发
    const triggeredEvents = checkCulturalEvents(state, day);
    result.eventsTriggered = triggeredEvents;
    state.culturalEvents.push(...triggeredEvents);
    
    // 4. 处理活跃事件
    for (const event of state.culturalEvents.filter(e => e.isActive)) {
        const eventResult = processActiveCulturalEvent(event, day);
        result.satisfactionBoost += eventResult.satisfactionBoost;
    }
    
    return result;
}

/**
 * 计算文化等级
 */
function calculateCulturalLevel(influence: number): number {
    if (influence >= 1000) return 5;
    if (influence >= 500) return 4;
    if (influence >= 200) return 3;
    if (influence >= 50) return 2;
    if (influence >= 10) return 1;
    return 0;
}

/**
 * 解锁文化内容
 */
function unlockCulturalContent(level: number): string[] {
    const unlocks: string[] = [];
    
    switch (level) {
        case 1:
            unlocks.push('CULTURAL_CENTER_BUILDING');
            break;
        case 2:
            unlocks.push('FESTIVAL_EVENT');
            break;
        case 3:
            unlocks.push('ADVANCED_SOUVENIRS');
            break;
        case 4:
            unlocks.push('LEGENDARY_VISITORS');
            break;
        case 5:
            unlocks.push('WORLD_HERITAGE_STATUS');
            break;
    }
    
    return unlocks;
}
```

---

## 九、系统集成与配置

### 9.1 配置文件系统

```typescript
// config/visitorConfig.ts

export const VISITOR_CONFIG = {
    // 游客生成
    generation: {
        baseVisitorCount: 1,
        maxVisitorsPerDay: 50,
        culturalLevelMultiplier: 0.5,
        infrastructureMultiplier: 0.3,
        beautyMultiplier: 0.2
    },
    
    // 稀有度概率
    rarity: {
        R: 0.75,
        SR: 0.18,
        SSR: 0.05,
        UR: 0.02
    },
    
    // 经济平衡
    economy: {
        targetInflation: 0.02,
        maxInflation: 0.10,
        minInflation: -0.05,
        baseTaxRate: 0.1,
        priceElasticity: 0.8
    },
    
    // 满意度
    satisfaction: {
        baseSatisfaction: 50,
        maxSatisfaction: 100,
        minSatisfaction: 0,
        serviceWeight: 0.4,
        waitTimeWeight: 0.2,
        spendingWeight: 0.2,
        interestMatchWeight: 0.2
    },
    
    // 员工招募
    recruitment: {
        baseRecruitmentChance: 0.3,
        satisfactionThreshold: 80,
        minStayDaysForRecruitment: 2
    }
};

// 建筑等级配置
export const BUILDING_LEVEL_CONFIG = {
    maxLevel: 5,
    upgradeCostMultiplier: 1.5,
    capacityPerLevel: 0.2,
    qualityPerLevel: 10
};
```

### 9.2 游戏状态集成

```typescript
// type/state.ts (扩展)

export interface GameState {
    // ... 现有字段
    
    // 游客系统
    visitors: VisitorData[];
    visitorEconomy: VisitorEconomyState;
    supplyChain: SupplyChainState;
    cultureSpread: CultureSpreadState;
    visitorQuests: VisitorQuest[];
    recruitCandidates: RecruitCandidate[];
    
    // 消费建筑
    consumerBuildings: CellData[];
    
    // 统计数据
    visitorStatistics: VisitorDashboardData;
}
```

---

## 十、Excel UI 风格设计

### 10.1 游客数据看板（Excel表格形式）

```
┌─────────────────────────────────────────────────────────────────────────┐
│  游客数据看板 (Visitor Dashboard)                                        │
├─────────────────────────────────────────────────────────────────────────┤
│  A │     B      │      C      │      D      │      E      │     F     │
├────┼────────────┼─────────────┼─────────────┼─────────────┼───────────┤
│  1 │ 指标       │    今日     │    本周     │    本月     │   趋势    │
├────┼────────────┼─────────────┼─────────────┼─────────────┼───────────┤
│  2 │ 游客数     │     12      │     78      │    320      │    ↑      │
│  3 │ 总收入     │   2,450G    │  16,800G    │  68,400G    │    ↑      │
│  4 │ 满意度     │     82%     │     78%     │     75%     │    ↑      │
│  5 │ 入住率     │     95%     │     88%     │     82%     │    ↑      │
└────┴────────────┴─────────────┴─────────────┴─────────────┴───────────┘
```

### 10.2 游客列表（Excel工作表）

```
游客名单 (Visitors)
┌───────────────────────────────────────────────────────────────────────┐
│  A │    B    │  C  │  D  │   E    │    F     │    G    │   H   │
├────┼─────────┼─────┼─────┼────────┼──────────┼─────────┼───────┤
│ 1 │  姓名   │稀有│年龄│ 满意度 │  消费    │停留天数 │ 状态  │
├────┼─────────┼─────┼─────┼────────┼──────────┼─────────┼───────┤
│ 2 │ 张三    │ SR │ 35 │  85%   │  1,200G  │    4    │ 住宿中│
│ 3 │ 李四    │ R  │ 28 │  72%   │    450G  │    2    │ 就餐中│
│ 4 │ 王五    │SSR │ 42 │  90%   │  3,500G  │    6    │ 购物中│
└────┴─────────┴─────┴─────┴────────┴──────────┴─────────┴───────┘
```

---

## 十一、技术实现路线图

### 阶段 1：核心数据结构与游客生成 (Week 1-2)
- [ ] 创建 TypeScript 类型定义文件
- [ ] 实现游客生成系统
- [ ] 实现稀有度抽取算法
- [ ] 基础数据持久化

### 阶段 2：消费建筑与经济系统 (Week 3-4)
- [ ] 实现消费建筑数据配置
- [ ] 实现消费建筑经济模型
- [ ] 实现物资供应链系统
- [ ] 实现库存管理系统

### 阶段 3：AI行为与任务系统 (Week 5-6)
- [ ] 实现游客 AI 行为树
- [ ] 实现路径寻路系统
- [ ] 实现游客任务系统
- [ ] 实现游客请求帮助机制

### 阶段 4：员工招募 (Week 7-8)
- [ ] 实现可招募游客生成
- [ ] 复用现有薪资系统
- [ ] 实现员工分配与调度

### 阶段 5：文化科技与数据看板 (Week 9-10)
- [ ] 实现游客科技树
- [ ] 实现文化传播系统
- [ ] 实现经济平衡调节
- [ ] 实现数据看板 UI

### 阶段 6：UI集成与测试 (Week 11-12)
- [ ] Excel风格UI组件
- [ ] 系统集成测试
- [ ] 性能优化
- [ ] 数值平衡调整

---

## 十二、数值平衡建议

### 12.1 游客消费能力参考
| 稀有度 | 日消费范围 | 停留天数 | 招募概率 |
|--------|-----------|---------|---------|
| R      | 50-150G   | 2-4天   | 10%     |
| SR     | 100-300G  | 3-6天   | 30%     |
| SSR    | 200-600G  | 5-9天   | 60%     |
| UR     | 400-1200G | 7-12天  | 90%     |

### 12.2 建筑投资回报周期
| 建筑类型 | 建造成本 | 日收入 | 回报周期 |
|---------|---------|-------|---------|
| 简易旅馆 | 500G    | 30G   | 17天    |
| 舒适旅馆 | 1500G   | 100G  | 15天    |
| 豪华旅馆 | 5000G   | 350G  | 14天    |
| 餐厅    | 800G    | 60G   | 13天    |
| 装备商店 | 1200G   | 90G   | 13天    |

### 12.3 员工薪资说明
游客转为员工后，**完全复用现有的薪资计算系统**，无需额外配置。

**现有薪资计算公式（来自 systems/workers/utils.ts）：**
```
日薪 = 基础(3) + (等级-1) + (特质数 + 1)
然后应用特质修正系数
```

| 游客稀有度 | 初始等级 | 预期日薪范围 |
|-----------|---------|-------------|
| R         | 1       | 4-8G        |
| SR        | 3       | 6-12G       |
| SSR       | 5       | 8-16G       |
| UR        | 10      | 12-24G      |

---

## 总结

本游客系统设计文档完整覆盖了用户需求的所有功能模块：

✅ **游客生成与行为系统** - 基于区域吸引力的生成算法、AI行为树、满意度体系
✅ **消费建筑体系** - 三级旅馆、餐饮、商业设施的完整经济模型
✅ **物资供应系统** - 餐饮供应链、库存管理、自动补货机制
✅ **员工招募系统** - 游客转员工、复用现有薪资体系
✅ **任务与互动系统** - 多层次任务、游客请求、完整任务流程
✅ **经济与数据统计** - 经济模型、通胀调节、数据看板
✅ **文化科技发展** - 科技树、文化传播、内容解锁

**关键调整：**
- 员工薪资完全复用现有 `calculateWorkerSalary` 函数
- 删除了职业相关设计，保持与现有系统一致
- 不涉及加工制造系统

系统采用模块化设计，完全兼容现有 Excel Farm 游戏架构，所有数值均可通过配置文件调整，便于后续扩展和数值平衡优化。

