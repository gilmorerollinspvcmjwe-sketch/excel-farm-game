# 文化系统设计Spec

## Why

当前游戏缺乏深度的文化养成玩法，玩家只能通过科技解锁一些被动效果。希望设计一套文化系统：
1. 玩家通过活动或建筑获得文化值
2. 文化值用于解锁政策
3. 政策影响区域内的数值加成
4. 增加游戏的策略深度和养成乐趣

## What Changes

### 新增文化值系统
- 文化值作为新的资源类型
- 通过特定建筑（如博物馆、剧院、文化广场）产出
- 用于解锁政策

### 新增政策系统
- 政策是主动生效的加成效果
- 需要消耗文化值解锁
- 可影响特定区域类型的功能数值
- 可随时切换

### 区域系统增强
- 区域可应用政策加成
- 政策效果实时计算
- UI显示区域的政策效果

### Impact

- Affected specs: 科技系统（解锁政策系统）、区域系统、资源系统
- Affected code:
  - `type/` - 新增文化、政策类型定义
  - `data/` - 新增政策配置数据
  - `systems/` - 新增文化系统、政策系统
  - `components/` - 新增政策UI组件

## ADDED Requirements

### Requirement: 文化值资源

The system SHALL provide a new resource type called "Culture Points":

#### 文化值获取
| 来源 | 产出 | 条件 |
|------|------|------|
| 博物馆 | 2点/天 | 需解锁政策系统 |
| 剧院 | 3点/天 | 需解锁政策系统 |
| 文化广场 | 5点/天 | 需解锁政策系统 |
| 节日活动 | 一次性 | 节日期间 |

#### 文化值存储
- 存储在资源状态中
- 无上限
- 不可交易

### Requirement: 政策系统

The system SHALL provide policy unlocks:

#### 政策类型
```
政策分类:
├── 农业政策
│   ├── 精耕细作: 农业区域产出+10%
│   ├── 农业补贴: 农民工作效率+15%
│   └── 轮作制度: 作物生长速度+10%
│
├── 工业政策
│   ├── 安全生产: 工业事故率-50%
│   ├── 技术革新: 工业产出+15%
│   └── 劳工保护: 工人满意度+10%
│
├── 商业政策
│   ├── 自由贸易: 交易税-20%
│   ├── 商业促销: 游客消费+15%
│   └── 诚信经营: 游客满意度+10%
│
├── 居住政策
│   ├── 城市规划: 人口上限+20%
│   ├── 住房补贴: 新员工入职速度+25%
│   └── 社区建设: 员工忠诚度+15%
│
└── 环境政策
    ├── 绿色生产: 环境指数+10%
    ├── 生态旅游: 游客满意度+15%
    └── 资源回收: 资源消耗-10%
```

#### 政策属性
| 属性 | 描述 |
|------|------|
| id | 唯一标识 |
| name | 名称 |
| description | 描述 |
| category | 分类 |
| cost | 文化值消耗 |
| effect | 效果数值 |
| targetZone | 目标区域类型 |
| unlockCondition | 解锁条件 |

### Requirement: 区域政策应用

The system SHALL allow policies to affect zones:

#### 区域类型
```
RESIDENTIAL - 居住区
COMMERCIAL - 商业区
INDUSTRIAL - 工业区
AGRICULTURAL - 农业区
CULTURAL - 文化区
```

#### 政策效果计算
```
最终数值 = 基础数值 × (1 + 政策加成总和)
```

#### 效果叠加
- 同类型政策不叠加（取最高）
- 不同类型政策可叠加

### Requirement: 政策UI界面

The system SHALL provide policy management UI:

#### 导航入口
- 在顶部导航栏"科技"按钮右侧新增"文化"按钮
- 显示当前文化值数量
- 点击进入政策管理页面

```
┌──────────────────────────────────────────────────────────────┐
│  🏠 首页  📦 建筑  👥 员工  🔬 科技  📚 文化  📊 数据       │
└──────────────────────────────────────────────────────────────┘
```

#### 功能
- 查看已解锁政策列表
- 查看可用政策
- 激活/停用政策
- 查看政策效果预览

#### 界面布局
```
┌─────────────────────────────────────────────┐
│  文化值: 150  (+5/天)                       │
├─────────────────────────────────────────────┤
│  [农业] [工业] [商业] [居住] [环境]         │
├─────────────────────────────────────────────┤
│                                             │
│  可用政策:                                  │
│  ┌─────────────────────────────────────┐   │
│  │ 🌾 精耕细作                    [解锁] │   │
│  │ 农业区域产出+10%  消耗: 50文化值    │   │
│  └─────────────────────────────────────┘   │
│                                             │
│  已激活政策:                                │
│  ┌─────────────────────────────────────┐   │
│  │ 🏭 安全生产          [停用] [🔧]     │   │
│  │ 工业事故率-50%  应用于: 工业区A     │   │
│  └─────────────────────────────────────┘   │
│                                             │
└─────────────────────────────────────────────┘
```

## MODIFIED Requirements

### Requirement: 科技系统扩展

The tech system SHALL support unlocking the policy system:

- 添加政策系统科技节点
- 解锁后开放文化建筑和政策功能
- 前置条件: 需要先解锁"文化"类别科技

### Requirement: 区域系统扩展

The zone system SHALL support policy effects:

- 区域数据中记录应用的政策
- 计算最终数值时包含政策加成
- UI显示政策效果

## REMOVED Requirements

### Requirement: 无

暂无需要移除的功能。

## Implementation Notes

### 数据结构

```typescript
// 文化值状态
interface CultureState {
  current: number;      // 当前文化值
  dailyIncome: number; // 每日产出
  totalEarned: number; // 累计获得
  totalSpent: number;  // 累计消耗
}

// 政策定义
interface Policy {
  id: string;
  name: string;
  description: string;
  category: PolicyCategory;
  cost: number;
  effect: PolicyEffect;
  targetZone: ZoneType;
  prerequisite?: string; // 前置政策ID
}

// 政策效果
interface PolicyEffect {
  stat: string;    // 受影响的属性
  value: number;  // 效果数值 (+0.1 = +10%)
  operation: 'multiply' | 'add'; // 乘法或加法
}

// 区域政策应用
interface ZonePolicy {
  zoneId: string;
  policyId: string;
  appliedAt: number; // 应用天数
}
```

### 函数设计

```typescript
// 文化系统
function calculateDailyCultureIncome(state: GameState): number
function addCulturePoints(amount: number, state: GameState): GameState

// 政策系统
function unlockPolicy(policyId: string, state: GameState): Result
function activatePolicy(policyId: string, zoneId: string, state: GameState): Result
function deactivatePolicy(policyId: string, zoneId: string, state: GameState): Result
function getZoneBonus(zoneId: string, stat: string, state: GameState): number

// UI
function PolicyManagementPanel: React.FC<{state: GameState}>
```
