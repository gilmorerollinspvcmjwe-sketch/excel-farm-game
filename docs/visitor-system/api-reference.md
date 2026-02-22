# API接口定义

## recruitmentSystem

**文件位置**: `systems/visitor/recruitmentSystem.ts`

---

### calculateRecruitmentCost

计算招募游客所需的金币成本。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `visitor` | `VisitorData` | 游客数据 |

**返回值**: `number` - 招募所需金币数

**计算公式**:
```
cost = baseCost * rarityMultiplier + traitCost + levelCost
     = 100 * rarityMultiplier + (traits.length * 50) + ((level - 1) * 30)
```

**示例**:
```typescript
import { calculateRecruitmentCost } from './systems/visitor/recruitmentSystem';

const visitor: VisitorData = {
    id: 'visitor_001',
    name: '张三',
    rarity: 'SSR',
    traits: ['勤劳', '聪明'],
    rpg: { level: 5, ... },
    // ... 其他字段
};

const cost = calculateRecruitmentCost(visitor);
// 计算: 100 * 2.5 + 2 * 50 + (5-1) * 30 = 250 + 100 + 120 = 470
console.log(cost); // 470
```

---

### calculateStartingSalary

计算招募后员工的起始日薪。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `visitor` | `VisitorData` | 游客数据 |

**返回值**: `number` - 起始日薪

**计算公式**:
```
salary = baseSalary + rarityBonus + levelBonus + traitBonus
       = 10 + (minSalary + maxSalary) / 2 + (level - 1) * 2 + traits.length
```

**示例**:
```typescript
import { calculateStartingSalary } from './systems/visitor/recruitmentSystem';

const visitor: VisitorData = {
    rarity: 'SR',
    traits: ['勤劳'],
    rpg: { level: 3, ... },
    // ... 其他字段
};

const salary = calculateStartingSalary(visitor);
// 计算: 10 + (6+12)/2 + (3-1)*2 + 1 = 10 + 9 + 4 + 1 = 24
console.log(salary); // 24
```

---

### processRecruitment

处理完整的招募流程。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `state` | `GameState` | 游戏状态 |
| `visitorId` | `string` | 游客ID |

**返回值**: `RecruitmentResult`

```typescript
interface RecruitmentResult {
    success: boolean;      // 是否成功
    message: string;       // 结果消息
    worker: WorkerData | null;  // 转换后的员工
    cost: number;          // 实际花费
}
```

**示例**:
```typescript
import { processRecruitment } from './systems/visitor/recruitmentSystem';

const result = processRecruitment(gameState, 'visitor_001');

if (result.success) {
    console.log(`成功招募 ${result.worker?.name}！`);
    console.log(`花费: ${result.cost} 金币`);
} else {
    console.log(`招募失败: ${result.message}`);
}
```

---

### checkRecruitmentEligibility

检查游客是否满足招募条件。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `visitor` | `VisitorData` | 游客数据 |

**返回值**: `boolean` - 是否可招募

**检查条件**:
1. 满意度 >= 80
2. 停留天数 >= 2
3. 随机概率检查（基础30%，满意度每超过80增加2%）

**示例**:
```typescript
import { checkRecruitmentEligibility } from './systems/visitor/recruitmentSystem';

const canRecruit = checkRecruitmentEligibility(visitor);
console.log(canRecruit ? '可以招募' : '暂不可招募');
```

---

### checkPlayerRequirements

检查玩家是否满足招募条件。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `state` | `GameState` | 游戏状态 |
| `cost` | `number` | 招募成本 |

**返回值**: `RecruitmentCheckResult`

```typescript
interface RecruitmentCheckResult {
    canRecruit: boolean;
    error?: RecruitmentError;
    message?: string;
}
```

**示例**:
```typescript
import { checkPlayerRequirements } from './systems/visitor/recruitmentSystem';

const check = checkPlayerRequirements(gameState, 500);
if (!check.canRecruit) {
    console.log(`无法招募: ${check.message}`);
}
```

---

### convertVisitorToWorker

将游客数据转换为员工数据。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `visitor` | `VisitorData` | 游客数据 |
| `hiredDay` | `number` | 雇佣日期 |

**返回值**: `WorkerData` - 员工数据

**示例**:
```typescript
import { convertVisitorToWorker } from './systems/visitor/recruitmentSystem';

const worker = convertVisitorToWorker(visitor, gameState.day);
console.log(`新员工ID: ${worker.id}`);
console.log(`起始薪资: ${worker.recruitCost}`);
```

---

### calculateRecruitmentSuccessRate

