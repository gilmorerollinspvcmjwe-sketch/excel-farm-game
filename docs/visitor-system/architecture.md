# 游客系统架构设计

## 系统概述

### 设计目标和原则

游客系统是游戏经济循环的重要组成部分，负责管理游客的生成、行为、消费和招募流程。

**核心设计原则：**

1. **游客 = 未被招募的员工**
   - VisitorData 扩展 WorkerData，复用所有员工属性
   - 游客拥有完整的员工属性：名字、性别、薪资、特质、简历、面试等
   - 招募时只需将游客状态转换，无需重新生成数据

2. **经济平衡**
   - 所有收入相关数值已调整为原来的 1/10
   - 确保游客经济不会破坏游戏整体平衡

3. **模块化设计**
   - 清晰的职责分离
   - 便于维护和扩展

### 系统边界

- **输入**：游戏状态（GameState）、建筑数据、资源库存
- **输出**：游客数据、经济报表、招募结果、库存状态
- **依赖**：经济系统、建筑系统、资源系统、员工系统

---

## 系统架构图

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              游客系统架构                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────┐  │
│  │   UI 层      │    │   UI 层      │    │   UI 层      │    │  UI 层   │  │
│  │ Recruitment  │    │   Visitor    │    │   Sidebar    │    │ Visitor  │  │
│  │   Panel      │◄──►│Detail Modal  │◄──►│ConsumerBuilding│◄──►│Dashboard │  │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘    └────┬─────┘  │
│         │                   │                   │                  │        │
│         └───────────────────┴───────────────────┴──────────────────┘        │
│                                     │                                       │
│                              ┌──────▼───────┐                               │
│                              │  封装层       │                               │
│                              │ useVisitor   │                               │
│                              │Management    │                               │
│                              │   (Hook)     │                               │
│                              └──────┬───────┘                               │
│                                     │                                       │
│         ┌───────────────────────────┼───────────────────────────┐           │
│         │                           │                           │           │
│  ┌──────▼───────┐          ┌────────▼────────┐         ┌────────▼───────┐  │
│  │   逻辑层     │          │    逻辑层       │         │    逻辑层      │  │
│  │ recruitment │          │ inventorySystem │         │ logisticsSystem│  │
│  │   System    │          │   (库存管理)     │         │   (物流系统)   │  │
│  └──────┬───────┘          └────────┬────────┘         └────────┬───────┘  │
│         │                           │                           │           │
│         │    ┌──────────────────────┴──────────────────────┐    │           │
│         │    │                                               │    │           │
│  ┌──────▼────▼───────┐                              ┌───────▼────▼───────┐  │
│  │     数据层        │                              │       数据层       │  │
│  │   VisitorData     │                              │  BuildingStorage   │  │
│  │   WorkerData      │                              │   StoredItem       │  │
│  │   RecruitCandidate│                              │   ConsumerBuilding │  │
│  └───────────────────┘                              └────────────────────┘  │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐ │
│  │                          配置数据                                      │ │
│  │  BUILDING_CONSUMPTION  │  RECRUITMENT_CONFIG  │  RARITY_CONFIG        │ │
│  └───────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 数据流向

```
1. 游客生成流程:
   GameState → visitorGenerator → VisitorData → GameState.visitors

2. 招募流程:
   UI点击 → useVisitorManagement.recruitVisitor → recruitmentSystem.processRecruitment
   → convertVisitorToWorker → GameState.workers (新增) + GameState.visitors (移除)

3. 消耗流程:
   Day Cycle → inventorySystem.processDailyConsumption → BuildingStorage
   → 扣减物品 → 计算服务质量 → 影响收入

4. 补货流程:
   阈值触发/手动触发 → logisticsSystem.performRestock → 从玩家库存转移物品
   → 更新 BuildingStorage
```

---

## 模块说明

### 数据层

#### 类型定义（type/visitor.ts）

**VisitorData** - 游客数据
```typescript
type VisitorData = WorkerData & {
    currentLocation: string | null;  // 当前所在建筑ID
    satisfaction: number;            // 满意度 0-100
    moneySpent: number;              // 已花费金钱
    itemsPurchased: number;          // 购买物品数
    stayDays: number;                // 已停留天数
    maxStayDays: number;             // 最大停留天数
    isRecruitable: boolean;          // 是否可招募
    currentActivity: VisitorActivity; // 当前活动
    activityTimer: number;           // 活动计时器
    pathQueue: string[];             // 路径队列
    visitDate: number;               // 来访日期
    lastInteractionDay: number;      // 最后互动日期
};
```

**BuildingStorage** - 建筑存储区
```typescript
interface BuildingStorage {
    storageId: string;               // 存储区唯一ID
    buildingId: string;              // 建筑ID
    buildingType: ConsumerBuildingType; // 关联的建筑类型
    capacity: number;                // 存储容量
    usedCapacity: number;            // 当前已使用容量
    items: StoredItem[];             // 存储的物品列表
    allowedTypes?: ItemType[];       // 存储类型限制
    canStore: boolean;               // 是否允许存入
    canRetrieve: boolean;            // 是否允许取出
    lastRestock: number;             // 上次补货时间
    restockThreshold: number;        // 补货阈值百分比
    autoRestock: boolean;            // 是否自动补货
    consumptionRate: number;         // 每日消耗率
    restockStrategy: RestockStrategy; // 补货策略
}
```

**RecruitCandidate** - 招募候选人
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

#### 配置数据（config/visitorConfig.ts + data/consumerBuildings.ts）

**BUILDING_CONSUMPTION** - 建筑消耗配置
- 定义每个消费建筑的日常消耗物品
- 包含：物品类型、基础消耗量、波动范围、等级倍率
- 分类：住宿类、餐饮类、购物类

