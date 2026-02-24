# 游客系统技术文档

## 概述

游客系统是游戏中经济收入的重要组成部分，允许玩家接待游客、赚取收入、解锁员工等功能。

## 需求规格

### 1. 游客生成

| 功能 | 描述 |
|------|------|
| 自动生成 | 每日根据游客容量自动生成游客 |
| 稀有度 | R、SR、SSR、UR四个稀有度 |
| 属性 | 满意度、消费金额、停留天数、特殊偏好 |

### 2. 游客设施

| 建筑 | 容量 | 功能 |
|------|------|------|
| 旅馆L1 | 5人 | 基础住宿 |
| 旅馆L2 | 10人 | 中级住宿 |
| 旅馆L3 | 20人 | 高级住宿 |
| 餐厅 | +30%消费 | 餐饮服务 |

### 3. 游客消费

- 基础消费根据稀有度计算
- 餐厅、商店等消费加成
- 设施满意度影响消费意愿

### 4. 员工招募

- 游客停留≥2天且满意度≥80%可招募
- 招募概率基于满意度计算
- 招募消耗金币

### 5. 任务系统

- 游客发布任务
- 完成后获得奖励

---

## 技术实现

### 核心类型定义

```typescript
// type/visitor.ts
interface VisitorData {
  id: string;
  name: string;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  satisfaction: number;      // 0-100
  spending: number;          // 每日消费
  stayDays: number;          // 停留天数
  preferences: string[];     // 偏好设施
  traits: string[];          // 特质
}

// 游客经济状态
interface VisitorEconomyState {
  totalRevenue: number;     // 累计收入
  totalExpenses: number;    // 累计支出
  totalProfit: number;      // 净利润
  taxCollected: number;     // 税收
  totalVisitors: number;    // 总游客数
}
```

### 核心系统函数

#### 1. 游客生成 - `systems/visitor/visitorGenerator.ts`

```typescript
/**
 * 生成每日游客
 * @param state 游戏状态
 * @returns 新增游客数组
 */
function generateDailyVisitors(state: GameState): VisitorData[]

/**
 * 计算游客基础属性
 * @param rarity 稀有度
 * @returns 游客属性
 */
function calculateVisitorStats(rarity: RarityType): VisitorStats
```

#### 2. 游客经济 - `systems/visitor/visitorEconomy.ts`

```typescript
/**
 * 处理每日游客消费
 * @param state 游戏状态
 * @returns 更新后的状态
 */
function processVisitorSpending(state: GameState): GameState

/**
 * 计算游客消费金额
 * @param visitor 游客数据
 * @param state 游戏状态
 * @returns 消费金额
 */
function calculateVisitorSpending(visitor: VisitorData, state: GameState): number
```

#### 3. 游客招募 - `systems/visitor/recruitmentGenerator.ts`

```typescript
/**
 * 检查游客是否可招募
 * @param visitor 游客数据
 * @param state 游戏状态
 * @returns 是否可招募
 */
function checkRecruitmentEligibility(visitor: VisitorData, state: GameState): boolean

/**
 * 尝试招募游客
 * @param visitorId 游客ID
 * @param state 游戏状态
 * @returns 招募结果
 */
function recruitVisitor(visitorId: string, state: GameState): RecruitmentResult
```

#### 4. 游客任务 - `systems/visitor/visitorQuests.ts`

```typescript
/**
 * 为游客生成任务
 * @param visitor 游客数据
 * @param state 游戏状态
 * @returns 任务数组
 */
function generateVisitorQuests(visitor: VisitorData, state: GameState): QuestInstance[]

/**
 * 完成任务
 * @param questId 任务ID
 * @param state 游戏状态
 * @returns 奖励
 */
function completeVisitorQuest(questId: string, state: GameState): QuestReward
```

### 游戏循环集成

```typescript
// hooks/useGameLoop.ts
// 每日循环中处理游客
function processDailyVisitorCycle(state: GameState): GameState {
  // 1. 生成新游客
  state = generateDailyVisitors(state);
  
  // 2. 处理游客消费
  state = processVisitorSpending(state);
  
  // 3. 更新游客满意度
  state = updateVisitorSatisfaction(state);
  
  // 4. 检查游客离开
  state = processVisitorDeparture(state);
  
  return state;
}
```

---

## 文件结构

```
systems/visitor/
├── visitorGenerator.ts      # 游客生成
├── visitorEconomy.ts       # 游客经济
├── recruitmentGenerator.ts  # 员工招募
├── visitorQuests.ts        # 游客任务
├── visitorStatistics.ts    # 统计分析
└── __tests__/             # 测试文件
```

---

## API接口

### React Hooks

| Hook | 用途 |
|------|------|
| `useVisitorManagement` | 游客管理主逻辑 |
| `useVisitorList` | 游客列表UI |
| `useVisitorStatistics` | 统计数据 |

### 主要函数

| 函数 | 文件 | 描述 |
|------|------|------|
| `generateDailyVisitors` | visitorGenerator.ts | 生成游客 |
| `processVisitorSpending` | visitorEconomy.ts | 处理消费 |
| `recruitVisitor` | recruitmentGenerator.ts | 招募游客 |
| `generateVisitorQuests` | visitorQuests.ts | 生成任务 |
