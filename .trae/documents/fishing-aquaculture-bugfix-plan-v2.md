
# 渔业系统Bug修复计划 V2

## 问题清单

### 🔴 高优先级问题

1. **捕鱼建筑初始化问题**
   - 文件：`systems/fishingSystem.ts`, `systems/buildingSystem.ts` (或建造逻辑)
   - 问题：新捕鱼建筑建造后没有初始化 `fishingData`
   - 修复：在建筑建造时初始化 `fishingData`

2. **养鱼建筑初始化问题**
   - 文件：`systems/aquacultureSystem.ts`, 建造逻辑
   - 问题：养鱼建筑建造后 `aquacultureData` 为 undefined
   - 修复：在建筑建造时初始化 `aquacultureData`

3. **Cell.tsx 缺少养鱼建筑状态指示器**
   - 文件：`components/ui/Cell.tsx` 第639行
   - 问题：没有为 `aquacultureData?.readyToHarvest` 添加可收获指示
   - 修复：添加养鱼建筑的可收获指示

4. **Cell.tsx 缺少养鱼建筑生长进度条**
   - 文件：`components/ui/Cell.tsx` 第489-513行
   - 问题：进度条逻辑没有包含养鱼建筑
   - 修复：添加 `aquacultureData` 的生长进度显示

### 🟡 中优先级问题

5. **收获统计不完整**
   - 文件：`systems/actions/harvestActions.ts` 第245行
   - 问题：只有 `FISHING_HUT` 的收获计入 `fishingYield`
   - 修复：新捕鱼建筑和养鱼建筑的收获也计入渔业统计

6. **拥挤度计算不完整**
   - 文件：`systems/fishingSystem.ts` 第99行
   - 问题：`countNeighbors` 只检查 `FISHING_HUT`
   - 修复：包含所有捕鱼建筑类型

7. **Cell.tsx 缺少新捕鱼建筑视觉高度**
   - 文件：`components/ui/Cell.tsx` 第178行
   - 问题：蟹笼、渔网、延绳钓没有高度定义
   - 修复：添加新捕鱼建筑的高度

8. **养鱼建筑缺少饲料不足视觉指示**
   - 文件：`components/ui/Cell.tsx`
   - 问题：没有像动物饥饿那样的饲料不足指示
   - 修复：添加饲料不足的视觉指示

### 🟢 低优先级问题

9. **stockFish 消息显示问题**
   - 文件：`systems/aquacultureSystem.ts` 第127行
   - 问题：消息显示的是英文 `fishType` 而不是中文名称
   - 修复：使用 `ITEMS[fishType].name` 显示中文

10. **SidebarInspector 缺少饲料库存显示**
    - 文件：`components/ui/sidebar/SidebarInspector.tsx`
    - 问题：只显示了 `feedDays`，没有显示玩家当前拥有的饲料数量
    - 修复：添加当前饲料库存显示

---

## 详细修复步骤

### 修复1：捕鱼建筑初始化

**查找建筑初始化代码**：
需要找到建筑建造时的初始化逻辑，通常在 `buildingSystem.ts` 或 `constructionSystem.ts` 中。

**添加初始化**：
```typescript
// 在建筑完成时初始化 fishingData
if (isFishingBuilding(cell.type)) {
    cell.fishingData = initializeFishingHut();
}
```

### 修复2：养鱼建筑初始化

**添加初始化**：
```typescript
// 在建筑完成时初始化 aquacultureData
if (isAquacultureBuilding(cell.type)) {
    cell.aquacultureData = initializeAquaculture();
}
```

### 修复3：Cell.tsx 养鱼建筑状态指示器

**修改第639行附近**：
```typescript
{(cell.productReady || (cell.fishingData?.caughtItem) || (cell.aquacultureData?.readyToHarvest)) && <PackageCheck size={12} className="text-purple-600 animate-bounce" />}
```

### 修复4：Cell.tsx 养鱼建筑生长进度条

**修改第489-513行**：
```typescript
// 添加养鱼建筑进度检查
else if (cell.aquacultureData?.isActive && !cell.aquacultureData.readyToHarvest) {
    showProgress = true;
    progressPct = (cell.aquacultureData.growthDays / cell.aquacultureData.totalGrowthDays) * 100;
    progressColor = "bg-blue-500";
}
```

### 修复5：收获统计

**修改 harvestActions.ts 第245行**：
```typescript
if ((cat === 'FOOD' && (cell.type === CellType.FISHING_HUT || isFishingBuilding(cell.type))) || cell.aquacultureData?.readyToHarvest) {
    statsUpdate.fishingYield = (statsUpdate.fishingYield || 0) + slot.count;
}
```

### 修复6：拥挤度计算

**修改 fishingSystem.ts 第99行**：
```typescript
if (newGrid[ny] && newGrid[ny][nx] && isFishingBuilding(newGrid[ny][nx].type)) {
    count++;
}
```

### 修复7：Cell.tsx 新捕鱼建筑高度

**修改第178行附近**：
```typescript
else if (cell.type === CellType.FISHING_HUT || cell.type === CellType.CRAB_TRAP || cell.type === CellType.FISHING_NET || cell.type === CellType.LONGLINE) { 
    y += 6; 
    sideColor = '#93c5fd'; 
}
```

### 修复8：养鱼建筑饲料不足指示

**修改 Cell.tsx 指示器部分**：
```typescript
{cell.aquacultureData?.isActive && (resources?.inventory[ItemType.FISH_FEED] || 0) <= 0 && <Package size={12} className="text-amber-500 animate-pulse" />}
```

### 修复9：stockFish 消息显示

**修改 aquacultureSystem.ts 第127行**：
```typescript
message: `投放了${ITEMS[fishType]?.name || fishType}！预计 ${config.growthDays} 天后可以收获。`
```

### 修复10：SidebarInspector 饲料库存显示

**在养鱼建筑UI部分添加**：
```typescript
<div className="flex justify-between items-center text-[10px]">
    <span className="flex items-center gap-1 text-gray-600"><Package size={10}/> 库存饲料</span>
    <span className={`font-mono font-bold ${(resources.inventory[ItemType.FISH_FEED] || 0) <= 0 ? 'text-red-500' : 'text-green-600'}`}>
        {resources.inventory[ItemType.FISH_FEED] || 0}
    </span>
</div>
```

---

## 实施顺序

1. 修复1-2：建筑初始化（基础功能）
2. 修复3-4：Cell.tsx 显示（用户体验）
3. 修复5：收获统计（数据准确性）
4. 修复6：拥挤度计算（游戏平衡）
5. 修复7-8：视觉优化
6. 修复9-10：细节完善

---

## 验证步骤

每修复一个问题后：
1. 运行 TypeScript 编译检查
2. 在浏览器中测试对应功能
3. 确认无新错误引入

