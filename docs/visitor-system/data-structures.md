# 数据结构设计

## 核心类型

### VisitorData

**文件位置**: `type/visitor.ts`

**定义**:
```typescript
type VisitorData = WorkerData & {
    currentLocation: string | null;
    satisfaction: number;
    moneySpent: number;
    itemsPurchased: number;
    stayDays: number;
    maxStayDays: number;
    isRecruitable: boolean;
    currentActivity: VisitorActivity;
    activityTimer: number;
    pathQueue: string[];
    visitDate: number;
    lastInteractionDay: number;
};
```

**字段说明**:

| 字段名 | 类型 | 说明 |
|--------|------|------|
| `currentLocation` | `string \| null` | 当前所在建筑ID，null表示在户外 |
| `satisfaction` | `number` | 满意度 0-100，影响招募成功率 |
| `moneySpent` | `number` | 已花费金钱，累计消费金额 |
| `itemsPurchased` | `number` | 购买物品数 |
| `stayDays` | `number` | 已停留天数 |
| `maxStayDays` | `number` | 最大停留天数，超过将离开 |
| `isRecruitable` | `boolean` | 是否可招募，由系统动态计算 |
| `currentActivity` | `VisitorActivity` | 当前活动状态 |
| `activityTimer` | `number` | 活动计时器，用于控制活动持续时间 |
| `pathQueue` | `string[]` | 路径队列，存储要访问的建筑ID |
| `visitDate` | `number` | 来访日期（游戏天数） |
| `lastInteractionDay` | `number` | 最后互动日期 |

**VisitorActivity 枚举**:
```typescript
type VisitorActivity = 
    | 'ARRIVING'        // 到达中
    | 'EXPLORING'       // 探索中
    | 'EATING'          // 就餐中
    | 'SHOPPING'        // 购物中
    | 'STAYING'         // 住宿中
    | 'INTERACTING'     // 互动中
    | 'LEAVING';        // 离开中
```

**与 WorkerData 的关系**:

VisitorData 通过 TypeScript 的交叉类型(`&`)扩展了 WorkerData，继承了所有员工属性：

```
WorkerData
├── 基础信息: id, name, gender, age, rarity, traits...
├── 体力系统: stamina, maxStamina
├── 饱腹系统: satiety, maxSatiety
├── RPG数据: level, exp, attributes...
└── 档案信息: profile, narrative

VisitorData (扩展 WorkerData)
├── 继承所有 WorkerData 字段
├── 游客特有: satisfaction, moneySpent, stayDays...
└── 状态标记: isRecruitable, currentActivity...
```

这种设计的优势：
1. **无缝转换**: 招募时无需数据转换，直接复用所有属性
2. **一致性**: 游客和员工使用相同的属性体系
3. **可扩展**: 新增属性时两边同时受益

---

### BuildingStorage

**文件位置**: `type/visitor.ts`

**定义**:
```typescript
interface BuildingStorage {
    storageId: string;
    buildingId: string;
    buildingType: ConsumerBuildingType;
    capacity: number;
    usedCapacity: number;
    items: StoredItem[];
    allowedTypes?: ItemType[];
    canStore: boolean;
    canRetrieve: boolean;
    lastRestock: number;
    restockThreshold: number;
    autoRestock: boolean;
    consumptionRate: number;
    restockStrategy: RestockStrategy;
}
```

**字段说明**:

| 字段名 | 类型 | 说明 |
|--------|------|------|
| `storageId` | `string` | 存储区唯一ID，格式：`storage_${buildingId}_${timestamp}` |
| `buildingId` | `string` | 关联的建筑ID |
| `buildingType` | `ConsumerBuildingType` | 建筑类型，决定消耗配置 |
| `capacity` | `number` | 存储容量上限 |
| `usedCapacity` | `number` | 当前已使用容量 |
| `items` | `StoredItem[]` | 存储的物品列表 |
| `allowedTypes` | `ItemType[]?` | 允许存储的物品类型，空数组表示无限制 |
| `canStore` | `boolean` | 是否允许存入物品 |
| `canRetrieve` | `boolean` | 是否允许取出物品 |
| `lastRestock` | `number` | 上次补货时间（游戏天数） |
| `restockThreshold` | `number` | 补货阈值百分比（0-100），默认30% |
| `autoRestock` | `boolean` | 是否自动补货 |
| `consumptionRate` | `number` | 每日消耗率倍率 |
| `restockStrategy` | `RestockStrategy` | 补货策略类型 |

**存储区结构**:

