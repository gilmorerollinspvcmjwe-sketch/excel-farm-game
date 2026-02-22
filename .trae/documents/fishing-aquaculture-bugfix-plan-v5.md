
# 渔业系统Bug修复计划 V5

## 问题清单

### 🔴 高优先级问题

1. **workerAutomation.ts 只支持 FISHING_HUT**
   - 文件：`systems/workers/workerAutomation.ts` 第300行、349行
   - 问题：只检查 `FISHING_HUT`，新捕鱼建筑没有工人AI支持
   - 修复：使用 `isFishingBuilding` 检查所有捕鱼建筑

2. **workerAutomation.ts 缺少养鱼建筑AI支持**
   - 文件：`systems/workers/workerAutomation.ts`
   - 问题：没有为养鱼建筑添加工人AI
   - 修复：添加养鱼建筑的自动投放鱼苗和收获逻辑

3. **捕鱼建筑收获消息不一致**
   - 文件：`systems/fishingSystem.ts` 第220行
   - 问题：`fishingSystem.harvestFish` 使用 `捕获了`，但 `harvestActions.ts` 使用 `收集:`
   - 修复：统一消息格式

---

## 详细修复步骤

### 修复1：workerAutomation.ts 支持所有捕鱼建筑

**文件**：`systems/workers/workerAutomation.ts`

**添加导入**：
```typescript
import * as FishingSystem from '../fishingSystem';
```

**修改第300行**：
```typescript
// 修改前
else if (currentCell.readyToHarvest || (currentCell.type === CellType.FISHING_HUT && currentCell.fishingData?.caughtItem) || currentCell.productReady || (currentCell.type === CellType.FARM && currentCell.witheringCount >= 3)) {
    const cost = currentCell.type === CellType.FISHING_HUT ? STAMINA_ACTION_COSTS.REEL : STAMINA_ACTION_COSTS.HARVEST;

// 修改后
else if (currentCell.readyToHarvest || (FishingSystem.isFishingBuilding(currentCell.type) && currentCell.fishingData?.caughtItem) || currentCell.productReady || (currentCell.type === CellType.FARM && currentCell.witheringCount >= 3)) {
    const cost = FishingSystem.isFishingBuilding(currentCell.type) ? STAMINA_ACTION_COSTS.REEL : STAMINA_ACTION_COSTS.HARVEST;
```

**修改第349行附近**：
```typescript
// 修改前
// 6. Fishing Hut
else if (currentCell.type === CellType.FISHING_HUT) {
     if (!currentCell.fishingData?.isFishing && !currentCell.fishingData?.caughtItem) {
         const bait = currentCell.preferredSeed || findCompatibleSeed(currentCell.terrain, newResources.inventory);
         if (bait) {
             res = executeAction(currentCell, worker, ToolType.SEED, bait, STAMINA_ACTION_COSTS.BAIT, 'FARM');
             if (res.success) { actionTaken = true; journal.push(`投放诱饵: ${ITEMS[bait].name}`); }

// 修改后
// 6. Fishing Buildings (including new ones)
else if (FishingSystem.isFishingBuilding(currentCell.type)) {
     if (!currentCell.fishingData?.isFishing && !currentCell.fishingData?.caughtItem) {
         const bait = currentCell.preferredSeed || findCompatibleSeed(currentCell.terrain, newResources.inventory);
         if (bait) {
             res = executeAction(currentCell, worker, ToolType.SEED, bait, STAMINA_ACTION_COSTS.BAIT, 'FARM');
             if (res.success) { actionTaken = true; journal.push(`投放诱饵: ${ITEMS[bait].name}`); }
```

---

### 修复2：workerAutomation.ts 添加养鱼建筑AI支持

**文件**：`systems/workers/workerAutomation.ts`

**添加导入**：
```typescript
import * as AquacultureSystem from '../aquacultureSystem';
```

**添加养鱼建筑AI逻辑**（在捕鱼建筑逻辑之后）：
```typescript
// 7. Aquaculture Buildings
else if (AquacultureSystem.isAquacultureBuilding(currentCell.type)) {
    // 7.1 Harvest if ready
    if (AquacultureSystem.canHarvestFish(currentCell)) {
        res = executeAction(currentCell, worker, ToolType.HARVEST, null, STAMINA_ACTION_COSTS.HARVEST, 'FARM');
        if (res.success) { 
            actionTaken = true; 
            journal.push(`收获成鱼`); 
        }
    }
    // 7.2 Stock fish fry if empty
    else if (!currentCell.aquacultureData?.isActive) {
        // Find compatible fry based on building type
        let compatibleFry: ItemType | null = null;
        if (currentCell.type === CellType.FISH_POND && (newResources.inventory[ItemType.GRASS_CARP_FRY] || 0) > 0) {
            compatibleFry = ItemType.GRASS_CARP_FRY;
        } else if (currentCell.type === CellType.FISH_CAGE && (newResources.inventory[ItemType.BASS_FRY] || 0) > 0) {
            compatibleFry = ItemType.BASS_FRY;
        } else if (currentCell.type === CellType.CRAB_TANK && (newResources.inventory[ItemType.CRAB_FRY] || 0) > 0) {
            compatibleFry = ItemType.CRAB_FRY;
        }
        
        if (compatibleFry) {
            res = executeAction(currentCell, worker, ToolType.INTERACT, compatibleFry, STAMINA_ACTION_COSTS.SOW, 'FARM');
            if (res.success) { 
                actionTaken = true; 
                journal.push(`投放鱼苗: ${ITEMS[compatibleFry].name}`); 
            }
        }
    }
}
```

---

### 修复3：统一捕鱼建筑收获消息

**文件**：`systems/fishingSystem.ts`

**修改第220行**：
```typescript
// 修改前
message: `捕获了 ${ITEMS[fish].name} x${count}！`

// 修改后（与 harvestActions.ts 保持一致）
message: `收集: ${ITEMS[fish].name} x${count}`
```

或者修改 `harvestActions.ts` 使用 `捕获了`：
```typescript
// 在 harvestActions.ts 中，对于捕鱼建筑使用不同的消息
if (FishingSystem.isFishingBuilding(cell.type)) {
    actionLog = `捕获了 ${collectedLog.join(', ')}` + (!collectedAll ? " (背包已满)" : "");
} else {
    actionLog = `收集: ${collectedLog.join(', ')}` + (!collectedAll ? " (背包已满)" : "");
}
```

**建议**：采用第二种方案，在 `harvestActions.ts` 中区分捕鱼建筑和其他建筑的消息。

---

## 实施顺序

1. 修复1：workerAutomation.ts 支持所有捕鱼建筑
2. 修复2：workerAutomation.ts 添加养鱼建筑AI支持
3. 修复3：统一捕鱼建筑收获消息

---

## 验证步骤

每修复一个问题后：
1. 运行 TypeScript 编译检查
2. 在浏览器中测试对应功能
3. 确认无新错误引入

