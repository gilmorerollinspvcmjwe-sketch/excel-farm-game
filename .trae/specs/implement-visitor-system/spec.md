# 游客系统功能规格文档 (优化版)

## 1. 概述

### 1.1 目的
本文档详细定义了 Excel Farm 游戏中游客系统的功能规格。本版本基于现有系统功能进行复用整合，确保与现有模块无缝集成。

### 1.2 设计原则
- **功能复用**: 直接复用现有招募、结算、物流、任务系统
- **Excel 风格保持**: 所有 UI 必须符合 Excel 表格界面风格
- **模块化设计**: 各子系统独立且可协同工作
- **向后兼容**: 不破坏现有存档数据

### 1.3 功能暂存说明
> **⚠️ 文化系统功能暂存**
> 
> 由于文化系统当前处于未实现状态，以下功能已移除/注释：
> - 游客为玩家提供文化加成的计算公式
> - 文化科技树相关功能
> - 文化传播系统
> - 文化等级对游客生成的影响（使用固定值替代）
> 
> **未来实现条件**: 当文化系统实现后，可取消注释相关代码并启用文化加成机制。

---

## 2. 系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                     游客系统架构图 (复用版)                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐    │
│  │ 游客生成系统  │────▶│ 消费建筑系统  │────▶│ 经济统计系统  │    │
│  │ (VisitorGen) │     │ (Buildings)  │     │ (Economy)    │    │
│  └──────────────┘     └──────────────┘     └──────────────┘    │
│         │                    │                    │              │
│         │                    ▼                    │              │
│         │           ┌──────────────┐             │              │
│         │           │ 物流供货系统  │◄────────────┘              │
│         │           │ (复用现有)   │                            │
│         │           └──────────────┘                            │
│         │                    │                                  │
│         ▼                    ▼                                  │
│  ┌──────────────┐     ┌──────────────┐                        │
│  │ 员工招募系统  │     │ 任务系统     │                        │
│  │ (复用现有)   │     │ (复用现有)   │                        │
│  └──────────────┘     └──────────────┘                        │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 复用模块清单

| 模块 | 复用来源 | 复用方式 | 接口说明 |
|------|----------|----------|----------|
| 招募系统 | `systems/workers/utils.ts` | 直接调用 `calculateWorkerSalary()` | 游客转员工时复用现有薪资计算 |
| 每日结算 | `systems/simulation/salaryPhase.ts` | 参考结算逻辑 | 游客经济结算复用类似模式 |
| 物流供货 | `systems/logisticsSystem.ts` | 直接调用 `calculateLogistics()` | 消费建筑供货使用现有物流 |
| 任务系统 | `systems/questSystem.ts` | 扩展任务类型 | 添加游客相关任务类型 |

---

## 3. 功能规格

### 3.1 游客生成与行为系统

#### 3.1.1 游客数据结构

```typescript
// type/visitor.ts

export interface VisitorData {
    id: string;                    // 唯一标识
    name: string;                  // 姓名
    gender: '男' | '女';           // 性别
    age: number;                   // 年龄
    
    // 游客属性
    rarity: VisitorRarity;         // 稀有度 R/SR/SSR/UR
    personality: string;           // MBTI 类型
    interests: InterestTag[];      // 兴趣标签
    // culturalTaste: number;      // [暂存] 文化品味 0-100
    
    // 状态
    currentLocation: string | null; // 当前所在建筑ID
    satisfaction: number;          // 满意度 0-100
    moneySpent: number;            // 已花费金钱
    itemsPurchased: number;        // 购买物品数
    stayDays: number;              // 已停留天数
    maxStayDays: number;           // 最大停留天数
    isRecruitable: boolean;        // 是否可招募为员工
    
    // AI 行为状态
    currentActivity: VisitorActivity;
    activityTimer: number;
    pathQueue: string[];           // 路径队列
    
    // 记录
    visitDate: number;             // 来访日期
    lastInteractionDay: number;    // 最后互动日期
}

export type VisitorRarity = 'R' | 'SR' | 'SSR' | 'UR';

export type InterestTag = 
    | 'FARMING'      // 农业
    | 'RANCHING'     // 畜牧
    | 'FISHING'      // 渔业
    | 'CRAFTING'     // 手工艺
    | 'FOOD'         // 美食
    // | 'CULTURE'   // [暂存] 文化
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
```

#### 3.1.2 区域吸引力计算 (简化版)

```typescript
interface AttractionParams {
    // culturalLevel: number;      // [暂存] 文化等级
    infrastructureScore: number;   // 基础设施评分
    beautyScore: number;           // 美观评分
    serviceQuality: number;        // 服务质量
}
```

