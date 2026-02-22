
# 养鱼系统Bug修复计划

## 问题清单

### 🔴 紧急问题（必须修复）

1. **养鱼系统未被每日处理调用**
   - 文件：`systems/simulation/growthSystem.ts`
   - 问题：`processAquacultureDaily` 函数实现了但从未被调用
   - 修复：在 `processDayCycle` 函数中添加调用

2. **新捕鱼建筑不工作**
   - 文件：`systems/fishingSystem.ts`
   - 问题：只处理 `FISHING_HUT`，不处理蟹笼、渔网、延绳钓
   - 修复：修改判断逻辑，支持所有捕鱼建筑类型

### 🟡 高优先级问题

3. **缺少鱼苗投放交互**
   - 文件：`systems/actions/toolHandler.ts`, `type/enums.ts`
   - 问题：没有工具和交互方式让玩家投放鱼苗
   - 修复：
     - 添加 `ToolType.STOCK_FISH` 工具类型
     - 在工具处理器中添加鱼苗投放逻辑

4. **缺少养鱼建筑收获机制**
   - 文件：`systems/actions/harvestActions.ts`
   - 问题：`harvestFish` 函数实现了但未集成到收获系统
   - 修复：在收获动作中添加对养鱼建筑的处理

### 🟢 中优先级问题

5. **饲料不实际扣除**
   - 文件：`systems/aquacultureSystem.ts`
   - 问题：`feedDays` 增加但不检查/扣除饲料库存
   - 修复：添加饲料库存检查和扣除逻辑

6. **缺少UI显示**
   - 文件：需要查看UI组件
   - 问题：养鱼建筑状态不可见
   - 修复：添加养鱼建筑详情面板显示

---

## 详细修复步骤

### 修复1：添加养鱼系统每日处理调用

**文件**：`systems/simulation/growthSystem.ts`

在导入部分添加：
```typescript
import * as AquacultureSystem from '../aquacultureSystem';
```

在 `processDayCycle` 函数中，在钓鱼系统调用后添加：
```typescript
// --- 2.5 Aquaculture Growth Phase ---
const aquacultureResult = AquacultureSystem.processAquacultureDaily(newGrid);
newGrid = aquacultureResult.newGrid;
aquacultureResult.logs.forEach(msg => cycleStructuredLogs.push({ message: msg, severity: 'normal' }));
```

---

### 修复2：支持新捕鱼建筑

**文件**：`systems/fishingSystem.ts`

修改 `isFishingBuilding` 函数：
```typescript
export const isFishingBuilding = (cellType: CellType): boolean => {
    return [CellType.FISHING_HUT, CellType.CRAB_TRAP, CellType.FISHING_NET, CellType.LONGLINE].includes(cellType);
};
```

修改 `updateFishingCells` 函数中的判断：
```typescript
// 将第104行的判断改为：
if (!isFishingBuilding(cell.type) || !cell.fishingData || !cell.fishingData.isFishing) continue;
```

修改 `applyBait` 函数中的判断：
```typescript
// 将第20行的判断改为：
if (!isFishingBuilding(cell.type)) return { success: false, newCell: cell, message: "只能在捕鱼建筑投放诱饵。" };
```

---

### 修复3：添加鱼苗投放工具

**文件1**：`type/enums.ts`

在 `ToolType` 枚举中添加：
```typescript
STOCK_FISH = 'STOCK_FISH',
```

**文件2**：`systems/actions/toolHandler.ts`

在工具处理器中添加鱼苗投放处理：
```typescript
case ToolType.STOCK_FISH:
    if (AquacultureSystem.isAquacultureBuilding(cell.type)) {
        const result = AquacultureSystem.stockFish(cell, selectedItem as ItemType);
        return {
            newGrid: grid.map(r => r.map(c => c.id === cell.id ? result.newCell : c)),
            newResources: consumeFromInventory(resources, selectedItem as ItemType, 1),
            logs: [result.message],
            effects: result.success ? [createEffect(cell.id, '🐟', 'SPAWN')] : []
        };
    }
    break;
```

---

### 修复4：集成养鱼收获机制

**文件**：`systems/actions/harvestActions.ts`

在收获处理中添加：
```typescript
// 检查是否为养鱼建筑且可以收获
if (AquacultureSystem.isAquacultureBuilding(cell.type) && AquacultureSystem.canHarvestFish(cell)) {
    const result = AquacultureSystem.harvestFish(cell);
    if (result.success) {
        // 添加物品到库存
        let newResources = resources;
        result.items.forEach(item => {
            newResources = addToInventory(newResources, item.item, item.count);
        });
        
        return {
            newGrid: grid.map(r => r.map(c => c.id === cell.id ? result.newCell : c)),
            newResources,
            logs: [result.message],
            effects: [createEffect(cell.id, '💰', 'PICKUP')]
        };
    }
}
```

---

### 修复5：添加饲料扣除逻辑

**文件**：`systems/aquacultureSystem.ts`

修改 `processAquacultureDaily` 函数：
```typescript
export function processAquacultureDaily(
  grid: CellData[][],
  resources?: ResourceState  // 添加资源参数
): { newGrid: CellData[][]; logs: string[]; resourceCost?: { item: ItemType, count: number } } {
  // ... 现有代码 ...
  
  // 2. 消耗饲料（需要检查库存）
  const config = getFishGrowthConfig(ad.fishType!);
  if (config && resources) {
    const feedNeeded = config.feedPerDay;
    const hasFeed = resources.inventory[ItemType.FISH_FEED] || 0;
    
    if (hasFeed >= feedNeeded) {
      ad.feedDays++;
      // 标记需要扣除饲料
    } else {
      // 没有饲料，停止生长或降低健康度
      logs.push(`【养鱼建筑】${cell.type} 缺少饲料，生长暂停。`);
      continue;
    }
  }
  
  // ... 剩余代码 ...
}
```

---

### 修复6：添加养鱼建筑UI显示

**文件**：需要查看现有的建筑详情面板组件

添加养鱼建筑状态显示：
```typescript
// 在Cell详情面板中显示
if (cell.aquacultureData?.isActive) {
    const ad = cell.aquacultureData;
    const progress = Math.floor((ad.growthDays / ad.totalGrowthDays) * 100);
    
    return (
        <div>
            <p>鱼种: {ITEMS[ad.fishType!]?.name}</p>
            <p>生长进度: {progress}% ({ad.growthDays}/{ad.totalGrowthDays}天)</p>
            <p>预计产量: {ad.fishCount}尾</p>
            {ad.readyToHarvest && <p>🎣 可以收获！</p>}
        </div>
    );
}
```

---

## 实施顺序

1. **修复1** - 添加养鱼系统调用（让鱼能生长）
2. **修复2** - 支持新捕鱼建筑（让蟹笼等能工作）
3. **修复4** - 集成收获机制（让玩家能收获）
4. **修复3** - 添加鱼苗投放工具（让玩家能投放鱼苗）
5. **修复5** - 添加饲料扣除（完善经济系统）
6. **修复6** - 添加UI显示（提升用户体验）

---

## 验证步骤

每修复一个问题后：
1. 运行 TypeScript 编译检查
2. 在浏览器中测试对应功能
3. 确认无新错误引入

