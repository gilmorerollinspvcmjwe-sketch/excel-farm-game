# 养鱼系统技术文档

## 概述

养鱼系统是游戏中水产养殖的核心功能，玩家可以建造鱼塘、蟹笼等水产建筑，养殖鱼类和螃蟹来获取资源。

## 需求规格

### 1. 水产建筑

| 建筑 | 描述 |
|------|------|
| 鱼塘 (FISH_POND) | 养殖淡水鱼类 |
| 蟹笼 (CRAB_TANK) | 养殖螃蟹 |
| 鱼箱 (FISH_CAGE) | 海水鱼类养殖 |

### 2. 鱼类配置

| 鱼类 | 鱼苗 | 生长天数 | 收获数量 | 每日饲料 |
|------|------|----------|----------|----------|
| 草鱼 | 草鱼苗 | 5天 | 8条 | 1 |
| 鲈鱼 | 鲈鱼苗 | 6天 | 7条 | 1 |
| 螃蟹 | 蟹苗 | 7天 | 6只 | 1 |

### 3. 养殖流程

1. **建造建筑** → 2. **投放鱼苗** → 3. **投喂饲料** → 4. **收获成品**

### 4. 生长机制

- 鱼类需要每日投喂饲料才能生长
- 缺少饲料时生长暂停
- 达到生长天数后可收获

---

## 技术实现

### 核心类型定义

```typescript
// type/aquaculture.ts
interface AquacultureData {
  fishType: ItemType | null;     // 当前养殖的鱼类
  fishCount: number;              // 鱼苗数量
  growthDays: number;             // 已生长天数
  totalGrowthDays: number;        // 总生长天数
  feedDays: number;               // 已投喂天数
  isActive: boolean;              // 是否在养殖中
  readyToHarvest: boolean;        // 是否可收获
}

interface FishGrowthConfig {
  fryItem: ItemType;              // 鱼苗道具
  adultItem: ItemType;            // 成鱼道具
  growthDays: number;             // 生长所需天数
  harvestCount: number;           // 收获数量
  feedPerDay: number;             // 每日所需饲料
}
```

### 核心系统函数

#### 1. 初始化 - `systems/aquacultureSystem.ts`

```typescript
/**
 * 初始化水产养殖数据
 * @returns 初始养殖数据
 */
function initializeAquaculture(): AquacultureData

/**
 * 检查是否是水产建筑
 * @param cellType 建筑类型
 * @returns 是否是水产建筑
 */
function isAquacultureBuilding(cellType: string): boolean
```

#### 2. 生长配置 - `systems/aquacultureSystem.ts`

```typescript
/**
 * 获取鱼类生长配置
 * @param fishType 鱼类类型
 * @returns 生长配置
 */
function getFishGrowthConfig(fishType: ItemType): FishGrowthConfig | null

/**
 * 获取鱼类收获数量
 * @param fishType 鱼类类型
 * @returns 收获数量
 */
function getFishHarvestCount(fishType: ItemType): number

/**
 * 获取鱼类生长天数
 * @param fishType 鱼类类型
 * @returns 生长天数
 */
function getFishGrowthDays(fishType: ItemType): number
```

#### 3. 每日处理 - `systems/aquacultureSystem.ts`

```typescript
/**
 * 处理水产建筑每日逻辑
 * @param grid 网格数据
 * @param resources 资源状态
 * @returns 处理结果 { newGrid, logs, feedConsumed, feedToDeduct }
 */
function processAquacultureDaily(
  grid: CellData[][],
  resources?: ResourceState
): ProcessResult

/**
 * 投放鱼苗
 * @param cell 网格单元格
 * @param fishType 鱼类类型
 * @param count 数量
 * @returns 更新后的单元格
 */
function stockFish(cell: CellData, fishType: ItemType, count: number): CellData

/**
 * 收获水产
 * @param cell 网格单元格
 * @returns 收获结果 { newCell, harvestedItems }
 */
function harvestAquaculture(cell: CellData): HarvestResult
```

### 游戏循环集成

```typescript
// hooks/useGameLoop.ts 或 systems/simulation/dailyPhase.ts
function processAquaculture(grid: CellData[][], resources: ResourceState) {
  // 处理所有水产建筑的每日逻辑
  const result = processAquacultureDaily(grid, resources);
  
  // 扣除饲料
  if (result.feedToDeduct > 0) {
    resources.inventory[ItemType.FISH_FEED] -= result.feedToDeduct;
  }
  
  return result;
}
```

---

## 文件结构

```
systems/
├── aquacultureSystem.ts      # 水产养殖系统
└── fishingSystem.ts          # 钓鱼系统（相关）

type/
├── aquaculture.ts           # 水产类型定义
└── enums.ts                # 枚举定义

data/
├── items_aquaculture.ts     # 水产道具数据
└── items_food.ts           # 食品道具数据
```

---

## 数据配置

```typescript
// type/aquaculture.ts
export const FISH_GROWTH_CONFIGS: Record<string, FishGrowthConfig> = {
  GRASS_CARP: {
    fryItem: ItemType.GRASS_CARP_FRY,
    adultItem: ItemType.GRASS_CARP,
    growthDays: 5,
    harvestCount: 8,
    feedPerDay: 1
  },
  BASS: {
    fryItem: ItemType.BASS_FRY,
    adultItem: ItemType.BASS,
    growthDays: 6,
    harvestCount: 7,
    feedPerDay: 1
  },
  CRAB: {
    fryItem: ItemType.CRAB_FRY,
    adultItem: ItemType.CRAB,
    growthDays: 7,
    harvestCount: 6,
    feedPerDay: 1
  }
};
```

---

## API接口

### 主要函数

| 函数 | 文件 | 描述 |
|------|------|------|
| `initializeAquaculture` | aquacultureSystem.ts | 初始化养殖数据 |
| `isAquacultureBuilding` | aquacultureSystem.ts | 检查水产建筑 |
| `getFishGrowthConfig` | aquacultureSystem.ts | 获取生长配置 |
| `processAquacultureDaily` | aquacultureSystem.ts | 每日处理 |
| `stockFish` | aquacultureSystem.ts | 投放鱼苗 |
| `harvestAquaculture` | aquacultureSystem.ts | 收获水产 |

### 道具类型

| 道具 | 类型 |
|------|------|
| 草鱼苗 | GRASS_CARP_FRY |
| 草鱼 | GRASS_CARP |
| 鲈鱼苗 | BASS_FRY |
| 鲈鱼 | BASS |
| 蟹苗 | CRAB_FRY |
| 螃蟹 | CRAB |
| 鱼饲料 | FISH_FEED |