**计算公式 (简化版):**
```
基础游客数 = 5 (固定值，原 culturalLevel * 0.5)
基础设施加成 = baseCount * (1 + infrastructureScore * 0.05)
美观度加成 = baseCount * (1 + beautyScore * 0.03)
随机波动 = ±20%

[暂存 - 文化加成]
原: 文化加成 = baseCount * (1 + culturalLevel * 0.1)
```

#### 3.1.3 稀有度抽取概率 (固定值)

| 稀有度 | 基础概率 | 备注 |
|--------|----------|------|
| UR     | 1%       | 固定值，不受文化等级影响 |
| SSR    | 5%       | 固定值，不受文化等级影响 |
| SR     | 18%      | 固定值，不受文化等级影响 |
| R      | 76%      | - |

```typescript
// [暂存] 文化等级影响稀有度概率的代码
// const srBonus = Math.min(10, culturalLevel * 0.5);
// const ssrBonus = Math.min(5, culturalLevel * 0.25);
// const urBonus = Math.min(2, culturalLevel * 0.1);
```

#### 3.1.4 游客 AI 行为树

**行为优先级:**
1. 检查是否离开（停留天数 >= 最大停留天数）
2. 检查是否饥饿（需要就餐）
3. 检查是否疲惫（需要休息）
4. 探索兴趣点
5. 购物
6. 互动

**满意度计算 (简化版):**
```
服务质量加成 = satisfaction > 80 ? +2 : satisfaction > 50 ? +1 : 0
等待时间惩罚 = 等待次数 * -1
消费体验加成 = 购物次数 * +2
兴趣匹配加成 = 匹配兴趣点数量 * +3
总变化 = 限制在 ±10 范围内

[暂存] 文化品味加成
原: 文化加成 = culturalTaste * 0.05
```

---

### 3.2 消费建筑体系

#### 3.2.1 建筑类型定义

```typescript
// type/consumerBuildings.ts

export type ConsumerBuildingType =
    // 基础消费设施
    | 'HOTEL_1' | 'HOTEL_2' | 'HOTEL_3'  // 旅馆（1-3星）
    | 'RESTAURANT' | 'SNACK_STAND'        // 餐饮
    | 'TAVERN'                           // 酒馆
    // 特色商业
    | 'EQUIPMENT_SHOP'
    | 'SOUVENIR_SHOP';
    // | 'CULTURAL_CENTER'               // [暂存] 文化中心
    // | 'ENTERTAINMENT_HALL';           // [暂存] 娱乐大厅

export type ConsumerBuildingCategory =
    | 'ACCOMMODATION'  // 住宿
    | 'FOOD'          // 餐饮
    | 'SHOPPING';     // 购物
    // | 'CULTURE'       // [暂存] 文化
    // | 'ENTERTAINMENT'; // [暂存] 娱乐
```

#### 3.2.2 建筑配置参数

| 建筑类型 | 建造成本 | 容量 | 服务质量 | 维护成本/日 | 基础价格 |
|----------|----------|------|----------|-------------|----------|
| 简易旅馆 | 500G | 2 | 50 | 10G | 50G |
| 舒适旅馆 | 1500G | 4 | 70 | 25G | 100G |
| 豪华旅馆 | 5000G | 8 | 90 | 50G | 200G |
| 餐厅 | 800G | 6 | 60 | 15G | 30G |
| 小吃摊 | 200G | 3 | 40 | 5G | 10G |
| 装备商店 | 1200G | 4 | 65 | 20G | 0G |
| 纪念品店 | 600G | 5 | 55 | 12G | 0G |

#### 3.2.3 经济模型

**收入计算:**
```
基础消费 = building.basePrice
等级倍率 = 1 + (level - 1) * 0.2
服务质量倍率 = 0.8 + (serviceQuality / 100) * 0.4
稀有度倍率 = UR:2.0, SSR:1.5, SR:1.2, R:1.0
兴趣匹配倍率 = 匹配 ? 1.3 : 1.0
总收入 = Σ(游客消费)

[暂存] 文化等级加成
原: 文化倍率 = 1 + (culturalLevel * 0.05)
```

**成本计算:**
```
维护成本 = baseMaintenance + perLevelMaintenance * (level - 1)
天气影响 = 暴风雨天 * 1.2
```

---

### 3.3 物资供应系统 (复用物流系统)

#### 3.3.1 复用现有物流系统

