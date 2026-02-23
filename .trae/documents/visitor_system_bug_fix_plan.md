# 游客系统 Bug 修复计划

## 问题描述
`SidebarConsumerBuilding.tsx:186` 出现错误：
```
Uncaught TypeError: Cannot read properties of undefined (reading 'buildingStorages')
```

虽然已经在 `useGameInit.ts` 中添加了 `buildingStorages` 初始值，但错误仍然存在。需要深入检查游客系统的相关代码。

## 检查目标
1. 检查 `SidebarConsumerBuilding.tsx` 第 186 行的代码上下文
2. 检查 `buildingStorages` 的类型定义是否完整
3. 检查游客系统的其他相关组件和 hook
4. 检查是否有其他缺失的初始状态字段

## 检查步骤

### 步骤 1: 检查 SidebarConsumerBuilding.tsx
- 读取第 180-200 行的代码
- 了解 `state.buildingStorages` 的使用方式
- 检查是否有可选链操作符使用不当

### 步骤 2: 检查 BuildingStorageState 类型定义
- 在 `type/visitor.ts` 中检查类型定义
- 确认 `buildingStorages` 的完整结构

### 步骤 3: 检查 useGameInit.ts 的初始状态
- 确认 `buildingStorages` 是否正确添加到 `getInitialState`
- 检查是否有其他游客相关字段缺失

### 步骤 4: 检查 hydrateGame 函数
- 检查加载存档时是否正确恢复 `buildingStorages`

### 步骤 5: 检查其他游客系统组件
- 检查 `VisitorManagement.tsx`
- 检查 `useVisitorSystem.ts`（如果存在）
- 检查其他相关 hook

## 可能的修复方案

### 方案 A: 添加防御性代码
在 `SidebarConsumerBuilding.tsx` 中添加可选链操作符：
```typescript
const storage = useMemo(() => {
    return state.buildingStorages?.storages?.find(s => s.buildingId === cell.id);
}, [state.buildingStorages, cell.id]);
```

### 方案 B: 修复初始状态
确保 `buildingStorages` 在 `getInitialState` 中正确初始化

### 方案 C: 修复 hydrateGame
确保加载存档时正确处理 `buildingStorages`

## 执行计划
1. 先读取相关代码文件进行诊断
2. 根据诊断结果选择修复方案
3. 实施修复
4. 验证修复结果