```
BuildingStorage
├── 标识信息
│   ├── storageId: "storage_building_123_1699123456789"
│   ├── buildingId: "building_123"
│   └── buildingType: "RESTAURANT"
├── 容量管理
│   ├── capacity: 300
│   ├── usedCapacity: 150
│   └── usagePercent: 50%
├── 物品存储
│   └── items: StoredItem[]
│       ├── { itemType: "BREAD", quantity: 50, maxQuantity: 100 }
│       ├── { itemType: "MEAT", quantity: 30, maxQuantity: 80 }
│       └── ...
└── 补货配置
    ├── restockThreshold: 30
    ├── autoRestock: true
    └── restockStrategy: "THRESHOLD"
```

---

### StoredItem

**文件位置**: `type/visitor.ts`

**定义**:
```typescript
interface StoredItem {
    itemType: ItemType;
    quantity: number;
    maxQuantity: number;
    dailyConsumption: number;
    lastConsumed: number;
}
```

**字段说明**:

| 字段名 | 类型 | 说明 |
|--------|------|------|
| `itemType` | `ItemType` | 物品类型枚举 |
| `quantity` | `number` | 当前数量 |
| `maxQuantity` | `number` | 最大存储数量 |
| `dailyConsumption` | `number` | 每日基础消耗量 |
| `lastConsumed` | `number` | 上次消耗时间（游戏天数） |

**物品存储格式示例**:

```typescript
const storedItem: StoredItem = {
    itemType: 'BREAD',
    quantity: 45,           // 当前有45个面包
    maxQuantity: 100,       // 最多存储100个
    dailyConsumption: 2,    // 每日基础消耗2个
    lastConsumed: 15        // 第15天最后消耗
};
```

---

### RecruitCandidate

**文件位置**: `type/visitor.ts`

**定义**:
```typescript
interface RecruitCandidate {
    visitorId: string;
    visitor: VisitorData;
    salaryRequirement: number;
    startingBonus: number;
    isNegotiable: boolean;
    requirements: {
        reputation?: number;
        satisfactionThreshold?: number;
    };
    requiredGold: number;
    dailyRecruitLimit: number;
    maxConcurrentRecruits: number;
}
```

**字段说明**:

| 字段名 | 类型 | 说明 |
|--------|------|------|
| `visitorId` | `string` | 游客ID |
| `visitor` | `VisitorData` | 游客完整数据 |
| `salaryRequirement` | `number` | 薪资要求（日薪） |
| `startingBonus` | `number` | 入职奖金 |
| `isNegotiable` | `boolean` | 是否可协商 |
| `requirements` | `object` | 招募要求 |
| `requirements.reputation` | `number?` | 所需声望 |
| `requirements.satisfactionThreshold` | `number?` | 满意度阈值 |
| `requiredGold` | `number` | 招募所需金币 |
| `dailyRecruitLimit` | `number` | 每日招募限制 |
| `maxConcurrentRecruits` | `number` | 同时最大招募数 |

---

### BuildingStorageState

**文件位置**: `type/visitor.ts`

**定义**:
```typescript
interface BuildingStorageState {
    storages: BuildingStorage[];
    dailyConsumption: Record<string, Record<ItemType, number>>;
    lastUpdateDay: number;
}
```

**字段说明**:

| 字段名 | 类型 | 说明 |
|--------|------|------|
| `storages` | `BuildingStorage[]` | 所有建筑存储区列表 |
| `dailyConsumption` | `Record<string, Record<ItemType, number>>` | 每日消耗统计，buildingId -> ItemType -> 消耗量 |
| `lastUpdateDay` | `number` | 上次更新时间（游戏天数） |

---

## 配置数据

### BUILDING_CONSUMPTION

**文件位置**: `data/consumerBuildings.ts`

**定义**:
```typescript
interface BuildingConsumptionConfig {
    buildingType: ConsumerBuildingType;
    dailyConsumption: ConsumptionItem[];
    levelMultiplier: number;
    minVisitorsForConsumption: number;
    priority: number;
}

interface ConsumptionItem {
    itemType: ItemType;
    baseAmount: number;
    variance: number;
}
```

**各建筑消耗配置**:

#### 住宿类

**HOTEL_1 (简易旅馆)**:
```typescript
{
    buildingType: 'HOTEL_1',
    dailyConsumption: [
        { itemType: 'FIREWOOD', baseAmount: 2, variance: 0.2 },
        { itemType: 'WATER', baseAmount: 3, variance: 0.3 }
    ],
    levelMultiplier: 0.15,
    minVisitorsForConsumption: 1,
    priority: 1
}
```

**HOTEL_2 (舒适旅馆)**:
```typescript
{
    buildingType: 'HOTEL_2',
    dailyConsumption: [
        { itemType: 'FIREWOOD', baseAmount: 4, variance: 0.2 },
        { itemType: 'WATER', baseAmount: 5, variance: 0.3 },
        { itemType: 'CLOTH', baseAmount: 0.5, variance: 0.1 },
        { itemType: 'BREAD', baseAmount: 1, variance: 0.2 }
    ],
    levelMultiplier: 0.2,
    minVisitorsForConsumption: 1,
    priority: 2
}
```