```typescript
// 直接使用 systems/logisticsSystem.ts

import { calculateLogistics, LogisticsHub } from '../logisticsSystem';

/**
 * 消费建筑供货使用现有物流系统
 * 通过 logistics.hubId 连接到仓库/营地
 */
export function supplyConsumerBuildings(
    state: GameState,
    buildings: CellData[]
): SupplyResult {
    // 1. 调用现有物流计算
    const stateWithLogistics = calculateLogistics(state);
    
    // 2. 根据物流效率计算供货量
    // 3. 更新建筑库存
    // ...
}
```

#### 3.3.2 餐饮供应链 (简化版)

**生产者:**
- 农场：小麦、胡萝卜、土豆、草莓
- 牧场：鸡蛋、牛奶、肉类
- 渔场：鱼、虾、蟹

**处理器:**
- 厨房：面包、餐食、汤

**零售商:**
- 餐厅：面包、餐食、汤、肉类
- 小吃摊：饼干、面包
- 酒馆：啤酒、餐食

#### 3.3.3 库存管理 (复用现有)

使用现有库存系统 (`addToInventory`, `removeFromInventory`):
```typescript
import { addToInventory, removeFromInventory } from '../actions/utils';

// 建筑库存直接存储在 CellData 中
interface CellData {
    // ... 现有字段
    visitorInventory?: Record<ItemType, number>;  // 消费建筑专用库存
}
```

---

### 3.4 员工招募系统 (复用现有)

#### 3.4.1 复用现有薪资计算

```typescript
// systems/visitor/recruitmentGenerator.ts

import { calculateWorkerSalary } from '../workers/utils';

/**
 * 从游客创建临时员工数据（用于薪资计算）
 * 复用现有 calculateWorkerSalary 函数
 */
function createTempWorkerFromVisitor(visitor: VisitorData): WorkerData {
    // 根据游客稀有度设置初始等级
    const startLevel = visitor.rarity === 'UR' ? 10 :
                      visitor.rarity === 'SSR' ? 5 :
                      visitor.rarity === 'SR' ? 3 : 1;
    
    // 根据游客兴趣生成特质
    const traits = generateTraitsFromVisitor(visitor);
    
    return {
        id: `temp_${visitor.id}`,
        name: visitor.name,
        rarity: visitor.rarity,
        rpg: {
            level: startLevel
        },
        traits,
        // ... 其他必需字段使用默认值
    } as WorkerData;
}

/**
 * 计算游客薪资要求
 * 直接复用现有 calculateWorkerSalary 函数
 */
export function calculateVisitorSalary(visitor: VisitorData): number {
    const tempWorker = createTempWorkerFromVisitor(visitor);
    return calculateWorkerSalary(tempWorker);
}
```

#### 3.4.2 可招募条件

```typescript
interface RecruitCandidate {
    visitorId: string;
    visitor: VisitorData;
    salaryRequirement: number;  // 复用 calculateWorkerSalary
    startingBonus: number;
    isNegotiable: boolean;
    requirements: {
        // culturalLevel?: number;  // [暂存] 文化等级要求
        reputation?: number;
        satisfactionThreshold?: number;
    };
}
```

**招募条件:**
1. 游客标记为 isRecruitable
2. 声望 >= 要求
3. 满意度 >= 80
4. [暂存] 文化等级 >= 要求

#### 3.4.3 游客转员工映射

| 游客稀有度 | 员工初始等级 | 预期日薪范围 (复用现有计算) |
|-----------|-------------|---------------------------|
| R         | 1           | 4-8G                      |
| SR        | 3           | 6-12G                     |
| SSR       | 5           | 8-16G                     |
| UR        | 10          | 12-24G                    |

**特质映射:**
- FARMING 兴趣 → HARD_WORKER 特质
- CRAFTING 兴趣 → CRAFTY 特质
- FOOD 兴趣 → GOURMET 特质

---

### 3.5 任务与互动系统 (扩展现有)

#### 3.5.1 扩展现有任务系统

```typescript
// 在现有 QuestGoalType 中添加游客相关类型

export type QuestGoalType = 
    // ... 现有类型
    | 'VISITOR_SERVE'      // 服务游客
    | 'VISITOR_SATISFY'    // 达到满意度
    | 'VISITOR_RECRUIT';   // 招募游客

// 游客专属任务类型
export interface VisitorQuest {
    id: string;
    visitorId: string;
    questType: 'DAILY' | 'SPECIAL' | 'URGENT';
    title: string;
    description: string;
    objectives: QuestObjective[];
    rewards: QuestReward[];
    deadlineDay: number;
    status: 'AVAILABLE' | 'ACTIVE' | 'COMPLETED';
}
```

