# 核心系统问题文档

## 概述
本文档记录游戏核心系统的所有已知问题，包括种植、养殖、渔业、工人、建筑、任务等系统。

---

## 1. 种植系统 (Farming System)

### FARM-001: 作物枯萎日志重复推送
**严重程度**: 中等  
**类型**: 逻辑缺陷  
**状态**: 未修复  
**文件位置**: `systems/simulation/growthSystem.ts:L329-332`

**问题描述**:  
当作物温度不适时，`witheringCount` 每天增加并推送日志。如果玩家不及时处理，每天都会推送相同的枯萎日志，造成日志 spam。

**复现步骤**:
1. 种植对温度敏感的作物
2. 等待极端天气（极寒或极热）
3. 连续多天不处理
4. 观察日志每天推送"作物因温度不适而枯萎"

**影响范围**: 玩家体验，日志可读性

**建议修复**:
```typescript
// 只在 witheringCount === 3 时推送一次日志
if (newCell.witheringCount === 3) {
    cycleStructuredLogs.push({ 
        message: `${itemDef.name} 因温度不适而枯萎了。`, 
        severity: 'warning', 
        cellId: newCell.id 
    });
}
```

---

### FARM-002: 收获品质计算硬编码
**严重程度**: 轻微  
**类型**: 代码质量  
**状态**: 未修复  
**文件位置**: `systems/actions/harvestActions.ts:L320-360`

**问题描述**:  
品质升级逻辑中的阈值（240, 160）和概率（0.05, 0.005）是硬编码的，不利于平衡调整。

**建议修复**:  
将品质计算参数提取到配置文件中。

---

### FARM-003: 农田合并大小计算不一致
**严重程度**: 中等  
**类型**: 数据一致性  
**状态**: 未修复  

**问题描述**:  
不同系统中计算合并大小的方式略有不同，有些地方使用 `(mergeData?.width || 1) * (mergeData?.height || 1)`，有些地方使用单独的判断。

**影响范围**: 可能导致产出数量不一致

**建议修复**:  
创建统一的 `getMergeSize(cell: CellData): number` 辅助函数。

---

## 2. 养殖系统 (Animal Husbandry)

### ANIM-001: 动物产出重置浮点数比较
**严重程度**: 中等  
**类型**: 逻辑缺陷  
**状态**: 未修复  
**文件位置**: `systems/simulation/growthSystem.ts:L446-448`

**问题描述**:  
使用 `===` 检查 `age === daysToGrow` 可能因浮点数精度问题导致不触发。

**代码片段**:
```typescript
if (age === daysToGrow) {  // 浮点数比较风险
    newCell.animalState!.productionReady = false;
    newCell.animalState!.daysSinceLastProduction = 0;
}
```

**建议修复**:
```typescript
if (age >= daysToGrow) {  // 使用 >= 避免精度问题
    // ...
}
```

---

### ANIM-002: 动物疾病恢复可能重复触发
**严重程度**: 中等  
**类型**: 逻辑缺陷  
**状态**: 未修复  
**文件位置**: `systems/simulation/growthSystem.ts:L401-409`

**问题描述**:  
疾病恢复时推送日志，但如果动物在多个建筑中可能被重复处理。

**建议修复**:  
添加状态标记，确保每只动物每天只处理一次。

---

### ANIM-003: 饲料消耗计算未考虑合并建筑
**严重程度**: 中等  
**类型**: 数值问题  
**状态**: 未修复  

**问题描述**:  
动物饲料消耗使用 `feedConsumption` 配置，但未乘以合并大小，导致大畜棚消耗饲料过少。

**建议修复**:  
```typescript
const feedConsumption = (itemDef?.feedConsumption || 1) * mergeSize;
```

---

## 3. 渔业系统 (Fishing & Aquaculture)

### FISH-001: 捕鱼建筑温度检查无反馈
**严重程度**: 中等  
**类型**: 用户体验  
**状态**: 未修复  
**文件位置**: `systems/fishingSystem.ts:L130-139`

**问题描述**:  
极寒或极热天气只是 `continue` 跳过处理，没有给玩家任何反馈，玩家不知道捕鱼为什么暂停。

**代码片段**:
```typescript
if (localTemp < 0) {
    continue; // 只是跳过，无反馈
}
if (weather === WeatherType.HEAT_WAVE || localTemp > 35) {
    continue; // 只是跳过，无反馈
}
```

**建议修复**:  
添加日志推送或状态标记，在UI上显示暂停原因。

---

### FISH-002: 水产养殖饲料扣除可能为负
**严重程度**: 严重  
**类型**: 数据一致性  
**状态**: 已修复 (V7)  
**文件位置**: `systems/aquacultureSystem.ts:L86-99`

**问题描述**:  
如果多个建筑同时消耗饲料，`feedToDeduct` 累计后一次性扣除，可能在扣除前被其他逻辑修改。

