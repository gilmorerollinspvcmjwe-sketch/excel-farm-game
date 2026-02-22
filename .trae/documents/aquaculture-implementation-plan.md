
# Excel Farm - 养鱼系统实现计划

## 一、任务清单

### 阶段1：类型定义扩展
- [ ] 1.1 扩展 `type/enums.ts` 中的 `ItemType` 枚举，添加新物品类型
- [ ] 1.2 扩展 `type/enums.ts` 中的 `CellType` 枚举，添加新建筑类型
- [ ] 1.3 创建 `type/aquaculture.ts` 文件，定义养鱼系统类型
- [ ] 1.4 更新 `type/buildings.ts` 中的 `CellData` 接口，添加 `aquacultureData` 字段

### 阶段2：数据配置
- [ ] 2.1 创建 `data/items_aquaculture.ts` 文件，添加鱼苗、鱼饲料、蟹饵等物品
- [ ] 2.2 更新 `data/items.ts`，导出新的水产物品
- [ ] 2.3 更新 `data/gameData.ts`，添加新建筑配置

### 阶段3：系统逻辑实现
- [ ] 3.1 创建 `systems/aquacultureSystem.ts` 文件，实现养鱼核心逻辑
- [ ] 3.2 更新 `systems/fishingSystem.ts`，集成新捕鱼建筑（蟹笼、渔网、延绳钓）

### 阶段4：集成与测试
- [ ] 4.1 验证所有类型定义正确
- [ ] 4.2 运行 TypeScript 编译检查
- [ ] 4.3 确保向后兼容性

---

## 二、详细实现步骤

### 2.1 扩展 ItemType 枚举

在 `type/enums.ts` 的 `ItemType` 对象中添加：

```typescript
// --- AQUACULTURE ITEMS ---
GRASS_CARP_FRY: 'GRASS_CARP_FRY',
BASS_FRY: 'BASS_FRY',
CRAB_FRY: 'CRAB_FRY',
FISH_FEED: 'FISH_FEED',
CRAB_BAIT: 'CRAB_BAIT',
```

### 2.2 扩展 CellType 枚举

在 `type/enums.ts` 的 `CellType` 对象中添加：

```typescript
// --- AQUACULTURE BUILDINGS ---
CRAB_TRAP: 'CRAB_TRAP',
FISHING_NET: 'FISHING_NET',
LONGLINE: 'LONGLINE',
FISH_POND: 'FISH_POND',
FISH_CAGE: 'FISH_CAGE',
CRAB_TANK: 'CRAB_TANK',
```

### 2.3 创建养鱼系统类型定义

创建 `type/aquaculture.ts`：

```typescript
import { ItemType } from './enums';

export interface AquacultureData {
  fishType: ItemType | null;
  fishCount: number;
  growthDays: number;
  totalGrowthDays: number;
  feedDays: number;
  isActive: boolean;
  readyToHarvest: boolean;
}

export interface FishGrowthConfig {
  fryItem: ItemType;
  adultItem: ItemType;
  growthDays: number;
  harvestCount: number;
  feedPerDay: number;
}

export const FISH_GROWTH_CONFIGS: Record<string, FishGrowthConfig> = {
  GRASS_CARP: {
    fryItem: ItemType.GRASS_CARP_FRY,
    adultItem: ItemType.GRASS_CARP,
    growthDays: 6,
    harvestCount: 8,
    feedPerDay: 1
  },
  BASS: {
    fryItem: ItemType.BASS_FRY,
    adultItem: ItemType.BASS,
    growthDays: 7,
    harvestCount: 6,
    feedPerDay: 1
  },
  CRAB: {
    fryItem: ItemType.CRAB_FRY,
    adultItem: ItemType.CRAB,
    growthDays: 9,
    harvestCount: 5,
    feedPerDay: 1
  }
};
```

### 2.4 更新 CellData 接口

在 `type/buildings.ts` 的 `CellData` 接口中添加：

```typescript
import { AquacultureData } from './aquaculture';

// 在 CellData 接口中添加
aquacultureData?: AquacultureData;
```

### 2.5 创建水产物品数据

创建 `data/items_aquaculture.ts`：