#### 3.5.2 任务生成规则

- 每个游客最多 1 个日常任务
- 生成概率：70%
- 任务期限：3 天
- 奖励类型：金币、物品、满意度加成

#### 3.5.3 游客请求类型

```typescript
export type VisitorRequestType =
    | 'ITEM'         // 需要物品
    | 'SERVICE'      // 需要服务
    | 'INFORMATION'  // 需要信息
    | 'CUSTOM';      // 特殊需求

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
```

---

### 3.6 经济与数据统计

#### 3.6.1 经济指标

```typescript
export interface VisitorEconomyState {
    totalRevenue: number;
    totalExpenses: number;
    totalProfit: number;
    taxCollected: number;
    
    revenueByCategory: Record<ConsumerBuildingCategory, number>;
    
    totalVisitors: number;
    visitorsByRarity: Record<VisitorRarity, number>;
    averageSpending: number;
    averageSatisfaction: number;
    
    // [暂存] 通胀率计算
    // inflationRate: number;
}
```

#### 3.6.2 经济结算 (复用现有模式)

参考 `systems/simulation/salaryPhase.ts` 的结算逻辑:

```typescript
// systems/visitor/visitorEconomy.ts

export function processVisitorEconomyDaily(
    state: GameState
): GameState {
    // 1. 计算各建筑收入
    // 2. 计算维护成本
    // 3. 计算税收
    // 4. 更新经济状态
    // 5. 记录日志
    
    // 复用现有日志系统
    const logs = [...state.logs];
    logs.push({
        message: `游客经济结算: 收入 ${revenue}G, 成本 ${expenses}G`,
        severity: 'normal'
    });
    
    return {
        ...state,
        visitorEconomy: newEconomyState,
        logs
    };
}
```

#### 3.6.3 数据看板

**显示指标:**
- 客流量统计（今日、本周、本月）
- 消费分析（总额、人均、分类）
- 满意度趋势
- 建筑利用率
- 经济指标（收入、支出、利润）
- [暂存] 通胀率

---

## 4. 系统配置

### 4.1 全局配置

```typescript
// config/visitorConfig.ts

export const VISITOR_CONFIG = {
    generation: {
        baseVisitorCount: 5,        // 固定值，原 culturalLevel * 0.5
        maxVisitorsPerDay: 50,
        // culturalLevelMultiplier: 0.5,  // [暂存]
        infrastructureMultiplier: 0.3,
        beautyMultiplier: 0.2
    },
    
    rarity: {
        R: 0.75,
        SR: 0.18,
        SSR: 0.05,
        UR: 0.02
        // [暂存] 文化等级加成配置
    },
    
    economy: {
        // targetInflation: 0.02,    // [暂存]
        // maxInflation: 0.10,       // [暂存]
        // minInflation: -0.05,      // [暂存]
        baseTaxRate: 0.1
        // priceElasticity: 0.8      // [暂存]
    },
    
    satisfaction: {
        baseSatisfaction: 50,
        maxSatisfaction: 100,
        minSatisfaction: 0,
        serviceWeight: 0.4,
        waitTimeWeight: 0.2,
        spendingWeight: 0.2,
        interestMatchWeight: 0.2
        // culturalWeight: 0.0       // [暂存]
    },
    
    recruitment: {
        baseRecruitmentChance: 0.3,
        satisfactionThreshold: 80,
        minStayDaysForRecruitment: 2
        // culturalLevelRequirement: 1  // [暂存]
    }
};
```

### 4.2 建筑等级配置

```typescript
export const BUILDING_LEVEL_CONFIG = {
    maxLevel: 5,
    upgradeCostMultiplier: 1.5,
    capacityPerLevel: 0.2,
    qualityPerLevel: 10
};
```

---

## 5. 游戏状态扩展

### 5.1 状态字段添加

```typescript
// type/state.ts

export interface GameState {
    // ... 现有字段
    
    // 游客系统
    visitors: VisitorData[];
    visitorEconomy: VisitorEconomyState;
    // cultureSpread: CultureSpreadState;  // [暂存]
    visitorQuests: VisitorQuest[];
    recruitCandidates: RecruitCandidate[];
    visitorRequests: VisitorRequest[];
    
    // 统计数据
    visitorStatistics: VisitorDashboardData;
}
```

---

## 6. UI 设计规范

### 6.1 Excel 表格风格

**游客数据看板:**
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

### 6.2 颜色编码