**修复状态**: 已在V7修复，添加了负数保护。

---

### FISH-003: 拥挤惩罚机制不可见
**严重程度**: 中等  
**类型**: 用户体验  
**状态**: 未修复  
**文件位置**: `systems/fishingSystem.ts:L146-151`

**问题描述**:  
50%概率暂停的拥挤惩罚机制完全隐藏，玩家不知道为什么要等待更长时间。

**建议修复**:  
在Cell.tsx中添加拥挤度指示器，当邻居>0时显示警告图标。

---

### FISH-004: 捕获率配置缺失
**严重程度**: 中等  
**类型**: 配置问题  
**状态**: 未修复  
**文件位置**: `systems/fishingSystem.ts:L60-89`

**问题描述**:  
硬编码的捕获概率（0.4, 0.6）没有配置化，不同捕鱼建筑之间的平衡性差异不明显。

**建议修复**:  
将捕获概率提取到建筑配置或诱饵配置中。

---

### FISH-005: 鱼苗投放合并大小处理
**严重程度**: 中等  
**类型**: 数值问题  
**状态**: 已修复 (V6)  
**文件位置**: `systems/actions/interactionActions.ts:L89`

**问题描述**:  
鱼苗消耗数量硬编码为1，没有考虑合并建筑的大小。

**修复状态**: 已在V6修复，根据mergeSize计算消耗数量。

---

## 4. 工人系统 (Worker System)

### WORK-001: 工人自动化可能无限循环
**严重程度**: 严重  
**类型**: 性能问题  
**状态**: 未修复  
**文件位置**: `systems/workers/workerAutomation.ts:L264-524`

**问题描述**:  
`while` 循环中 `actionsPerformed` 计数，但如果 `actionTaken` 始终为true但条件不满足，可能执行过多操作。

**代码片段**:
```typescript
while (!workdayOver && actionsPerformed < MAX_DAILY_ACTIONS) {
    // ...
    if (!actionTaken) {
        workdayOver = true;
    } else {
        actionsPerformed++;
    }
}
```

**建议修复**:  
添加更多的循环退出条件，如连续失败次数限制。

---

### WORK-002: 工人分配容量检查竞态条件
**严重程度**: 严重  
**类型**: 数据一致性  
**状态**: 未修复  
**文件位置**: `systems/workers/workerManager.ts:L380-447`

**问题描述**:  
`assignWorkerToCell` 函数在分配工人时，虽然检查了容量，但存在竞态条件，可能超过建筑容量上限。

**建议修复**:  
使用原子操作或添加同步机制。

---

### WORK-003: 合并建筑工人重定向状态同步
**严重程度**: 中等  
**类型**: 数据一致性  
**状态**: 未修复  
**文件位置**: `systems/workers/workerAutomation.ts:L236-249`

**问题描述**:  
合并建筑时自动重定向到主建筑，但 `workerMap` 更新可能不及时。

---

### WORK-004: 工人解雇关系户检查硬编码
**严重程度**: 轻微  
**类型**: 用户体验  
**状态**: 未修复  
**文件位置**: `systems/workers/workerManager.ts:L243-245`

**问题描述**:  
`NEPO` 性格的员工无法解雇，但没有UI提示原因。

**建议修复**:  
在解雇按钮上显示提示信息。

---

## 5. 建筑系统 (Building System)

### BUILD-001: 建筑拆除后资源未返还
**严重程度**: 中等  
**类型**: 功能性错误  
**状态**: 未修复  
**文件位置**: `systems/simulation/growthSystem.ts:L207-224`

**问题描述**:  
拆除建筑时只是清空地块，没有返还任何资源。

**影响范围**: 玩家体验，经济平衡

**建议修复**:  
根据建筑类型和等级返还部分资源（如50%）。

---

### BUILD-002: 建筑升级后工人容量变化未处理
**严重程度**: 中等  
**类型**: 逻辑缺陷  
**状态**: 未修复  
**文件位置**: `systems/simulation/growthSystem.ts:L225-234`

**问题描述**:  
升级完成后增加了容量，但没有自动分配空闲工人。

**建议修复**:  
升级完成后触发工人重新分配逻辑。

---

### BUILD-003: 酒馆检查不完善
**严重程度**: 中等  
**类型**: 逻辑缺陷  
**状态**: 未修复  
**文件位置**: `hooks/useGameLoop.ts:L163-179`

**问题描述**:  
检查 `hasTavern` 时只检查是否存在TAVERN类型，但可能找到的是正在建造中的酒馆。

**建议修复**:
```typescript
const hasTavern = newGrid?.flat().some(c => 
    c.type === CellType.TAVERN && 
    c.type !== CellType.CONSTRUCTION  // 排除建造中
);
```

---