```typescript
import { ItemDef, ItemType, ItemCategory, FoodTag } from '../type';

export const AQUACULTURE_ITEMS: Record<string, ItemDef> = {
  // 鱼苗
  [ItemType.GRASS_CARP_FRY]: {
    type: ItemType.GRASS_CARP_FRY,
    name: '草鱼苗',
    category: ItemCategory.ANIMAL,
    description: '幼小的草鱼苗种，用于鱼塘养殖。',
    buyPrice: 50,
    sellPrice: 10,
    iconName: 'Fish',
  },
  [ItemType.BASS_FRY]: {
    type: ItemType.BASS_FRY,
    name: '鲈鱼苗',
    category: ItemCategory.ANIMAL,
    description: '幼小的鲈鱼苗种，用于网箱养殖。',
    buyPrice: 80,
    sellPrice: 20,
    iconName: 'Fish',
  },
  [ItemType.CRAB_FRY]: {
    type: ItemType.CRAB_FRY,
    name: '蟹苗',
    category: ItemCategory.ANIMAL,
    description: '幼小的蟹苗，用于蟹池养殖。',
    buyPrice: 100,
    sellPrice: 25,
    iconName: 'Bug',
  },
  // 鱼饲料
  [ItemType.FISH_FEED]: {
    type: ItemType.FISH_FEED,
    name: '鱼饲料',
    category: ItemCategory.PRODUCT,
    description: '用于养鱼的专用饲料。',
    buyPrice: 10,
    sellPrice: 3,
    iconName: 'Package',
  },
  // 蟹饵
  [ItemType.CRAB_BAIT]: {
    type: ItemType.CRAB_BAIT,
    name: '蟹饵',
    category: ItemCategory.BAIT,
    description: '螃蟹最爱的诱饵，专门用于蟹笼。',
    buyPrice: 20,
    sellPrice: 5,
    iconName: 'Bug',
    baitConfig: {
      duration: 3,
      catchRates: {
        [ItemType.CRAB]: 0.5,
        [ItemType.GRASS_CARP]: 0.2,
        'JUNK': 0.3
      }
    }
  },
};
```

### 2.6 更新 items.ts

在 `data/items.ts` 中导入并导出新的水产物品：

```typescript
import { AQUACULTURE_ITEMS } from './items_aquaculture';

export const ITEMS: Record<string, ItemDef> = {
    ...BASE_ITEMS,
    ...AGRI_ITEMS,
    ...SEED_ITEMS,
    ...ANIMAL_ITEMS,
    ...FOOD_ITEMS,
    ...AQUACULTURE_ITEMS  // 添加这一行
};
```

### 2.7 添加新建筑配置

在 `data/gameData.ts` 的 `BUILDINGS` 对象中添加：

