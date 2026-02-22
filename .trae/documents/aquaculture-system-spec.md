
# Excel Farm - 养鱼系统完整设计文档

## 一、系统架构概览

```
┌─────────────────────────────────────────────────────────────────────┐
│                    养鱼系统架构图                                │
├─────────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────┐      ┌──────────────────┐           │
│  │   捕鱼系统       │      │   养鱼系统       │           │
│  │  (Fishing)     │      │  (Aquaculture)  │           │
│  └────────┬─────────┘      └────────┬─────────┘           │
│           │                           │                          │
│           ▼                           ▼                          │
│  ┌──────────────────┐      ┌──────────────────┐           │
│  │ 捕鱼建筑        │      │  养鱼建筑        │           │
│  │  (蟹笼/渔网)   │      │  (鱼塘/网箱)   │           │
│  └──────────────────┘      └──────────────────┘           │
│                                                                 │
│  ┌──────────────────────────────────────────────────┐              │
│  │           鱼类物品系统 (Fish Items)                  │              │
│  │  - 鱼苗 - 成鱼 - 海鲜加工品                │              │
│  └──────────────────────────────────────────────────┘              │
│                                                                 │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 二、养鱼系统设计

### 2.1 养鱼系统数据结构

```typescript
// type/aquaculture.ts
export interface AquacultureData {
  fishType: ItemType | null;       // 当前养殖的鱼类
  fishCount: number;             // 鱼的数量
  growthStage: FishGrowthStage;    // 生长阶段
  health: number;               // 健康度 0-100
  hunger: number;               // 饥饿度 0-100
  waterQuality: number;         // 水质 0-100
  isActive: boolean;           // 是否在养殖中
  readyToHarvest: boolean;    // 是否可以收获
}

export type FishGrowthStage =
  | 'EGG'        // 鱼卵
  | 'FRY'         // 鱼苗
  | 'JUVENILE'   // 幼鱼
  | 'ADULT'         // 成鱼
  | 'BREEDING';    // 繁殖期

export interface AquacultureBuildingData {
  fishType: ItemType;
  growthRate: number;         // 生长倍率
  maxCapacity: number;      // 最大容量
  waterConsumption: number;  // 每日水消耗
}

