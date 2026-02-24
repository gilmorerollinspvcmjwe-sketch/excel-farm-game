# 科技系统技术文档

## 概述

科技系统是游戏的核心养成系统，玩家通过研究科技来解锁建筑、配方、机制和获得全局加成。

## 需求规格

### 1. 科技树结构

| 类别 | 描述 |
|------|------|
| 🌾 农业 | 畜牧业、作物改良、生态循环 |
| ⚙️ 工业 | 初级加工、冶金、精密制造、自动化 |
| 🏗️ 建设 | 基础建设、高级物流、城市规划、能源 |
| 💰 商业 | 市场交易、商业网络、金融、旅游 |
| 📚 文化 | 农耕文化、教育、娱乐、社会组织 |
| 🗺️ 探索 | 野外探索、地下城、远征、战斗 |

### 2. 研究机制

| 功能 | 描述 |
|------|------|
| 研究点数 | 用于解锁科技的主要资源 |
| 研究时间 | 每个科技有1-6天不等的研究时长 |
| 前置条件 | 需要先解锁前置科技 |
| 研究加速 | 可分配研究员加速研究 |

### 3. 研究点获取

- **基础产出**: 5点/天
- **人口加成**: 每10人口 +1点/天
- **研究所建筑**: 每个 +5点/天

### 4. 科技效果

| 效果类型 | 描述 |
|----------|------|
| UNLOCK_BUILDING | 解锁建筑，可建造 |
| UNLOCK_RECIPE | 解锁配方，可制作 |
| UNLOCK_MECHANIC | 解锁游戏机制 |
| GLOBAL_BONUS | 全局属性加成 |
| CATEGORY_BONUS | 分类属性加成 |

---

## 技术实现

### 核心类型定义

```typescript
// type/systems.ts
interface TechNode {
  id: string;
  name: string;
  description: string;
  category: TechCategory;
  era?: TechEra;
  cost: TechCost;
  prerequisites: string[];
  effects: TechEffect[];
  position?: { x: number; y: number };
  researchDuration: number;
  recommendedPriority?: number;
}

interface ResearchProgress {
  techId: string;
  startDay: number;
  duration: number;
  currentProgress: number;
  assignedResearchers: string[];
}

interface ResearchPointsState {
  current: number;
  dailyIncome: number;
  totalSpent: number;
  totalEarned: number;
}

interface GameState {
  unlockedTechs: string[];
  currentResearch: ResearchProgress | null;
  researchPoints: ResearchPointsState;
  techBonuses?: {
    global?: Record<string, number>;
    categories?: Record<string, Record<string, number>>;
  };
  unlockedMechanics?: string[];
}
```

### 核心系统函数

#### 1. 研究系统 - `systems/researchSystem.ts`

```typescript
/**
 * 开始研究科技
 * @param techId 科技ID
 * @param state 游戏状态
 * @returns 结果 { success, error?, newState? }
 */
function startResearch(techId: string, state: GameState): ResearchResult

/**
 * 取消研究
 * @param state 游戏状态
 * @returns 更新后的状态
 */
function cancelResearch(state: GameState): GameState

/**
 * 处理每日研究进度
 * @param state 游戏状态
 * @returns 更新后的状态
 */
function processDailyResearch(state: GameState): GameState

/**
 * 完成研究并应用效果
 * @param state 游戏状态
 * @returns 更新后的状态
 */
function completeResearch(state: GameState): GameState

/**
 * 分配研究员
 * @param workerId 员工ID
 * @param state 游戏状态
 * @returns 更新后的状态
 */
function assignResearcher(workerId: string, state: GameState): GameState

/**
 * 计算每日研究点数产出
 * @param state 游戏状态
 * @returns 每日产出
 */
function calculateDailyResearchPoints(state: GameState): number
```

#### 2. 科技效果 - `systems/techEffects.ts`

```typescript
/**
 * 应用科技效果
 * @param state 游戏状态
 * @param tech 科技节点
 * @returns 更新后的状态
 */
function applyTechEffects(state: GameState, tech: TechNode): GameState

/**
 * 获取科技效果描述
 * @param effect 科技效果
 * @returns 描述文本
 */
function getEffectDescription(effect: TechEffect): string

/**
 * 获取全局加成值
 * @param state 游戏状态
 * @param stat 属性名
 * @return 加成值
 */
function getGlobalBonus(state: GameState, stat: string): number
```

### 游戏循环集成

```typescript
// hooks/useGameLoop.ts
// 每日循环中处理研究
function dailyResearchProcessing(state: GameState): GameState {
  // 1. 添加每日研究点数
  state = addDailyResearchPoints(state);
  
  // 2. 处理研究进度
  state = processDailyResearch(state);
  
  return state;
}
```

---

## 文件结构

```
systems/
├── researchSystem.ts        # 研究进度系统
├── techEffects.ts         # 科技效果应用
├── techSystem.ts          # 科技检查函数
└── ...

data/
└── techData.ts            # 科技数据配置

components/screens/
├── TechTreeView.tsx       # 主视图
└── tech/
    ├── TechTreeGrid.tsx   # 科技树网格
    ├── TechNodeCard.tsx  # 节点卡片
    ├── TechConnection.tsx # 连线组件
    └── TechDetailPanel.tsx # 详情面板
```

---

## 数据配置

```typescript
// data/techData.ts
export const TECHS: Record<string, TechNode> = {
  'AGRICULTURE_1': {
    id: 'AGRICULTURE_1',
    name: '畜牧业',
    description: '掌握饲养动物的技术，解锁畜棚建筑。',
    category: 'AGRICULTURE',
    cost: { gold: 100, researchPoints: 20 },
    prerequisites: [],
    effects: [
      { type: 'UNLOCK_BUILDING', buildingId: 'BARN' }
    ],
    position: { x: 0, y: 0 },
    researchDuration: 1,
    recommendedPriority: 90
  },
  // ... 更多科技
};
```

---

## API接口

### React组件

| 组件 | 用途 |
|------|------|
| `TechTreeView` | 科技树主视图 |
| `TechTreeGrid` | 科技树网格 |
| `TechNodeCard` | 科技节点卡片 |
| `TechDetailPanel` | 详情面板 |

### 主要函数

| 函数 | 文件 | 描述 |
|------|------|------|
| `startResearch` | researchSystem.ts | 开始研究 |
| `cancelResearch` | researchSystem.ts | 取消研究 |
| `processDailyResearch` | researchSystem.ts | 每日研究处理 |
| `applyTechEffects` | techEffects.ts | 应用科技效果 |
| `getTech` | techData.ts | 获取科技 |
| `getAllTechs` | techData.ts | 获取所有科技 |
| `getTechConnections` | techData.ts | 获取科技依赖 |
