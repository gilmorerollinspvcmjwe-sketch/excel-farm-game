# 科技树UI重构规格

## Why

当前科技功能通过顶部栏进行访问和操作，界面分散且缺乏整体感。本次重构需要将科技系统重构为树状展示结构，与员工管理和设施列表保持一致的视觉风格。科技的主要作用是解锁建筑和开启新功能，而不是数值加成。

## What Changes

### UI层面
- **树状展示结构**: 将科技从顶部栏移至侧边栏树状视图
- **分类层级结构**: 6大科技类别作为一级节点，具体科技作为二级节点
- **展开/折叠功能**: 支持分类的展开和折叠，便于浏览
- **详情面板**: 右侧显示选中科技的详细信息
- **顶部入口**: 科技入口放在顶部 Ribbon 中，不在底部 SheetTabs

### 功能层面
- **解锁建筑**: 科技解锁后，相应建筑在建造菜单中可用
- **解锁机制**: 科技解锁后，开启新的游戏功能
- **数值加成**: 暂不实现，后续根据需要添加

## Impact

- Affected specs: 科技系统UI、建筑系统
- Affected code: 
  - UI: `components/ui/Ribbon.tsx`, `components/screens/`, `App.tsx`
  - Systems: `systems/buildingSystem.ts`

## ADDED Requirements

### Requirement: 科技树侧边栏组件

The system SHALL provide a tree-view sidebar for tech navigation:

#### UI Structure
- **左侧边栏**: 树状科技分类和列表（类似员工目录）
- **中间区域**: 科技列表（简化版，显示当前分类的科技）
- **右侧面板**: 科技详情（类似设施详情面板）

#### Category Tree Structure
```
📁 基础农业 (已解锁 2/6)
  ├─ 畜牧业 [已解锁] ✓
  ├─ 高级畜牧 [可解锁] → 解锁畜棚
  ├─ 水产养殖 [锁定] 🔒 需要: 高级畜牧
  ├─ 作物改良 [已解锁] ✓
  ├─ 温室技术 [锁定] 🔒 需要: 作物改良
  └─ 基因优化 [锁定] 🔒 需要: 温室技术
📁 工业生产 (已解锁 0/4)
📁 基础建设 (已解锁 1/5)
📁 商业贸易 (已解锁 0/5)
📁 社会文化 (已解锁 0/5)
📁 探索冒险 (已解锁 0/5)
```

#### Visual States
- **已解锁**: 绿色指示器，显示完整信息
- **可解锁**: 蓝色指示器，高亮显示，显示解锁成本
- **锁定**: 灰色指示器，显示锁定原因（前置科技）

### Requirement: 科技详情面板

The system SHALL provide a detail panel for selected tech:

#### Panel Layout
- **头部**: 科技名称、图标、状态标签（已解锁/可解锁/锁定）
- **描述区**: 科技描述文本
- **效果预览区**: 
  - 解锁建筑：显示建筑图标和名称
  - 解锁机制：显示机制说明
- **成本区**: 显示所有成本（金币、木材、研究点数、特殊材料）
- **前置要求区**: 显示前置科技（带链接，可点击跳转）
- **操作区**: 
  - 可解锁时：显示"解锁"按钮
  - 锁定时：显示锁定原因
  - 已解锁时：显示"已解锁"标签

### Requirement: 科技效果系统（仅解锁功能）

The system SHALL support tech unlock effects only:

#### Building System Integration
- **UNLOCK_BUILDING** 效果：
  - 在 `BUILDINGS` 数据中标记 `requiredTech`
  - 在建造菜单中检查 `unlockedTechs`
  - 未解锁建筑显示为灰色，提示所需科技

#### Mechanic Unlock
- **UNLOCK_MECHANIC** 效果：
  - 解锁新的游戏机制
  - 记录到 `unlockedMechanics` 状态

#### Note on Numerical Bonuses
- 数值加成（如生产效率+20%）暂不实现
- 科技效果仅包括解锁建筑和机制
- 数值加成可在后续版本中根据需要添加

### Requirement: 渐进式展示

The system SHALL progressively reveal tech content:

#### Progressive Display Rules
- **已解锁科技**: 完全可见，显示所有信息，可点击查看详情
- **可解锁科技**: 可见，显示名称、成本、效果预览，高亮提示
- **下一级科技**: 显示名称但模糊描述，显示前置要求
- **深层科技**: 显示为"???"，仅显示类别图标

#### Real-time Status Update
- 科技状态实时更新（当满足条件时自动变为可解锁）
- 可解锁科技显示通知提示

### Requirement: 导航集成（顶部入口）

The system SHALL integrate with main navigation via Ribbon:

#### Navigation Changes
- **顶部 Ribbon 添加科技按钮**: 点击后打开科技树视图
- **底部 SheetTabs 不显示科技标签**: 保持原有标签不变
- 科技按钮使用 Lightbulb 图标
- 显示可解锁科技数量徽章

#### View Switching
- 科技树视图作为独立页面（类似设施管理）
- 支持从科技详情跳转到相关建筑或功能

## MODIFIED Requirements

### Requirement: 顶部栏 Ribbon 修改

The existing Ribbon component SHALL add tech button:

**Changes**:
- 在 Ribbon 中添加"科技"按钮（使用 Lightbulb 图标）
- 点击后打开科技树视图
- 显示可解锁科技数量徽章

### Requirement: 底部 SheetTabs 保持

The existing SheetTabs component SHALL NOT add tech tab:

**Changes**:
- 保持原有标签不变（DASHBOARD, MAP, EXCHANGE, LOGISTICS, VISITOR, EXPLORATION, SMITHY, COMMUNITY）
- 不添加 TECH 标签

### Requirement: 建筑系统集成

The Building System SHALL support tech requirements:

**Changes**:
- 修改 `canBuildOnCell` 函数，检查 `requiredTech`
- 在建造菜单中显示科技要求
- 未解锁建筑显示为灰色并提示所需科技

## REMOVED Requirements

### Numerical Bonus Integration
**Reason**: 科技的主要作用是解锁建筑和开启功能，数值加成暂不实现
**Scope**: 以下系统集成暂不进行：
- 生产系统的数值加成（作物生长速度、产量等）
- 员工系统的数值加成（工作效率、培训速度等）
- 游客系统的数值加成（消费、吸引力等）
- RPG系统的数值加成（探险成功率、战斗能力等）

**Note**: 这些数值加成可在后续版本中根据需要添加，当前版本专注于解锁功能。