**RECRUITMENT_CONFIG** - 招募配置
- 每日最大招募数：3人
- 同时最大招募数：5人
- 基础招募成本：100金币
- 稀有度倍率：R=1, SR=1.5, SSR=2.5, UR=5

---

### 逻辑层

#### recruitmentSystem - 招募逻辑（systems/visitor/recruitmentSystem.ts）

**职责：**
- 处理游客招募的完整流程
- 条件检查、成本计算、状态转换

**核心函数：**
- `checkRecruitmentEligibility()` - 检查游客是否可招募
- `calculateRecruitmentCost()` - 计算招募成本
- `calculateStartingSalary()` - 计算起始薪资
- `processRecruitment()` - 处理招募流程
- `convertVisitorToWorker()` - 将游客转换为员工

#### inventorySystem - 库存管理（systems/visitor/inventorySystem.ts）

**职责：**
- 消耗计算与库存扣减
- 服务质量计算
- 库存状态查询

**核心函数：**
- `calculateDailyConsumption()` - 计算每日消耗
- `checkPlayerInventory()` - 检查玩家库存
- `deductFromBuildingStorage()` - 从建筑存储区扣减
- `calculateServiceQuality()` - 计算服务质量
- `applyServiceQualityPenalty()` - 应用服务质量惩罚

#### logisticsSystem - 物流系统（systems/visitor/logisticsSystem.ts）

**职责：**
- 建筑存储区初始化
- 自动补货逻辑
- 消耗管理

**核心函数：**
- `initializeBuildingStorage()` - 初始化建筑存储区
- `calculateStorageCapacity()` - 计算存储容量
- `checkRestockNeeded()` - 检查是否需要补货
- `performRestock()` - 执行补货操作
- `processAllBuildingLogistics()` - 批量处理所有建筑物流

---

### 封装层

#### useVisitorManagement - 统一Hook（hooks/useVisitorManagement.ts）

**职责：**
- 封装所有游客相关操作
- 提供统一的接口给UI层
- 管理状态更新

**功能模块：**

1. **招募相关**
   - `recruitVisitor()` - 招募游客
   - `getRecruitableVisitors()` - 获取可招募游客列表
   - `checkRecruitmentRequirements()` - 检查招募条件
   - `getVisitorRecruitmentInfo()` - 获取招募信息

2. **库存管理**
   - `getBuildingInventory()` - 获取建筑库存
   - `manualRestock()` - 手动补货
   - `getInventoryStatus()` - 获取库存状态

3. **统计查询**
   - `getVisitorStats()` - 获取游客统计
   - `getEconomyReport()` - 获取经济报表
   - `getServiceQualityReport()` - 获取服务质量报告

4. **存储管理**
   - `initializeBuildingStorage()` - 初始化建筑存储区
   - `upgradeBuildingStorage()` - 升级建筑存储区

---

### UI层

#### RecruitmentPanel - 招募面板（components/visitor/RecruitmentPanel.tsx）

**功能：**
- 显示可招募游客列表
- 显示招募成本和成功率
- 执行招募操作

#### VisitorDetailModal - 详情弹窗（components/visitor/VisitorDetailModal.tsx）

**功能：**
- 显示游客详细信息
- 显示招募条件和成本
- 显示游客活动历史

#### SidebarConsumerBuilding - 库存管理（components/ui/sidebar/SidebarConsumerBuilding.tsx）

**功能：**
- 显示建筑库存状态
- 执行手动补货
- 显示消耗预测

#### VisitorDashboard - 数据看板（components/ui/VisitorDashboard.tsx）

**功能：**
- 显示游客统计数据
- 显示经济报表
- 显示服务质量概览

---

## 系统集成

### 与经济系统的集成

```
游客消费 → 收入计算 → 应用服务质量惩罚 → 更新经济状态
                ↓
        税收计算 → 净利润
```

**集成点：**
- `visitorEconomy.ts` - 游客经济计算
- `EconomyReport` - 经济报表接口
- 收入受服务质量影响

### 与建筑系统的集成

```
建筑建造 → 初始化存储区 → 配置消耗物品 → 日常消耗流程
                ↓
        建筑升级 → 升级存储区 → 增加容量
```

**集成点：**
- `BuildingStorage` - 建筑存储区
- `BUILDING_CONSUMPTION` - 建筑消耗配置
- 建筑等级影响存储容量和服务质量

### 与资源系统的集成

```
玩家库存 ←────── 补货 ──────→ 建筑存储区
     ↑                            ↓
     └──────── 消耗扣减 ←─────────┘
```

**集成点：**
- `ItemType` - 物品类型枚举
- `GameState.resources.inventory` - 玩家库存
- 补货时从玩家库存转移物品到建筑存储区

### 与员工系统的集成

```
游客(WorkerData扩展) ──招募──► 员工(WorkerData)
        │                          │
        └─────── 属性继承 ─────────┘
```

**集成点：**
- `WorkerData` - 员工数据类型
- `convertVisitorToWorker()` - 转换函数
- 保留所有员工属性（特质、RPG数据、档案等）

---

## 扩展性设计

### 添加新的消费建筑类型

1. 在 `ConsumerBuildingType` 中添加新类型
2. 在 `CONSUMER_BUILDINGS` 中添加建筑定义
3. 在 `BUILDING_CONSUMPTION` 中添加消耗配置
4. 在 `getBuildingCategory()` 中添加分类映射

### 添加新的消耗物品

1. 在 `ItemType` 枚举中添加新物品
2. 在 `BUILDING_CONSUMPTION` 中配置消耗量
3. 更新物品数据定义

### 自定义补货策略

1. 在 `RestockStrategy` 中添加新策略类型
2. 在 `logisticsSystem.ts` 中实现策略逻辑
3. 在UI中添加策略选择界面