计算招募成功率。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `visitor` | `VisitorData` | 游客数据 |

**返回值**: `number` - 成功率 (0-1)

**计算公式**:
```
rate = baseRate + satisfactionBonus + rarityModifier + stayDaysBonus
     = 0.3 + (satisfaction - 80) * 0.02 + rarityModifier + (stayDays - 2) * 0.05

rarityModifier: R=+0.1, SR=0, SSR=-0.1, UR=-0.2
```

**示例**:
```typescript
import { calculateRecruitmentSuccessRate } from './systems/visitor/recruitmentSystem';

const rate = calculateRecruitmentSuccessRate(visitor);
console.log(`招募成功率: ${(rate * 100).toFixed(1)}%`);
```

---

### getVisitorRecruitmentInfo

获取游客的招募信息。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `visitor` | `VisitorData` | 游客数据 |

**返回值**: `object`

```typescript
{
    cost: number;              // 招募成本
    salary: number;            // 起始薪资
    isEligible: boolean;       // 是否满足条件
    eligibilityReason: string; // 条件说明
}
```

**示例**:
```typescript
import { getVisitorRecruitmentInfo } from './systems/visitor/recruitmentSystem';

const info = getVisitorRecruitmentInfo(visitor);
console.log(`成本: ${info.cost}, 薪资: ${info.salary}`);
console.log(info.eligibilityReason);
```

---

## inventorySystem

**文件位置**: `systems/visitor/inventorySystem.ts`

---

### calculateDailyConsumption

计算建筑每日消耗。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `buildingType` | `ConsumerBuildingType` | 建筑类型 |
| `visitorCount` | `number` | 游客数量 |
| `level` | `number` | 建筑等级 |

**返回值**: `Record<ItemType, number>` - 各物品消耗数量

**计算公式**:
```
levelFactor = 1 + (level - 1) * levelMultiplier
amount = baseAmount * visitorCount * levelFactor
```

**示例**:
```typescript
import { calculateDailyConsumption } from './systems/visitor/inventorySystem';

const consumption = calculateDailyConsumption('RESTAURANT', 10, 2);
// 结果: { BREAD: 24, MEAT: 18, ... }
console.log(consumption);
```

---

### checkPlayerInventory

检查玩家仓库是否有足够库存。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `state` | `GameState` | 游戏状态 |
| `requirements` | `Record<ItemType, number>` | 需求物品映射 |

**返回值**: `boolean` - 是否有足够库存

**示例**:
```typescript
import { checkPlayerInventory } from './systems/visitor/inventorySystem';

const requirements = { BREAD: 20, MEAT: 10 };
const hasEnough = checkPlayerInventory(gameState, requirements);
console.log(hasEnough ? '库存充足' : '库存不足');
```

---

### calculateInventoryShortage

计算库存缺口。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `state` | `GameState` | 游戏状态 |
| `requirements` | `Record<ItemType, number>` | 需求物品映射 |

**返回值**: `Record<ItemType, number>` - 缺少的物品数量

**示例**:
```typescript
import { calculateInventoryShortage } from './systems/visitor/inventorySystem';

const shortages = calculateInventoryShortage(gameState, { BREAD: 100, MEAT: 50 });
console.log(shortages); // { BREAD: 20, MEAT: 10 }
```

---

### deductFromBuildingStorage

从建筑存储区扣减物品。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `storage` | `BuildingStorage` | 建筑存储区 |
| `items` | `Record<ItemType, number>` | 要扣减的物品 |

**返回值**: `boolean` - 是否成功扣减

**示例**:
```typescript
import { deductFromBuildingStorage } from './systems/visitor/inventorySystem';

const success = deductFromBuildingStorage(storage, { BREAD: 10, MEAT: 5 });
if (success) {
    console.log('扣减成功');
}
```

---

### calculateServiceQuality

计算服务质量百分比。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `required` | `Record<ItemType, number>` | 需求物品 |
| `available` | `Record<ItemType, number>` | 可用物品 |

**返回值**: `number` - 服务质量百分比 (0-100)

**计算公式**:
```
quality = avg(min(1, available / required)) * 100
```

**示例**:
```typescript
import { calculateServiceQuality } from './systems/visitor/inventorySystem';

const required = { BREAD: 20, MEAT: 10 };
const available = { BREAD: 15, MEAT: 10 };
const quality = calculateServiceQuality(required, available);
// 计算: ((15/20) + (10/10)) / 2 * 100 = (0.75 + 1) / 2 * 100 = 87.5
console.log(quality); // 88
```

---

### applyServiceQualityPenalty

