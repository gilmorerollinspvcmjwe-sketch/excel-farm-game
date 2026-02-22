# 系统集成问题文档

## 概述
本文档记录游戏各模块间的集成问题，包括数据流、状态同步、深拷贝、竞态条件等问题。

---

## 1. 深拷贝问题 (Deep Copy Issues)

### COPY-001: 网格状态浅拷贝导致污染
**严重程度**: 严重  
**类型**: 数据一致性  
**状态**: 已修复 (V7)  
**文件位置**: 
- `systems/fishingSystem.ts:L100`
- `systems/aquacultureSystem.ts:L47`

**问题描述**:  
使用展开运算符 `{...c}` 只进行浅拷贝，嵌套对象如 `fishingData`、`aquacultureData`、`outputSlots` 等仍然共享引用。

**代码片段**:
```typescript
// 问题代码
const newGrid = grid.map(row => row.map(c => ({...c})));
```

**影响**:  
- 修改 `newGrid[r][c].fishingData` 会影响原始 grid
- 并发操作时的竞态条件
- 状态不一致问题

**修复方案**:  
已在V7修复，创建 `cloneCell` 辅助函数：
```typescript
const cloneCell = (cell: CellData): CellData => ({
    ...cell,
    fishingData: cell.fishingData ? { ...cell.fishingData } : undefined,
    aquacultureData: cell.aquacultureData ? { ...cell.aquacultureData } : undefined,
    outputSlots: cell.outputSlots ? [...cell.outputSlots] : undefined,
    // ... 其他嵌套对象
});
```

---

### COPY-002: 状态更新不一致
**严重程度**: 中等  
**类型**: 数据一致性  
**状态**: 未修复  
**文件位置**: `systems/fishingSystem.ts:L166-184`

**问题描述**:  
直接修改 `newGrid[r][c]` 的属性而不是创建新对象。

**代码片段**:
```typescript
newGrid[r][c].fishingData = { ...fd, isFishing: false };
newGrid[r][c].productReady = true;
```

**建议修复**:  
始终创建新对象：
```typescript
newGrid[r][c] = {
    ...newGrid[r][c],
    fishingData: { ...fd, isFishing: false },
    productReady: true
};
```

---

## 2. 竞态条件 (Race Conditions)

### RACE-001: 工人分配容量检查
**严重程度**: 严重  
**类型**: 数据一致性  
**状态**: 未修复  
**文件位置**: `systems/workers/workerManager.ts:L380-447`

**问题描述**:  
`assignWorkerToCell` 函数在分配工人时，虽然检查了容量，但存在竞态条件，可能超过建筑容量上限。

**代码片段**:
```typescript
const currentCount = Object.values(workerMap).filter(
    cid => cid === cellId
).length;

if (currentCount >= maxCapacity) {
    return { success: false, message: "建筑已满" };
}

// 竞态条件：此时另一个工人可能被分配
workerMap[workerId] = cellId;
```

**建议修复**:  
使用原子操作或队列机制。

---

### RACE-002: 资源扣除与库存检查
**严重程度**: 中等  
**类型**: 数据一致性  
**状态**: 未修复  

**问题描述**:  
库存检查和资源扣除不是原子操作，可能导致超售。

**代码片段**:
```typescript
if (resources.inventory[item] >= count) {
    // 竞态条件：此时库存可能被其他操作修改
    resources.inventory[item] -= count;
}
```

**建议修复**:  
使用事务或乐观锁机制。

---

## 3. 数据流问题 (Data Flow Issues)

### FLOW-001: 库存和存储使用量不同步
**严重程度**: 严重  
**类型**: 数据一致性  
**状态**: 未修复  
**文件位置**: `systems/actions/utils.ts`

**问题描述**:  
`addToInventory` 和 `consumeFromInventory` 更新 `storageUsed`，但直接修改 `inventory` 时不会更新。

**代码片段**:
```typescript
// 正确：会更新 storageUsed
const result = addToInventory(resources, item, count);

// 错误：不会更新 storageUsed
resources.inventory[item] = (resources.inventory[item] || 0) + count;
```

**影响**:  
- 存储使用量显示不准确
- 可能导致超出存储上限

**建议修复**:  
1. 封装所有库存操作
2. 使用 getter/setter 自动同步
3. 添加数据验证

---