**HOTEL_3 (豪华旅馆)**:
```typescript
{
    buildingType: 'HOTEL_3',
    dailyConsumption: [
        { itemType: 'FIREWOOD', baseAmount: 8, variance: 0.2 },
        { itemType: 'WATER', baseAmount: 10, variance: 0.3 },
        { itemType: 'CLOTH', baseAmount: 1, variance: 0.1 },
        { itemType: 'BREAD', baseAmount: 2, variance: 0.2 },
        { itemType: 'CAKE', baseAmount: 0.5, variance: 0.1 },
        { itemType: 'HERB', baseAmount: 0.3, variance: 0.1 }
    ],
    levelMultiplier: 0.25,
    minVisitorsForConsumption: 1,
    priority: 3
}
```

#### 餐饮类

**RESTAURANT (餐厅)**:
```typescript
{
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
        { itemType: 'FIREWOOD', baseAmount: 3, variance: 0.2 },
        { itemType: 'WATER', baseAmount: 2, variance: 0.2 }
    ],
    levelMultiplier: 0.2,
    minVisitorsForConsumption: 1,
    priority: 5
}
```

**SNACK_STAND (小吃摊)**:
```typescript
{
    buildingType: 'SNACK_STAND',
    dailyConsumption: [
        { itemType: 'BREAD', baseAmount: 3, variance: 0.3 },
        { itemType: 'BERRY', baseAmount: 2, variance: 0.4 },
        { itemType: 'CORN', baseAmount: 1.5, variance: 0.3 },
        { itemType: 'COOKIE', baseAmount: 1, variance: 0.2 },
        { itemType: 'EGG', baseAmount: 1, variance: 0.3 },
        { itemType: 'FLOUR', baseAmount: 1, variance: 0.2 }
    ],
    levelMultiplier: 0.15,
    minVisitorsForConsumption: 1,
    priority: 4
}
```

**TAVERN (酒馆)**:
```typescript
{
    buildingType: 'TAVERN',
    dailyConsumption: [
        // 饮品
        { itemType: 'WHEAT_ALE', baseAmount: 3, variance: 0.4 },
        { itemType: 'BERRY_WINE', baseAmount: 2, variance: 0.4 },
        { itemType: 'BEER', baseAmount: 2.5, variance: 0.4 },
        { itemType: 'CORN_WHISKEY', baseAmount: 1, variance: 0.3 },
        { itemType: 'MILK', baseAmount: 1, variance: 0.3 },
        // 下酒菜
        { itemType: 'CHICKEN_MEAT', baseAmount: 1, variance: 0.4 },
        { itemType: 'PORK', baseAmount: 0.8, variance: 0.4 },
        { itemType: 'NUTS', baseAmount: 1, variance: 0.3 },
        { itemType: 'BREAD', baseAmount: 1.5, variance: 0.3 }
    ],
    levelMultiplier: 0.2,
    minVisitorsForConsumption: 1,
    priority: 4
}
```

#### 购物类

**EQUIPMENT_SHOP (装备商店)**:
```typescript
{
    buildingType: 'EQUIPMENT_SHOP',
    dailyConsumption: [
        { itemType: 'WOOD', baseAmount: 5, variance: 0.3 },
        { itemType: 'STONE', baseAmount: 3, variance: 0.3 },
        { itemType: 'IRON_ORE', baseAmount: 2, variance: 0.4 },
        { itemType: 'COPPER_ORE', baseAmount: 1, variance: 0.4 },
        { itemType: 'LEATHER', baseAmount: 1, variance: 0.3 },
        { itemType: 'FIBER', baseAmount: 2, variance: 0.3 },
        { itemType: 'COAL', baseAmount: 2, variance: 0.2 },
        { itemType: 'FIREWOOD', baseAmount: 3, variance: 0.2 }
    ],
    levelMultiplier: 0.25,
    minVisitorsForConsumption: 1,
    priority: 3
}
```

**SOUVENIR_SHOP (纪念品店)**:
```typescript
{
    buildingType: 'SOUVENIR_SHOP',
    dailyConsumption: [
        { itemType: 'WOOL', baseAmount: 2, variance: 0.3 },
        { itemType: 'FEATHER', baseAmount: 3, variance: 0.4 },
        { itemType: 'COTTON', baseAmount: 2, variance: 0.3 },
        { itemType: 'CLOTH', baseAmount: 1.5, variance: 0.2 },
        { itemType: 'FLOWER', baseAmount: 2, variance: 0.4 },
        { itemType: 'HERB', baseAmount: 1, variance: 0.3 },
        { itemType: 'BONE', baseAmount: 0.5, variance: 0.2 },
        { itemType: 'WOOD', baseAmount: 2, variance: 0.3 }
    ],
    levelMultiplier: 0.2,
    minVisitorsForConsumption: 1,
    priority: 2
}
```