根据服务质量计算实际收入。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `baseRevenue` | `number` | 基础收入 |
| `quality` | `number` | 服务质量百分比 |

**返回值**: `number` - 调整后的收入

**惩罚规则**:
| 服务质量 | 收入倍率 |
|----------|----------|
| >= 90% | 1.1 (加成10%) |
| 80-90% | 1.05 (加成5%) |
| 60-80% | 1.0 (正常) |
| 50-60% | 0.8 (惩罚20%) |
| 30-50% | 0.5 (惩罚50%) |
| < 30% | 0.2 (惩罚80%) |

**示例**:
```typescript
import { applyServiceQualityPenalty } from './systems/visitor/inventorySystem';

const adjusted = applyServiceQualityPenalty(1000, 75);
// 75% 属于 60-80% 区间，倍率为 1.0
console.log(adjusted); // 1000

const adjusted2 = applyServiceQualityPenalty(1000, 45);
// 45% 属于 30-50% 区间，倍率为 0.5
console.log(adjusted2); // 500
```

---

### getServiceQualityLabel

获取服务质量等级描述。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `quality` | `number` | 服务质量百分比 |

**返回值**: `string` - 服务质量描述

**示例**:
```typescript
import { getServiceQualityLabel } from './systems/visitor/inventorySystem';

console.log(getServiceQualityLabel(95)); // '优秀'
console.log(getServiceQualityLabel(75)); // '合格'
console.log(getServiceQualityLabel(40)); // '很差'
```

---

### processDailyConsumption

处理单个建筑的每日消耗。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `state` | `GameState` | 游戏状态 |
| `buildingId` | `string` | 建筑ID |

**返回值**: `ConsumptionResult`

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

**示例**:
```typescript
import { processDailyConsumption } from './systems/visitor/inventorySystem';

const result = processDailyConsumption(gameState, 'building_001');
console.log(`服务质量: ${result.serviceQuality}%`);
console.log(`调整后收入: ${result.adjustedRevenue}`);
console.log('消耗日志:', result.logs);
```

---

### transferToBuildingStorage

从玩家仓库转移物品到建筑存储区。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `state` | `GameState` | 游戏状态 |
| `storage` | `BuildingStorage` | 建筑存储区 |
| `items` | `Record<ItemType, number>` | 要转移的物品 |

**返回值**: `object`

```typescript
{
    success: boolean;
    transferred: Record<ItemType, number>;  // 成功转移的物品
    failed: Record<ItemType, number>;       // 失败的物品
}
```

**示例**:
```typescript
import { transferToBuildingStorage } from './systems/visitor/inventorySystem';

const result = transferToBuildingStorage(gameState, storage, {
    BREAD: 50,
    MEAT: 30
});

console.log('成功转移:', result.transferred);
console.log('失败:', result.failed);
```

---

## logisticsSystem

**文件位置**: `systems/visitor/logisticsSystem.ts`

---

### initializeBuildingStorage

初始化建筑存储区。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `buildingId` | `string` | 建筑ID |
| `buildingType` | `ConsumerBuildingType` | 建筑类型 |
| `level` | `number` | 建筑等级 |

**返回值**: `BuildingStorage` - 新创建的存储区

**示例**:
```typescript
import { initializeBuildingStorage } from './systems/visitor/logisticsSystem';

const storage = initializeBuildingStorage('building_001', 'RESTAURANT', 1);
console.log(`存储区ID: ${storage.storageId}`);
console.log(`容量: ${storage.capacity}`);
```

---

### calculateStorageCapacity

计算建筑存储容量。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `buildingType` | `ConsumerBuildingType` | 建筑类型 |
| `level` | `number` | 建筑等级 |

**返回值**: `number` - 存储容量

**计算公式**:
```
baseCapacity = { ACCOMMODATION: 500, FOOD: 300, SHOPPING: 400 }
capacity = baseCapacity * (1 + (level - 1) * 0.2)
```

**示例**:
```typescript
import { calculateStorageCapacity } from './systems/visitor/logisticsSystem';

const capacity = calculateStorageCapacity('RESTAURANT', 3);
// 计算: 300 * (1 + 2 * 0.2) = 300 * 1.4 = 420
console.log(capacity); // 420
```

---

### checkRestockNeeded

检查是否需要补货。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `storage` | `BuildingStorage` | 建筑存储区 |

**返回值**: `boolean` - 是否需要补货

**示例**:
```typescript
import { checkRestockNeeded } from './systems/visitor/logisticsSystem';

const needsRestock = checkRestockNeeded(storage);
if (needsRestock) {
    console.log('需要补货');
}
```

