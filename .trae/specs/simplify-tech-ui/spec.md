# 科技系统优化Spec

## Why

当前科技系统存在以下问题：
1. 布局冗余 - 左侧导航和顶部时代标签功能重叠
2. UI样式粗糙 - 不像游戏风格也不像Excel风格
3. 系统不完整 - 研究点获取途径、科技建筑、与游戏结合都不清晰

## What Changes

### 布局简化
- **移除左侧分类导航** - 只保留中间的文明风格科技树
- **移除顶部时代标签** - 改为更直观的时代分组显示
- **改为双栏布局** - 左侧科技树 + 右侧详情面板

### UI美化
- **节点卡片** - 参考游戏风格，使用圆角边框、渐变背景、图标
- **连线样式** - 改为更美观的曲线或直线，带箭头
- **状态颜色** - 统一配色方案（已解锁绿色、研究中黄色、可研究蓝色、锁定灰色）
- **响应式** - 适配不同屏幕尺寸

### 系统完善
- **研究点获取** - 每日自动产出 + 研究所建筑加成
- **科技建筑** - 研究所/图书馆/实验室产出研究点
- **研究加速** - 分配研究员到研究建筑加速研究
- **效果应用** - 解锁建筑、配方、机制、全局加成

## Impact

- Affected specs: 科技系统、建筑系统、资源系统
- Affected code:
  - UI: `components/screens/TechTreeView.tsx`, `components/screens/tech/*`
  - Systems: `systems/researchSystem.ts`, `systems/techEffects.ts`
  - Data: `data/techData.ts`, `data/buildings.ts`

## ADDED Requirements

### Requirement: 简化布局设计

The system SHALL provide a simplified two-column layout:

#### 双栏结构
```
┌─────────────────────────────────────────────────────────────┐
│  科技树                                    [研究点数: 100]  │
├─────────────────────────────────────┬───────────────────────┤
│                                     │                       │
│         科技树网格区域               │     详情面板          │
│    (可拖拽缩放)                     │   - 名称描述         │
│                                     │   - 解锁效果         │
│    [畜牧业] ──────→ [高级畜牧]       │   - 研究成本         │
│       │                              │   - [开始研究]       │
│    [基础建设] ──────→ [物流]        │                       │
│                                     │                       │
└─────────────────────────────────────┴───────────────────────┘
```

### Requirement: 游戏风格UI设计

The system SHALL provide game-style UI components:

#### 节点卡片样式
```
┌────────────────────────┐
│  🐄 畜牧业            │  ← 图标 + 名称
│  ✓ 已解锁            │  ← 状态标签
│  3天                 │  ← 研究时长
│  💡 20点             │  ← 研究点消耗
└────────────────────────┘

- 圆角: 12px
- 边框: 2px solid [状态颜色]
- 背景: 渐变或状态色淡底
- 悬停: 阴影 + 缩放 1.02
```

#### 连线样式
- 直线或贝塞尔曲线
- 箭头指示方向
- 颜色根据状态变化（已解锁绿色、锁定灰色）
- 虚线表示锁定状态

### Requirement: 研究点系统

The system SHALL implement a complete research points system:

#### 研究点获取
- **基础产出**: 5点/天
- **人口加成**: 每10人口 +1点/天
- **研究所建筑**: 每个 +5点/天
- **研究员加成**: 每个研究员 +2点/天

#### 科技建筑（需解锁）
| 建筑 | 研究点产出 | 解锁条件 |
|------|-----------|----------|
| 研究所 | +5/天 | 基础建设科技 |
| 图书馆 | +8/天 | 高级物流科技 |
| 实验室 | +12/天 | 高等教育科技 |

#### 研究加速
- 分配员工到研究所建筑
- 每个研究员增加10%研究速度
- 多个研究员可叠加

### Requirement: 科技效果应用

The system SHALL apply tech effects correctly:

#### 效果类型
- **UNLOCK_BUILDING**: 解锁建筑，可建造
- **UNLOCK_RECIPE**: 解锁配方，可制作
- **UNLOCK_MECHANIC**: 解锁游戏机制
- **GLOBAL_BONUS**: 全局属性加成
- **CATEGORY_BONUS**: 分类属性加成

#### 效果触发
- 研究完成时立即应用
- 在日志中显示效果
- 建筑菜单显示"由XX科技解锁"

## MODIFIED Requirements

### Requirement: 科技树布局

The tech tree layout SHALL be simplified:

- **移除**: 左侧分类导航
- **移除**: 顶部时代标签
- **保留**: 中间科技树网格（带拖拽缩放）
- **保留**: 右侧详情面板

### Requirement: 科技数据

The tech data SHALL be simplified:

- 移除era字段，改为隐式时代（通过位置推断）
- 移除position字段，改为自动布局
- 保留: id, name, description, category, cost, prerequisites, effects

## REMOVED Requirements

### Requirement: 时代分类
**Reason**: 功能与左侧导航重叠，增加复杂度

### Requirement: 左侧分类导航
**Reason**: 科技树本身已按分类排列，导航多余