---

### RECRUITMENT_CONFIG

**文件位置**: `systems/visitor/recruitmentSystem.ts`

**定义**:
```typescript
interface RecruitmentConfig {
    maxDailyRecruits: number;
    maxConcurrentRecruits: number;
    baseRecruitmentCost: number;
    rarityMultipliers: Record<string, number>;
}

const RECRUITMENT_CONFIG: RecruitmentConfig = {
    maxDailyRecruits: 3,
    maxConcurrentRecruits: 5,
    baseRecruitmentCost: 100,
    rarityMultipliers: { 
        R: 1, 
        SR: 1.5, 
        SSR: 2.5, 
        UR: 5 
    },
    satisfactionThreshold: 80,
    minStayDays: 2,
    baseRecruitmentChance: 0.3
};
```

**配置参数说明**:

| 参数名 | 值 | 说明 |
|--------|-----|------|
| `maxDailyRecruits` | 3 | 每日最大招募数 |
| `maxConcurrentRecruits` | 5 | 同时最大招募数 |
| `baseRecruitmentCost` | 100 | 基础招募成本（金币） |
| `rarityMultipliers.R` | 1 | 普通稀有度倍率 |
| `rarityMultipliers.SR` | 1.5 | 稀有度倍率 |
| `rarityMultipliers.SSR` | 2.5 | 史诗稀有度倍率 |
| `rarityMultipliers.UR` | 5 | 传说稀有度倍率 |
| `satisfactionThreshold` | 80 | 招募满意度阈值 |
| `minStayDays` | 2 | 最小停留天数 |
| `baseRecruitmentChance` | 0.3 | 基础招募成功率 |

---

### RARITY_CONFIG

**文件位置**: `config/visitorConfig.ts`

**定义**:
```typescript
const RARITY_CONFIG: Record<string, {
    name: string;
    color: string;
    baseMultiplier: number;
    minSalary: number;
    maxSalary: number;
    startLevel: number;
}> = {
    R: {
        name: '普通',
        color: '#808080',
        baseMultiplier: 1.0,
        minSalary: 4,
        maxSalary: 8,
        startLevel: 1
    },
    SR: {
        name: '稀有',
        color: '#4169E1',
        baseMultiplier: 1.2,
        minSalary: 6,
        maxSalary: 12,
        startLevel: 3
    },
    SSR: {
        name: '史诗',
        color: '#9370DB',
        baseMultiplier: 1.5,
        minSalary: 8,
        maxSalary: 16,
        startLevel: 5
    },
    UR: {
        name: '传说',
        color: '#FFD700',
        baseMultiplier: 2.0,
        minSalary: 12,
        maxSalary: 24,
        startLevel: 10
    }
};
```

**稀有度配置说明**:

| 稀有度 | 名称 | 颜色 | 消费倍率 | 薪资范围 | 起始等级 |
|--------|------|------|----------|----------|----------|
| R | 普通 | #808080 (灰) | 1.0x | 4-8 | 1 |
| SR | 稀有 | #4169E1 (蓝) | 1.2x | 6-12 | 3 |
| SSR | 史诗 | #9370DB (紫) | 1.5x | 8-16 | 5 |
| UR | 传说 | #FFD700 (金) | 2.0x | 12-24 | 10 |

---

## 其他相关类型

### VisitorEconomyState

**文件位置**: `type/visitor.ts`

```typescript
interface VisitorEconomyState {
    totalRevenue: number;
    totalExpenses: number;
    totalProfit: number;
    taxCollected: number;
    revenueByCategory: Record<string, number>;
    totalVisitors: number;
    visitorsByRarity: Record<string, number>;
    averageSpending: number;
    averageSatisfaction: number;
}
```

### RecruitmentResult

**文件位置**: `type/visitor.ts`

```typescript
interface RecruitmentResult {
    success: boolean;
    message: string;
    worker: WorkerData | null;
    cost: number;
}
```

### RestockResult

**文件位置**: `type/visitor.ts`

```typescript
interface RestockResult {
    success: boolean;
    transferred: Record<ItemType, number>;
    shortages: Record<ItemType, number>;
    totalCost: number;
}
```

### ConsumptionResult

**文件位置**: `systems/visitor/inventorySystem.ts`

```typescript
interface ConsumptionResult {
    success: boolean;
    consumed: Record<ItemType, number>;
    shortages: Record<ItemType, number>;
    serviceQuality: number;
    adjustedRevenue: number;
    logs: string[];
}
```