---

### performRestock

执行补货操作。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `storage` | `BuildingStorage` | 建筑存储区 |
| `playerInventory` | `Record<ItemType, number>` | 玩家库存 |
| `buildingConsumption` | `Record<ItemType, number>` | 建筑消耗配置 |

**返回值**: `RestockResult`

```typescript
interface RestockResult {
    success: boolean;
    transferred: Record<ItemType, number>;
    shortages: Record<ItemType, number>;
    totalCost: number;
}
```

**示例**:
```typescript
import { performRestock } from './systems/visitor/logisticsSystem';

const result = performRestock(
    storage,
    gameState.resources.inventory,
    { BREAD: 2, MEAT: 1 }
);

console.log('转移物品:', result.transferred);
console.log('短缺物品:', result.shortages);
```

---

### processAllBuildingLogistics

批量处理所有游客建筑的物流。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `state` | `GameState` | 游戏状态 |

**返回值**: `LogisticsResult`

```typescript
interface LogisticsResult {
    processed: number;      // 处理建筑数量
    restocked: number;      // 成功补货数量
    shortages: Record<string, Record<ItemType, number>>;
    totalCost: number;
    logs: string[];
}
```

**示例**:
```typescript
import { processAllBuildingLogistics } from './systems/visitor/logisticsSystem';

const result = processAllBuildingLogistics(gameState);
console.log(`处理了 ${result.processed} 个建筑`);
console.log(`成功补货 ${result.restocked} 个`);
console.log('日志:', result.logs);
```

---

### upgradeStorageLevel

升级存储区（建筑升级时调用）。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `storage` | `BuildingStorage` | 建筑存储区 |
| `newLevel` | `number` | 新等级 |

**返回值**: `void`

**示例**:
```typescript
import { upgradeStorageLevel } from './systems/visitor/logisticsSystem';

upgradeStorageLevel(storage, 3);
console.log(`新容量: ${storage.capacity}`);
```

---

### manualRestock

手动触发补货。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `storage` | `BuildingStorage` | 建筑存储区 |
| `state` | `GameState` | 游戏状态 |

**返回值**: `RestockResult`

**示例**:
```typescript
import { manualRestock } from './systems/visitor/logisticsSystem';

const result = manualRestock(storage, gameState);
if (result.success) {
    console.log('手动补货成功');
}
```

---

## useVisitorManagement Hook

**文件位置**: `hooks/useVisitorManagement.ts`

---

### recruitVisitor

招募游客。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `visitorId` | `string` | 游客ID |

**返回值**: `RecruitmentResult`

**示例**:
```typescript
const { recruitVisitor } = useVisitorManagement(state, setState);

const result = recruitVisitor('visitor_001');
if (result.success) {
    console.log(`成功招募 ${result.worker?.name}`);
}
```

---

### getRecruitableVisitors

获取可招募游客列表。

**参数**: 无

**返回值**: `VisitorData[]` - 可招募的游客列表

**示例**:
```typescript
const { getRecruitableVisitors } = useVisitorManagement(state, setState);

const recruitable = getRecruitableVisitors();
console.log(`可招募游客: ${recruitable.length} 人`);
```

---

### checkRecruitmentRequirements

检查招募条件。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `visitorId` | `string` | 游客ID |

**返回值**: `RecruitmentCheckResult`

```typescript
interface RecruitmentCheckResult {
    canRecruit: boolean;
    visitorEligible: boolean;
    playerEligible: boolean;
    cost: number;
    salary: number;
    successRate: number;
    reason?: string;
}
```

**示例**:
```typescript
const { checkRecruitmentRequirements } = useVisitorManagement(state, setState);

const check = checkRecruitmentRequirements('visitor_001');
console.log(`可招募: ${check.canRecruit}`);
console.log(`成本: ${check.cost}, 成功率: ${(check.successRate * 100).toFixed(1)}%`);
if (check.reason) {
    console.log(`原因: ${check.reason}`);
}
```

---

### getVisitorRecruitmentInfo

获取游客招募信息。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `visitorId` | `string` | 游客ID |

**返回值**: `VisitorRecruitmentInfo | null`

```typescript
interface VisitorRecruitmentInfo {
    cost: number;
    salary: number;
    isEligible: boolean;
    eligibilityReason: string;
    successRate: number;
}
```

**示例**:
```typescript
const { getVisitorRecruitmentInfo } = useVisitorManagement(state, setState);

const info = getVisitorRecruitmentInfo('visitor_001');
if (info) {
    console.log(`招募成本: ${info.cost}`);
    console.log(`起始薪资: ${info.salary}`);
}
```