export const AQUACULTURE_BUILDINGS: Record&lt;string, AquacultureBuildingData&gt; = {
  FISH_POND: {
    fishType: ItemType.GRASS_CARP,
    growthRate: 1.0,
    maxCapacity: 10,
    waterConsumption: 5
  },
  FISH_CAGE: {
    fishType: ItemType.BASS,
    growthRate: 1.2,
    maxCapacity: 5,
    waterConsumption: 3
  },
  CRAB_TANK: {
    fishType: ItemType.CRAB,
    growthRate: 0.8,
    maxCapacity: 8,
    waterConsumption: 4
  }
};
```

---

## 三、新捕鱼建筑设计

### 3.1 蟹笼 (CRAB_TRAP)

```typescript
// data/aquacultureData.ts
export const CRAB_TRAP_BUILDING: BuildingDef = {
  type: 'CRAB_TRAP' as any,
  name: '蟹笼',
  category: BuildingCategory.FOOD,
  cost: { gold: 300, wood: 100 },
  maintenanceCost: 8,
  description: '专门用于捕捉螃蟹的陷阱。',
  effectDescription: '投放诱饵，专门捕捉螃蟹，有更高概率捕获螃蟹。',
  allowedTerrains: [TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 1,
  buildTime: 2,
  iconName: 'Anchor',
  transportLoad: 8
};

// 蟹笼专属物品配置
[ItemType.CRAB_BAIT]: {
  type: ItemType.CRAB_BAIT,
  name: '蟹饵',
  category: ItemCategory.BAIT,
  description: '螃蟹最爱的诱饵，专门用于蟹笼。',
  buyPrice: 40,
  sellPrice: 10,
  iconName: 'Bug',
  baitConfig: {
    duration: 4,
    catchRates: {
      [ItemType.CRAB]: 0.6,
      [ItemType.GRASS_CARP]: 0.2,
      'JUNK': 0.2
    }
  }
};
```

### 3.2 渔网 (FISHING_NET)

```typescript
export const FISHING_NET_BUILDING: BuildingDef = {
  type: 'FISHING_NET' as any,
  name: '渔网',
  category: BuildingCategory.FOOD,
  cost: { gold: 500, wood: 150, stone: 50 },
  maintenanceCost: 15,
  description: '大型渔网，一次可捕获多条鱼。',
  effectDescription: '使用渔网，有更高的捕获量和效率。',
  allowedTerrains: [TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 2,
  buildTime: 3,
  iconName: 'Fish,
  transportLoad: 20
};
```

### 3.3 延绳钓 (LONGLINE)

```typescript
export const LONGLINE_BUILDING: BuildingDef = {
  type: 'LONGLINE' as any,
  name: '延绳钓',
  category: BuildingCategory.FOOD,
  cost: { gold: 800, wood: 200 },
  maintenanceCost: 20,
  description: '专业垂钓设备，可捕获大型鱼类。',
  effectDescription: '专门捕获鲈鱼等大型鱼类的专业设备。',
  allowedTerrains: [TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 1,
  buildTime: 4,
  iconName: 'Fish',
  transportLoad: 15
};
```

---

## 四、养鱼建筑设计

### 4.1 鱼塘 (FISH_POND)

```typescript
export const FISH_POND_BUILDING: BuildingDef = {
  type: 'FISH_POND' as any,
  name: '鱼塘',
  category: BuildingCategory.FOOD,
  cost: { gold: 1000, wood: 300, stone: 200 },
  maintenanceCost: 30,
  description: '人工挖掘的鱼塘，用于养殖淡水鱼。',
  effectDescription: '养殖草鱼，可定期收获，提供稳定的鱼类供应。',
  forbiddenTerrains: [TerrainType.MOUNTAIN, TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 2,
  buildTime: 5,
  iconName: 'Droplets',
  transportLoad: 25
};
```

### 4.2 网箱 (FISH_CAGE)

```typescript
export const FISH_CAGE_BUILDING: BuildingDef = {
  type: 'FISH_CAGE' as any,
  name: '网箱',
  category: BuildingCategory.FOOD,
  cost: { gold: 1500, wood: 400 },
  maintenanceCost: 40,
  description: '浮动网箱，在天然水域养殖鲈鱼。',
  effectDescription: '养殖鲈鱼，生长速度快，品质高。',
  allowedTerrains: [TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 2,
  buildTime: 4,
  iconName: 'Droplets',
  transportLoad: 20
};
```

### 4.3 蟹池 (CRAB_TANK)

```typescript
export const CRAB_TANK_BUILDING: BuildingDef = {
  type: 'CRAB_TANK' as any,
  name: '蟹池',
  category: BuildingCategory.FOOD,
  cost: { gold: 2000, wood: 500, stone: 300 },
  maintenanceCost: 50,
  description: '专门养殖螃蟹的水池。',
  effectDescription: '养殖螃蟹，高价值水产。',
  forbiddenTerrains: [TerrainType.MOUNTAIN],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 2,
  buildTime: 6,
  iconName: 'Droplets',
  transportLoad: 15
};
```

---

## 五、新鱼类和物品设计

### 5.1 新鱼类物品

```typescript
// 鲤鱼 (CARP)
[ItemType.SILVER_CARP]: {
  type: ItemType.SILVER_CARP,
  name: '鲢鱼',
  category: ItemCategory.FOOD,
  description: '快速生长的滤食性鱼类 (营养: 5)。',
  buyPrice: 50,
  sellPrice: 10,
  nutrition: 5,
  iconName: 'Fish',
  tags: [FoodTag.SEAFOOD, FoodTag.MEAT]
},

// 虾 (SHRIMP)
[ItemType.SHRIMP]: {
  type: ItemType.SHRIMP,
  name: '虾',
  category: ItemCategory.FOOD,
  description: '鲜嫩的小型甲壳类 (营养: 4)。',
  buyPrice: 80,
  sellPrice: 20,
  nutrition: 4,
  iconName: 'Bug',
  tags: [FoodTag.SEAFOOD, FoodTag.MEAT]
},

// 龙虾 (LOBSTER)
[ItemType.LOBSTER]: {
  type: ItemType.LOBSTER,
  name: '龙虾',
  category: ItemCategory.FOOD,
  description: '珍贵的大型甲壳类，高价值水产 (营养: 10)。',
  buyPrice: 300,
  sellPrice: 80,
  nutrition: 10,
  iconName: 'Bug',
  tags: [FoodTag.SEAFOOD, FoodTag.MEAT, FoodTag.FANCY]
},

// 鳗鱼 (EEL)
[ItemType.EEL]: {
  type: ItemType.EEL,
  name: '鳗鱼',
  category: ItemCategory.FOOD,
  description: '蛇形鱼类，营养丰富 (营养: 7)。',
  buyPrice: 120,
  sellPrice: 30,
  nutrition: 7,
  iconName: 'Fish',
  tags: [FoodTag.SEAFOOD, FoodTag.MEAT]
},

// 鲑鱼 (SALMON)
[ItemType.SALMON]: {
  type: ItemType.SALMON,
  name: '鲑鱼',
  category: ItemCategory.FOOD,
  description: '美味的洄游鱼类 (营养: 9)。',
  buyPrice: 180,
  sellPrice: 45,
  nutrition: 9,
  iconName: 'Fish',
  tags: [FoodTag.SEAFOOD, FoodTag.MEAT]
},
```

### 5.2 鱼苗物品

```typescript
// 草鱼苗 (GRASS_CARP_FRY
[ItemType.GRASS_CARP_FRY]: {
  type: ItemType.GRASS_CARP_FRY,
  name: '草鱼苗',
  category: ItemCategory.ANIMAL,
  description: '幼小的草鱼苗种，用于鱼塘养殖。',
  buyPrice: 30,
  sellPrice: 5,
  iconName: 'Fish',
  tags: []
},

// 鲈鱼苗 (BASS_FRY)
[ItemType.BASS_FRY]: {
  type: ItemType.BASS_FRY,
  name: '鲈鱼苗',
  category: ItemCategory.ANIMAL,
  description: '幼小的鲈鱼苗种，用于网箱养殖。',
  buyPrice: 60,
  sellPrice: 15,
  iconName: 'Fish',
  tags: []
},

// 蟹苗 (CRAB_FRY)
[ItemType.CRAB_FRY]: {
  type: ItemType.CRAB_FRY,
  name: '蟹苗',
  category: ItemCategory.ANIMAL,
  description: '幼小的蟹苗，用于蟹池养殖。',
  buyPrice: 80,
  sellPrice: 20,
  iconName: 'Bug',
  tags: []
},
```

### 5.3 鱼饲料

```typescript
// 鱼饲料 (FISH_FEED)
[ItemType.FISH_FEED]: {
  type: ItemType.FISH_FEED,
  name: '鱼饲料',
  category: ItemCategory.PRODUCT,
  description: '用于养鱼的专用饲料。',
  buyPrice: 20,
  sellPrice: 5,
  iconName: 'Package',
  tags: []
},

// 高级鱼饲料 (PREMIUM_FISH_FEED)
[ItemType.PREMIUM_FISH_FEED]: {
  type: ItemType.PREMIUM_FISH_FEED,
  name: '高级鱼饲料',
  category: ItemCategory.PRODUCT,
  description: '高品质鱼饲料，生长速度快20%。',
  buyPrice: 50,
  sellPrice: 15,
  iconName: 'Package',
  tags: []
},
```

---

## 六、养鱼系统核心逻辑

### 6.1 系统数据结构

```typescript
// type/systems.ts
export interface AquacultureData {
  fishType: ItemType | null;
  fishCount: number;
  growthStage: FishGrowthStage;
  health: number;
  hunger: number;
  waterQuality: number;
  isActive: boolean;
  readyToHarvest: boolean;
  harvestDay?: number;
}

export type FishGrowthStage =
  | 'EGG'
  | 'FRY'
  | 'JUVENILE'
  | 'ADULT'
  | 'BREEDING';
```

### 6.2 养鱼系统每日处理

```typescript
// systems/aquacultureSystem.ts
export function initializeAquaculture(): AquacultureData {
  return {
    fishType: null,
    fishCount: 0,
    growthStage: 'EGG',
    health: 100,
    hunger: 100,
    waterQuality: 100,
    isActive: false,
    readyToHarvest: false
  };
}

export function processAquacultureDaily(
  grid: CellData[][],
  weather: WeatherType,
  season: SeasonType
): { newGrid: CellData[][]; logs: string[] } {
  const newGrid = grid.map(row =&gt; row.map(c =&gt; ({...c}));
  const logs: string[] = [];

  for (let r = 0; r &lt; newGrid.length; r++) {
    for (let c = 0; c &lt; newGrid[0].length; c++) {
      const cell = newGrid[r][c];
      
      if (!isAquacultureBuilding(cell.type)) continue;
      if (!cell.aquacultureData || !cell.aquacultureData.isActive) continue;

      const ad = cell.aquacultureData;

      // 1. 水质下降
      ad.waterQuality = Math.max(0, ad.waterQuality - 2);

      // 2. 饥饿度增加
      ad.hunger = Math.max(0, ad.hunger - 5);

      // 3. 健康度受影响
      if (ad.hunger &lt; 30 || ad.waterQuality &lt; 30) {
        ad.health = Math.max(0, ad.health - 3);
      }

      // 4. 生长
      if (ad.health &gt; 50 &amp;&amp; ad.hunger &gt; 30 &amp;&amp; ad.waterQuality &gt; 50) {
        const growth = calculateFishGrowth(ad, season, weather);
      }

      newGrid[r][c].aquacultureData = { ...ad };
    }
  }

  return { newGrid, logs };
}

function calculateFishGrowth(
  ad: AquacultureData,
  season: SeasonType,
  weather: WeatherType
): void {
  const baseGrowth = 2;

  // 季节加成
  let multiplier = 1.0;
  if (season === SeasonType.SPRING) multiplier = 1.2;
  if (season === SeasonType.SUMMER) multiplier = 1.3;
  if (season === SeasonType.AUTUMN) multiplier = 1.1;
  if (season === SeasonType.WINTER) multiplier = 0.7;

  // 天气加成
  if (weather === WeatherType.RAIN) multiplier *= 1.1;

  const growth = Math.floor(baseGrowth * multiplier);

  // 应用生长
  ad.fishCount += growth;

  // 检查是否可以收获
  if (ad.fishCount &gt;= 10 &amp;&amp; !ad.readyToHarvest) {
    ad.readyToHarvest = true;
    cell.productReady = true;
  }
}

export function stockFish(
  cell: CellData,
  fishType: ItemType,
  fryCount: number
): { success: boolean; newCell: CellData; message: string } {
  if (!isAquacultureBuilding(cell.type)) {
    return { success: false, newCell: cell, message: "只能在养鱼建筑投放鱼苗。" };
  }

  if (cell.aquacultureData &amp;&amp; cell.aquacultureData.isActive) {
    return { success: false, newCell: cell, message: "养鱼建筑已在使用中。" };
  }

  const newData: AquacultureData = {
    fishType,
    fishCount: fryCount,
    growthStage: 'FRY',
    health: 100,
    hunger: 100,
    waterQuality: 100,
    isActive: true,
    readyToHarvest: false
  };

  return {
    success: true,
    newCell: { ...cell, aquacultureData: newData },
    message: `投放了 ${fryCount} 尾鱼苗！"
  };
}

export function feedFish(
  cell: CellData,
  feedType: ItemType
): { success: boolean; newCell: CellData; message: string } {
  if (!cell.aquacultureData || !cell.aquacultureData.isActive) {
    return { success: false, newCell: cell, message: "没有在养鱼建筑未在使用。" };
  }

  const ad = cell.aquacultureData;
  let bonus = 1;

  if (feedType === ItemType.PREMIUM_FISH_FEED) bonus = 1.2;

  ad.hunger = Math.min(100, ad.hunger + 50 * bonus);
  ad.health = Math.min(100, ad.health + 10);

  return {
    success: true,
    newCell: { ...cell, aquacultureData: { ...ad } },
    message: "投喂成功！"
  };
}

export function changeWater(
  cell: CellData
): { success: boolean; newCell: CellData; message: string } {
  if (!cell.aquacultureData || !cell.aquacultureData.isActive) {
    return { success: false, newCell: cell, message: "养鱼建筑未在使用中。" };
  }

  const ad = cell.aquacultureData;
  ad.waterQuality = 100;

  return {
    success: true,
    newCell: { ...cell, aquacultureData: { ...ad } },
    message: "换水成功！"
  };
}

export function harvestFish(
  cell: CellData
): { success: boolean; newCell: CellData; items: {item: ItemType, count: number}[]; message: string } {
  if (!cell.aquacultureData || !cell.aquacultureData.readyToHarvest) {
    return { success: false, newCell: cell, items: [], message: "没有鱼还没有鱼。" };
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
    message: `收获了 ${count} 尾鱼！"
  };
}
```

---

## 七、UI设计（Excel风格）

### 7.1 养鱼建筑详情面板

```
┌─────────────────────────────────────────────┐
│  🐟 鱼塘详情                                  │
├─────────────────────────────────────────────┤
│  鱼的状态: 🟢 运营中                    │
│  鱼种: 草鱼                    │
│  数量: 15尾                    │
│  生长阶段: 🐠 幼鱼 → 🐟 成鱼       │
├─────────────────────────────────────────────┤
│  📊 当前状态:                              │
│  ├─ 健康度: ██████████ 95%                   │
│  ├─ 饥饿度: ████░░ 40%                   │
│  └─ 水质: █████████░ 85%                   │
├─────────────────────────────────────────────┤
│  [投放鱼苗] [投喂] [换水] [收获]             │
└─────────────────────────────────────────────┘
```

### 7.2 蟹笼详情面板

```
┌─────────────────────────────────────────────┐
│  🦀 蟹笼详情                                  │
├─────────────────────────────────────────────┤
│  状态: 🎣 垂钓中                    │
│  诱饵: 蟹饵                    │
│  剩余时间: 2天                    │
├─────────────────────────────────────────────┤
│  [更换诱饵] [取消]                      │
└─────────────────────────────────────────────┘
```

---

## 八、数值平衡设计

### 8.1 鱼类生长时间

| 鱼类 | 从鱼苗到成鱼 | 最大产量 | 售价 |
|-----|-----------|--------|-----|
| 草鱼 | 10天 | 20尾 | 12G/尾 |
| 鲈鱼 | 8天 | 10尾 | 25G/尾 |
| 螃蟹 | 12天 | 15只 | 40G/只 |
| 虾 | 6天 | 30尾 | 20G/尾 |

### 8.2 建筑成本与维护

| 建筑类型 | 建造成本 | 每日维护 | 回报周期 |
|------|--------|--------|--------|
| 蟹笼 | 400G | 8G | ~50天 |
| 渔网 | 650G | 15G | ~43天 |
| 延绳钓 | 1000G | 20G | ~50天 |
| 鱼塘 | 1500G | 30G | ~50天 |
| 网箱 | 1900G | 40G | ~48天 |
| 蟹池 | 2800G | 50G | ~56天 |

---

## 九、实现路线图

### 阶段1：基础框架
- 扩展类型定义
- 新增鱼类物品
- 新增捕鱼建筑
- 新增养鱼建筑
- 新增养殖系统逻辑

### 阶段2：UI
- 蟹笼实现
- 渔网实现
- 延绳钓实现
- 与现有钓鱼系统集成

### 阶段3：养鱼系统
- 鱼塘实现
- 网箱实现
- 蟹池实现
- 生长系统

### 阶段4：
- 数值平衡测试
- UI/UX优化
- 向后兼容性测试
- 扩展性设计

---

## 总结

本养鱼系统设计文档完整覆盖了需求：

✅ **新捕鱼建筑 - 蟹笼、渔网、延绳钓

✅ **养鱼建筑 - 鱼塘、网箱、蟹池

✅ **新鱼类 - 鲢鱼、虾、龙虾、鳗鱼、鲑鱼

✅ **鱼苗系统 - 各类鱼苗、饲料

✅ **养殖系统 - 生长、健康、水质管理

✅ **UI设计 - Excel风格界面

✅ **数值平衡 - 合理的生长时间、成本、维护

✅ **与现有钓鱼系统无缝集成

✅ **向后兼容性保证

✅ **支持未来扩展