### BUILD-004: 水井采集未检查资源上限
**严重程度**: 中等  
**类型**: 数据一致性  
**状态**: 未修复  
**文件位置**: `systems/actions/harvestActions.ts:L47-63`

**问题描述**:  
水井采集水时只检查仓库是否已满，但没有检查具体的水容量。

---

## 6. 任务系统 (Quest System)

### QUEST-001: 任务类型断言绕过类型检查
**严重程度**: 轻微  
**类型**: 类型安全  
**状态**: 未修复  
**文件位置**: `data/quests.ts:L32`

**问题描述**:
```typescript
goals: [{ type: "HAVE_TILLED_SOIL" as any, targetId: CellType.FARM, count: 2 }]
```

**建议修复**:  
在 `QuestGoalType` 枚举中添加 `HAVE_TILLED_SOIL` 类型。

---

### QUEST-002: 任务进度检查事件类型不匹配
**严重程度**: 中等  
**类型**: 功能性错误  
**状态**: 未修复  
**文件位置**: `systems/questSystem.ts:L51-128`

**问题描述**:  
`checkQuestProgress` 函数中 `HAVE_TILLED_SOIL` 是特殊处理的，但类型定义中不存在。

---

### QUEST-003: 任务奖励领取后未触发后续检查
**严重程度**: 中等  
**类型**: 逻辑缺陷  
**状态**: 未修复  
**文件位置**: `systems/questSystem.ts:L246-253`

**问题描述**:  
`claimQuestReward` 调用 `checkForNewQuests`，但后者只检查 `prevQuestId` 条件。

---

### QUEST-004: 任务目标名称格式化问题
**严重程度**: 轻微  
**类型**: 显示问题  
**状态**: 未修复  
**文件位置**: `systems/questSystem.ts:L24-37`

**问题描述**:  
`formatQuestText` 函数中 `{target}` 和 `{count}` 的替换没有索引区分，多个目标时可能显示错误。

---

## 7. 收获系统 (Harvest System)

### HARV-001: 收获时产出槽位未完全清空
**严重程度**: 严重  
**类型**: 数据一致性  
**状态**: 已修复 (V6)  
**文件位置**: `systems/actions/harvestActions.ts:L261-290`

**问题描述**:  
收获后 `outputSlots` 可能残留空槽位，导致 `productReady` 状态不一致。

**修复状态**: 已在V6修复，添加了完整的状态重置。

---

### HARV-002: 收获日志消息不一致
**严重程度**: 轻微  
**类型**: 用户体验  
**状态**: 已修复 (V5)  

**问题描述**:  
捕鱼建筑和其他建筑的收获日志格式不一致。

**修复状态**: 已在V5修复，统一了收获消息格式。

---

## 8. 交互系统 (Interaction System)

### INTER-001: 缺少MEDICINE物品类型
**严重程度**: 中等  
**类型**: 功能性错误  
**状态**: 未修复  
**文件位置**: `systems/actions/interactionActions.ts:L159,161`

**问题描述**:  
代码中使用了 `ItemType.MEDICINE`，但该类型未在枚举中定义。

**错误信息**:
```
Property 'MEDICINE' does not exist on type '{ readonly WOOD: "WOOD"; ... }'
```

**建议修复**:  
在 `ItemType` 枚举中添加 `MEDICINE`，或移除相关代码。

---

## 问题统计

| 系统 | 阻塞性 | 严重 | 中等 | 轻微 | 总计 |
|------|--------|------|------|------|------|
| 种植系统 | 0 | 0 | 3 | 1 | 4 |
| 养殖系统 | 0 | 0 | 3 | 0 | 3 |
| 渔业系统 | 0 | 1 | 4 | 0 | 5 |
| 工人系统 | 1 | 1 | 1 | 1 | 4 |
| 建筑系统 | 0 | 0 | 4 | 0 | 4 |
| 任务系统 | 0 | 1 | 1 | 2 | 4 |
| 收获系统 | 1 | 0 | 0 | 1 | 2 |
| 交互系统 | 0 | 1 | 0 | 0 | 1 |
| **总计** | **3** | **4** | **16** | **6** | **29** |

---

## 修复优先级

### P0 - 立即修复（阻塞性）
1. WORK-001: 工人自动化无限循环
2. WORK-002: 工人分配容量竞态条件
3. HARV-001: 收获时产出槽位未清空（已修复）

### P1 - 尽快修复（严重）
1. FISH-002: 水产养殖饲料扣除（已修复）
2. WORK-003: 合并建筑工人重定向
3. QUEST-002: 任务进度检查事件类型不匹配
4. INTER-001: 缺少MEDICINE物品类型

### P2 - 计划修复（中等）
- 所有标记为"中等"严重程度的问题

### P3 - 可选修复（轻微）
- 所有标记为"轻微"严重程度的问题