---

### manualRestock

手动补货。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `buildingId` | `string` | 建筑ID |

**返回值**: `RestockResult`

**示例**:
```typescript
const { manualRestock } = useVisitorManagement(state, setState);

const result = manualRestock('building_001');
console.log('转移物品:', result.transferred);
```

---

### getInventoryStatus

获取库存状态。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `buildingId?` | `string` | 建筑ID（可选） |

**返回值**: `InventoryStatus | InventoryStatus[]`

```typescript
interface InventoryStatus {
    buildingId: string;
    buildingType: ConsumerBuildingType;
    totalCapacity: number;
    usedCapacity: number;
    usagePercent: number;
    items: Array<{
        itemType: ItemType;
        quantity: number;
        maxQuantity: number;
        percent: number;
    }>;
    needsRestock: boolean;
    lastRestock: number;
}
```

**示例**:
```typescript
const { getInventoryStatus } = useVisitorManagement(state, setState);

// 获取单个建筑状态
const status = getInventoryStatus('building_001') as InventoryStatus;
console.log(`使用率: ${status.usagePercent}%`);
console.log(`需要补货: ${status.needsRestock}`);

// 获取所有建筑状态
const allStatus = getInventoryStatus() as InventoryStatus[];
allStatus.forEach(s => {
    console.log(`${s.buildingId}: ${s.usagePercent}%`);
});
```

---

### getVisitorStats

获取游客统计。

**参数**: 无

**返回值**: `object`

```typescript
{
    totalVisitors: number;
    averageSatisfaction: number;
    averageSpending: number;
    averageStayDays: number;
    activityDistribution: Record<VisitorActivity, number>;
    recruitableCount: number;
}
```

**示例**:
```typescript
const { getVisitorStats } = useVisitorManagement(state, setState);

const stats = getVisitorStats();
console.log(`游客总数: ${stats.totalVisitors}`);
console.log(`平均满意度: ${stats.averageSatisfaction}`);
console.log(`可招募: ${stats.recruitableCount} 人`);
```

---

### getEconomyReport

获取经济报表。

**参数**: 无

**返回值**: `EconomyReport`

```typescript
interface EconomyReport {
    todayRevenue: number;
    todayExpenses: number;
    todayProfit: number;
    weeklyRevenue: number;
    monthlyRevenue: number;
    totalRevenue: number;
    totalExpenses: number;
    totalProfit: number;
    taxCollected: number;
    averageSpending: number;
    revenueByCategory: Record<string, number>;
}
```

**示例**:
```typescript
const { getEconomyReport } = useVisitorManagement(state, setState);

const report = getEconomyReport();
console.log(`今日收入: ${report.todayRevenue}`);
console.log(`今日利润: ${report.todayProfit}`);
console.log(`总收入: ${report.totalRevenue}`);
```

---

### getServiceQualityReport

获取服务质量报告。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `buildingId` | `string` | 建筑ID |

**返回值**: `ServiceQualityReport | null`

```typescript
interface ServiceQualityReport {
    buildingId: string;
    buildingType: ConsumerBuildingType;
    serviceQuality: number;
    qualityLabel: string;
    inventoryFulfillment: number;
    todayRevenue: number;
    adjustedRevenue: number;
    revenueLoss: number;
    inventoryStatus: InventoryStatus;
    shortages: Record<ItemType, number>;
}
```

**示例**:
```typescript
const { getServiceQualityReport } = useVisitorManagement(state, setState);

const report = getServiceQualityReport('building_001');
if (report) {
    console.log(`服务质量: ${report.serviceQuality}% (${report.qualityLabel})`);
    console.log(`收入损失: ${report.revenueLoss}`);
}
```

---

### initializeBuildingStorage

初始化建筑存储区。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `buildingId` | `string` | 建筑ID |
| `buildingType` | `ConsumerBuildingType` | 建筑类型 |
| `level?` | `number` | 建筑等级（默认1） |

**返回值**: `void`

**示例**:
```typescript
const { initializeBuildingStorage } = useVisitorManagement(state, setState);

initializeBuildingStorage('building_001', 'RESTAURANT', 1);
```

---

### upgradeBuildingStorage

升级建筑存储区。

**参数**:

| 参数名 | 类型 | 说明 |
|--------|------|------|
| `buildingId` | `string` | 建筑ID |
| `newLevel` | `number` | 新等级 |

**返回值**: `void`

**示例**:
```typescript
const { upgradeBuildingStorage } = useVisitorManagement(state, setState);

upgradeBuildingStorage('building_001', 3);
```