### FLOW-002: 工人状态多源修改
**严重程度**: 中等  
**类型**: 数据一致性  
**状态**: 未修复  
**文件位置**: `systems/workers/workerSimulation.ts`

**问题描述**:  
工人体力、心情等状态在多个地方被修改，可能产生竞态条件。

**修改来源**:
- 每日模拟
- 工作消耗
- 事件影响
- 玩家交互

**建议修复**:  
统一状态修改入口，使用单一职责原则。

---

### FLOW-003: 合并建筑后从属建筑状态未清理
**严重程度**: 中等  
**类型**: 数据一致性  
**状态**: 未修复  
**文件位置**: `systems/simulation/growthSystem.ts:L540-553`

**问题描述**:  
拆除合并建筑时，从属建筑被清空但可能残留引用。

**建议修复**:  
确保完全清理所有引用。

---

## 4. 状态同步问题 (State Synchronization)

### SYNC-001: Grid与Resources状态不同步
**严重程度**: 中等  
**类型**: 数据一致性  
**状态**: 未修复  

**问题描述**:  
某些操作只更新 grid 或只更新 resources，导致状态不一致。

**示例**:  
建筑拆除时更新 grid，但未返还资源到 resources。

---

### SYNC-002: UI状态与GameState不同步
**严重程度**: 中等  
**类型**: 用户体验  
**状态**: 未修复  

**问题描述**:  
某些UI组件使用本地状态，可能与全局 GameState 不同步。

**建议修复**:  
使用单一数据源，或添加同步机制。

---

### SYNC-003: 季节切换时统计重置
**严重程度**: 轻微  
**类型**: 数据一致性  
**状态**: 未修复  
**文件位置**: `hooks/useGameLoop.ts:L237-253`

**问题描述**:  
季节切换时 `currentStats` 重置，但 `season` 字段被赋值为枚举值而非数字。

**代码片段**:
```typescript
currentStats = {
    season: environmentState.currentSeason as unknown as number,
    // ...
};
```

---

## 5. 模块间依赖问题 (Module Dependencies)

### DEPS-001: 循环依赖风险
**严重程度**: 中等  
**类型**: 架构问题  
**状态**: 未修复  

**问题描述**:  
systems 目录下多个文件相互导入，可能存在循环依赖风险。

**建议修复**:  
1. 提取公共接口到 types 目录
2. 使用依赖注入
3. 重构为事件驱动架构

---

### DEPS-002: 工具函数重复定义
**严重程度**: 轻微  
**类型**: 代码质量  
**状态**: 未修复  

**问题描述**:  
相似的工具函数在多个文件中重复定义。

**建议修复**:  
提取到公共 utils 文件。

---

## 6. 存档兼容性问题 (Save Compatibility)

### SAVE-001: 可选字段缺失导致错误
**严重程度**: 中等  
**类型**: 兼容性  
**状态**: 未修复  

**问题描述**:  
`fishingData` 和 `aquacultureData` 是可选字段，旧存档可能缺少这些字段。

**建议修复**:  
添加默认值和迁移逻辑：
```typescript
const fishingData = cell.fishingData || initializeFishingHut();
```

---

### SAVE-002: 版本号缺失
**严重程度**: 中等  
**类型**: 兼容性  
**状态**: 未修复  

**问题描述**:  
存档数据没有版本号，无法判断是否需要迁移。

**建议修复**:  
添加 `saveVersion` 字段。

---

## 问题统计

| 类别 | 严重 | 中等 | 轻微 | 总计 |
|------|------|------|------|------|
| 深拷贝问题 | 1 | 1 | 0 | 2 |
| 竞态条件 | 1 | 1 | 0 | 2 |
| 数据流问题 | 1 | 2 | 0 | 3 |
| 状态同步 | 0 | 2 | 1 | 3 |
| 模块依赖 | 0 | 1 | 1 | 2 |
| 存档兼容性 | 0 | 2 | 0 | 2 |
| **总计** | **3** | **9** | **2** | **14** |

---

## 修复优先级

### P0 - 立即修复
1. COPY-001: 网格状态浅拷贝（已修复）
2. RACE-001: 工人分配容量检查
3. FLOW-001: 库存和存储使用量不同步

### P1 - 尽快修复
- 所有标记为"严重"或"中等"严重程度的问题

### P2 - 计划修复
- 存档兼容性问题
- 模块依赖重构

### P3 - 可选修复
- 轻微问题
- 代码质量改进