```typescript
// --- AQUACULTURE BUILDINGS ---
[CellType.CRAB_TRAP]: {
  type: CellType.CRAB_TRAP,
  name: '蟹笼',
  category: BuildingCategory.FOOD,
  cost: { gold: 200, wood: 50 },
  maintenanceCost: 5,
  description: '专门用于捕捉螃蟹的陷阱。',
  effectDescription: '投放诱饵，专门捕捉螃蟹，有更高概率捕获螃蟹。',
  allowedTerrains: [TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 1,
  buildTime: 2,
  iconName: 'Anchor',
  transportLoad: 8
},
[CellType.FISHING_NET]: {
  type: CellType.FISHING_NET,
  name: '渔网',
  category: BuildingCategory.FOOD,
  cost: { gold: 300, wood: 100, stone: 30 },
  maintenanceCost: 8,
  description: '大型渔网，一次可捕获多条鱼。',
  effectDescription: '使用渔网，有更高的捕获量和效率。',
  allowedTerrains: [TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 2,
  buildTime: 3,
  iconName: 'Fish',
  transportLoad: 20
},
[CellType.LONGLINE]: {
  type: CellType.LONGLINE,
  name: '延绳钓',
  category: BuildingCategory.FOOD,
  cost: { gold: 400, wood: 120 },
  maintenanceCost: 10,
  description: '专业垂钓设备，可捕获大型鱼类。',
  effectDescription: '专门捕获鲈鱼等大型鱼类的专业设备。',
  allowedTerrains: [TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 1,
  buildTime: 4,
  iconName: 'Fish',
  transportLoad: 15
},
[CellType.FISH_POND]: {
  type: CellType.FISH_POND,
  name: '鱼塘',
  category: BuildingCategory.FOOD,
  cost: { gold: 500, wood: 200, stone: 100 },
  maintenanceCost: 10,
  description: '人工挖掘的鱼塘，用于养殖淡水鱼。',
  effectDescription: '养殖草鱼，可定期收获，提供稳定的鱼类供应。',
  forbiddenTerrains: [TerrainType.MOUNTAIN, TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 1,
  buildTime: 3,
  iconName: 'Droplets',
  transportLoad: 25
},
[CellType.FISH_CAGE]: {
  type: CellType.FISH_CAGE,
  name: '网箱',
  category: BuildingCategory.FOOD,
  cost: { gold: 700, wood: 250 },
  maintenanceCost: 10,
  description: '浮动网箱，在天然水域养殖鲈鱼。',
  effectDescription: '养殖鲈鱼，生长速度快，品质高。',
  allowedTerrains: [TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 1,
  buildTime: 3,
  iconName: 'Droplets',
  transportLoad: 20
},
[CellType.CRAB_TANK]: {
  type: CellType.CRAB_TANK,
  name: '蟹池',
  category: BuildingCategory.FOOD,
  cost: { gold: 800, wood: 300, stone: 150 },
  maintenanceCost: 12,
  description: '专门养殖螃蟹的水池。',
  effectDescription: '养殖螃蟹，高价值水产。',
  forbiddenTerrains: [TerrainType.MOUNTAIN],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 1,
  buildTime: 4,
  iconName: 'Droplets',
  transportLoad: 15
},
```

### 2.8 创建养鱼系统核心逻辑

创建 `systems/aquacultureSystem.ts`：

```typescript
import { CellData } from '../type/buildings';
import { ItemType } from '../type/enums';
import { AquacultureData, FISH_GROWTH_CONFIGS, FishGrowthConfig } from '../type/aquaculture';

export function initializeAquaculture(): AquacultureData {
  return {
    fishType: null,
    fishCount: 0,
    growthDays: 0,
    totalGrowthDays: 0,
    feedDays: 0,
    isActive: false,
    readyToHarvest: false
  };
}

export function isAquacultureBuilding(cellType: string): boolean {
  return ['FISH_POND', 'FISH_CAGE', 'CRAB_TANK'].includes(cellType);
}

export function getFishGrowthConfig(fishType: ItemType): FishGrowthConfig | null {
  for (const config of Object.values(FISH_GROWTH_CONFIGS)) {
    if (config.fryItem === fishType || config.adultItem === fishType) {
      return config;
    }
  }
  return null;
}

export function getFishHarvestCount(fishType: ItemType): number {
  const config = getFishGrowthConfig(fishType);
  return config?.harvestCount || 5;
}

export function getFishGrowthDays(fishType: ItemType): number {
  const config = getFishGrowthConfig(fishType);
  return config?.growthDays || 7;
}

export function processAquacultureDaily(
  grid: CellData[][]
): { newGrid: CellData[][]; logs: string[] } {
  const newGrid = grid.map(row => row.map(c => ({...c})));
  const logs: string[] = [];

  for (let r = 0; r < newGrid.length; r++) {
    for (let c = 0; c < newGrid[0].length; c++) {
      const cell = newGrid[r][c];
      
      if (!isAquacultureBuilding(cell.type)) continue;
      if (!cell.aquacultureData || !cell.aquacultureData.isActive) continue;

      const ad = cell.aquacultureData;

      // 1. 生长
      ad.growthDays++;

      // 2. 消耗饲料
      ad.feedDays++;

      // 3. 检查是否成熟
      if (ad.growthDays >= ad.totalGrowthDays && !ad.readyToHarvest) {
        ad.readyToHarvest = true;
        cell.productReady = true;
        logs.push(`【养鱼建筑】${cell.type} 中的鱼已成熟，可以收获！`);
      }

      newGrid[r][c].aquacultureData = { ...ad };
    }
  }

  return { newGrid, logs };
}

export function stockFish(
  cell: CellData,
  fishType: ItemType
): { success: boolean; newCell: CellData; message: string } {
  if (!isAquacultureBuilding(cell.type)) {
    return { success: false, newCell: cell, message: "只能在养鱼建筑投放鱼苗。" };
  }

  if (cell.aquacultureData?.isActive) {
    return { success: false, newCell: cell, message: "养鱼建筑已在使用中。" };
  }

  const config = getFishGrowthConfig(fishType);
  if (!config) {
    return { success: false, newCell: cell, message: "无效的鱼苗类型。" };
  }

  const newData: AquacultureData = {
    fishType: config.adultItem,
    fishCount: config.harvestCount,
    growthDays: 0,
    totalGrowthDays: config.growthDays,
    feedDays: 0,
    isActive: true,
    readyToHarvest: false
  };

  return {
    success: true,
    newCell: { ...cell, aquacultureData: newData },
    message: `投放了${fishType}！预计 ${config.growthDays} 天后可以收获。`
  };
}

export function harvestFish(
  cell: CellData
): { success: boolean; newCell: CellData; items: {item: ItemType, count: number}[]; message: string } {
  if (!cell.aquacultureData?.readyToHarvest) {
    return { success: false, newCell: cell, items: [], message: "鱼还没有成熟。" };
  }

  const ad = cell.aquacultureData;
  const fish = ad.fishType;
  const count = ad.fishCount;

  const newCell = {
    ...cell,
    productReady: false,
    aquacultureData: initializeAquaculture()
  };

  return {
    success: true,
    newCell,
    items: [{ item: fish!, count }],
    message: `收获了 ${count} 尾鱼！`
  };
}

export function canStockFish(cell: CellData, fishType: ItemType): boolean {
  if (!isAquacultureBuilding(cell.type)) return false;
  if (cell.aquacultureData?.isActive) return false;
  return getFishGrowthConfig(fishType) !== null;
}

export function canHarvestFish(cell: CellData): boolean {
  return cell.aquacultureData?.readyToHarvest || false;
}
```

