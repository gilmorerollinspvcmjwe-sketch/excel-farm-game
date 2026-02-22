
# 渔业系统Bug修复计划 V4

## 问题清单

### 🔴 高优先级问题

1. **farmingActions.ts 诱饵投放只支持 FISHING_HUT**
   - 文件：`systems/actions/farmingActions.ts` 第85行
   - 问题：只检查 `cell.type === CellType.FISHING_HUT`，新捕鱼建筑无法投放诱饵
   - 修复：使用 `FishingSystem.isFishingBuilding` 检查所有捕鱼建筑

2. **养鱼建筑没有检查水域要求**
   - 文件：建筑建造逻辑
   - 问题：网箱（FISH_CAGE）和蟹笼（CRAB_TRAP）应该只能建在水域上
   - 修复：在建筑建造时添加地形检查

### 🟡 中优先级问题

3. **收获系统对养鱼建筑的处理**
   - 文件：`systems/actions/harvestActions.ts`
   - 问题：需要确认收获后是否正确重置 `aquacultureData`
   - 修复：检查并确保收获逻辑完整

4. **饲料消耗逻辑直接修改资源对象**
   - 文件：`systems/aquacultureSystem.ts` 第68行
   - 问题：直接修改 `resources.inventory` 可能导致副作用
   - 修复：改为返回需要扣除的数量，由调用方处理

### 🟢 低优先级问题

5. **workerAutomation.ts 缺少渔业工人AI支持**
   - 文件：`systems/workers/workerAutomation.ts`
   - 问题：没有自动投放诱饵、收获渔获、投放鱼苗的逻辑
   - 修复：添加渔业相关的工人AI行为（可选，取决于游戏设计）

6. **networkSystem.ts 数据同步**
   - 问题：需要确认 `fishingData` 和 `aquacultureData` 是否在同步范围内
   - 修复：检查并确保网络同步包含新字段

7. **捕鱼建筑的合并建筑产出计算**
   - 文件：`systems/fishingSystem.ts` 第164行
   - 问题：诱饵的 `duration` 没有根据合并大小调整
   - 修复：考虑是否需要调整（可选）

---

## 详细修复步骤

### 修复1：farmingActions.ts 诱饵投放支持所有捕鱼建筑

**文件**：`systems/actions/farmingActions.ts`

**添加导入**：
```typescript
import * as FishingSystem from '../fishingSystem';
```

**修改第85行**：
```typescript
// 修改前
if (cell.type === CellType.FISHING_HUT && (itemDef.category === 'BAIT' || itemDef.baitConfig)) {

// 修改后
if (FishingSystem.isFishingBuilding(cell.type) && (itemDef.category === 'BAIT' || itemDef.baitConfig)) {
```

---

### 修复2：养鱼建筑检查水域要求

**文件**：`systems/actions/constructionActions.ts` 或建筑建造逻辑

**添加地形检查**：
```typescript
import { TERRAINS } from '../../data/gameData';

// 在建筑开始时检查
if ([CellType.FISH_CAGE, CellType.CRAB_TRAP].includes(targetDef.type)) {
    const terrain = grid[y][x].terrain;
    const terrainDef = TERRAINS[terrain];
    if (!terrainDef?.isWater) {
        return { 
            success: false, 
            newCell: cell, 
            newResources: resources, 
            actionLog: "网箱和蟹笼只能建造在水域上。" 
        };
    }
}
```

**注意**：需要确认 `TERRAINS` 中是否有 `isWater` 属性，或者使用其他方式判断水域。

---

### 修复3：检查收获系统对养鱼建筑的处理

**文件**：`systems/actions/harvestActions.ts`

**检查现有逻辑**：
- 确认 `outputSlots` 处理是否正确
- 确认收获后 `aquacultureData` 是否重置
- 确认 `productReady` 是否正确清除

**如果需要修复**：
```typescript
// 在收获养鱼建筑时，确保重置 aquacultureData
if (cell.aquacultureData?.readyToHarvest) {
    newCell.aquacultureData = AquacultureSystem.initializeAquaculture();
}
```

---

### 修复4：饲料消耗逻辑避免副作用

**文件**：`systems/aquacultureSystem.ts`

**修改 `processAquacultureDaily` 函数**：
```typescript
export function processAquacultureDaily(
  grid: CellData[][],
  resources?: ResourceState
): { 
  newGrid: CellData[][]; 
  logs: string[]; 
  feedConsumed: number;
  feedToDeduct: number; // 新增：需要扣除的饲料数量
} {
  // ... 现有代码 ...
  let feedToDeduct = 0;
  
  // 在检查饲料时
  if (hasFeed >= feedNeeded) {
      feedToDeduct += feedNeeded;
      ad.feedDays++;
  }
  
  // ... 返回时 ...
  return { newGrid, logs, feedConsumed, feedToDeduct };
}
```

**修改 `growthSystem.ts` 调用**：
```typescript
const aquacultureResult = AquacultureSystem.processAquacultureDaily(newGrid, newRes);
// 扣除饲料
if (aquacultureResult.feedToDeduct > 0) {
    newRes.inventory[ItemType.FISH_FEED] = (newRes.inventory[ItemType.FISH_FEED] || 0) - aquacultureResult.feedToDeduct;
}
```

---

### 修复5：workerAutomation.ts 渔业工人AI（可选）

**文件**：`systems/workers/workerAutomation.ts`

**添加渔业相关检查**：
```typescript
// 在资源检查部分添加
if (tool === ToolType.BAIT && (newResources.inventory[ItemType.CRAB_BAIT] || 0) <= 0) return { success: false, reason: "缺少诱饵" };

// 在寻找任务时添加渔业建筑
const fishingTasks = [];
// ... 寻找需要诱饵的捕鱼建筑
// ... 寻找可以收获的养鱼建筑
```

**注意**：这是一个较大的功能添加，可能需要单独的计划。

---

### 修复6：检查 networkSystem.ts 数据同步

**检查内容**：
- 确认 `CellData` 类型是否包含 `fishingData` 和 `aquacultureData`
- 确认网络同步时是否序列化这些字段
- 确认其他玩家是否能看到这些状态

---

### 修复7：捕鱼建筑合并产出计算（可选）

**文件**：`systems/fishingSystem.ts`

**考虑是否需要调整**：
```typescript
// 当前实现：合并建筑产出更多
const mergeSize = (cell.mergeData?.width || 1) * (cell.mergeData?.height || 1);

// 是否需要：合并建筑需要更多诱饵？
const baitCost = mergeSize; // 当前已实现
const baitDuration = baitStat.duration * mergeSize; // 是否需要调整持续时间？
```

**建议**：保持当前实现，因为合并建筑已经有产出加成，不需要额外惩罚。

---

## 实施顺序

1. 修复1：farmingActions.ts 诱饵投放（高优先级）
2. 修复2：水域要求检查（高优先级）
3. 修复3：检查收获系统（中优先级）
4. 修复4：饲料消耗逻辑（中优先级）
5. 修复5-7：可选修复，根据需求决定

---

## 验证步骤

每修复一个问题后：
1. 运行 TypeScript 编译检查
2. 在浏览器中测试对应功能
3. 确认无新错误引入