| 状态/类型 | 颜色 | 说明 |
|-----------|------|------|
| 稀有度 UR | 金色 #FFD700 | 传说 |
| 稀有度 SSR | 紫色 #9370DB | 史诗 |
| 稀有度 SR | 蓝色 #4169E1 | 稀有 |
| 稀有度 R | 灰色 #808080 | 普通 |
| 满意度高 | 绿色 #32CD32 | >80% |
| 满意度中 | 黄色 #FFD700 | 50-80% |
| 满意度低 | 红色 #FF6347 | <50% |

---

## 7. 复用模块接口规范

### 7.1 招募系统接口

```typescript
// 复用: systems/workers/utils.ts

/**
 * 薪资计算 (现有函数)
 * 基础日薪(3) + (等级 - 1) + (特质数量 + 1(性格))
 */
export const calculateWorkerSalary: (worker: WorkerData) => number;

// 使用示例:
const salary = calculateWorkerSalary(tempWorker);
```

### 7.2 物流系统接口

```typescript
// 复用: systems/logisticsSystem.ts

/**
 * 物流计算 (现有函数)
 * 计算所有建筑的物流连接和效率
 */
export const calculateLogistics: (state: GameState) => GameState;

// 使用示例:
const stateWithLogistics = calculateLogistics(state);
const hubEfficiency = state.grid[y][x].logistics?.efficiency;
```

### 7.3 任务系统接口

```typescript
// 复用: systems/questSystem.ts

/**
 * 检查任务进度 (现有函数)
 */
export const checkQuestProgress: (state: GameState, event: QuestEvent) => GameState;

/**
 * 接受任务 (现有函数)
 */
export const acceptQuest: (state: GameState, defId: string, context?: any) => GameState;

// 游客任务扩展示例:
const visitorQuestEvent: QuestEvent = {
    type: 'VISITOR_SERVE',
    targetId: visitor.id,
    amount: 1
};
```

### 7.4 库存系统接口

```typescript
// 复用: systems/actions/utils.ts

/**
 * 添加物品到库存 (现有函数)
 */
export const addToInventory: (
    resources: ResourceState, 
    item: ItemType, 
    amount: number
) => { success: boolean; newResources: ResourceState };

/**
 * 从库存移除物品 (现有函数)
 */
export const removeFromInventory: (
    resources: ResourceState,
    item: ItemType,
    amount: number
) => { success: boolean; newResources: ResourceState };
```

---

## 8. 性能要求

### 8.1 响应时间

| 操作 | 最大响应时间 |
|------|-------------|
| 游客生成 | < 50ms |
| 行为计算 | < 30ms |
| 经济结算 | < 100ms |
| UI 渲染 | < 16ms |

### 8.2 内存使用

- 单个游客数据：< 1KB
- 100个游客同时存在：< 100KB
- 完整状态序列化：< 500KB

---

## 9. 错误处理

### 9.1 边界情况

| 场景 | 处理方式 |
|------|----------|
| 游客数量超过上限 | 按满意度排序，移除低满意度游客 |
| 建筑容量不足 | 游客满意度下降，寻找其他建筑 |
| 物资短缺 | 触发预警，建筑服务质量下降 |
| 员工不足 | 建筑服务效率下降 |
| 资金不足 | 暂停建筑升级，降低维护成本 |

---

## 10. 测试要求

### 10.1 单元测试

- 游客生成算法测试
- 稀有度抽取概率测试
- 经济计算准确性测试
- 满意度计算测试
- **复用模块集成测试**

### 10.2 集成测试

- 游客与建筑交互测试
- 物流供货流程测试
- 经济系统平衡性测试
- 存档/读档一致性测试
- **端到端流程测试**

---

## 11. 实现优先级

### P0 - 核心功能 (必须实现)
1. 游客数据类型定义
2. 游客生成系统
3. 基础消费建筑（旅馆、餐厅）
4. 经济结算系统
5. **复用现有物流系统**

### P1 - 重要功能 (建议实现)
6. 物资供应链管理
7. **复用现有招募系统**
8. **扩展现有任务系统**
9. 数据看板 UI

### P2 - 扩展功能 (可选实现)
10. [暂存] 文化科技树
11. [暂存] 文化传播系统
12. 高级经济调节

---

## 12. 文档更新记录

### 版本 1.1 (2026-02-22)
- **功能复用**: 明确复用现有招募、结算、物流、任务系统
- **功能暂存**: 移除文化系统相关功能，标注未来实现条件
- **接口规范**: 添加复用模块的接口说明
- **集成验证**: 增加端到端测试要求

### 版本 1.0 (2026-02-22)
- 初始版本

---

**文档版本**: v1.1  
**最后更新**: 2026-02-22  
**作者**: AI Assistant