### 2.9 更新钓鱼系统

在 `systems/fishingSystem.ts` 中添加对新捕鱼建筑的支持：

```typescript
// 添加判断是否为捕鱼建筑的函数
export function isFishingBuilding(cellType: string): boolean {
  return ['FISHING_HUT', 'CRAB_TRAP', 'FISHING_NET', 'LONGLINE'].includes(cellType);
}

// 更新 initializeFishingHut 函数，使其支持所有捕鱼建筑
export function initializeFishingHut(): FishingData {
  return {
    activeBait: null,
    catchTimer: 0,
    caughtItem: null,
    isFishing: false
  };
}

// 根据建筑类型获取默认捕获率
export function getDefaultCatchRates(cellType: string): Record<string, number> {
  switch (cellType) {
    case 'CRAB_TRAP':
      return {
        [ItemType.CRAB]: 0.3,
        [ItemType.GRASS_CARP]: 0.2,
        'JUNK': 0.5
      };
    case 'FISHING_NET':
      return {
        [ItemType.GRASS_CARP]: 0.4,
        [ItemType.BASS]: 0.2,
        'JUNK': 0.4
      };
    case 'LONGLINE':
      return {
        [ItemType.BASS]: 0.5,
        [ItemType.CRAB]: 0.1,
        'JUNK': 0.4
      };
    default: // FISHING_HUT
      return {
        [ItemType.GRASS_CARP]: 0.4,
        [ItemType.BASS]: 0.2,
        [ItemType.CRAB]: 0.1,
        'JUNK': 0.3
      };
  }
}
```

---

## 三、实施顺序

1. **首先**：扩展类型定义（enums.ts, aquaculture.ts, buildings.ts）
2. **其次**：添加数据配置（items_aquaculture.ts, gameData.ts）
3. **然后**：实现系统逻辑（aquacultureSystem.ts）
4. **最后**：更新钓鱼系统（fishingSystem.ts）
5. **验证**：运行 TypeScript 编译检查

---

## 四、向后兼容性

- 所有新类型都使用字符串类型兼容（`CellType = ... | string`）
- 新字段都是可选的（`aquacultureData?: ...`）
- 现有游戏存档可以正常加载，新功能需要新建建筑才能使用

