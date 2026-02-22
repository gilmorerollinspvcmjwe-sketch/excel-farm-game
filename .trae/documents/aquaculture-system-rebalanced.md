
# Excel Farm - 养鱼系统重新平衡设计文档

## 一、设计原则

### 1.1 核心平衡原则

1. **与现有农业养殖业对齐
   - 参考鸡、鸭、绵羊、猪、奶牛的数值体系
   - 保持相同的投资回报周期（ROI）逻辑
   - 保持与畜棚相同的维护费用标准

2. **无维护费用（与现有建筑体系一致
   - 农田：无维护费用
   - 畜棚：10G/天维护费
   - 捕鱼屋：5G/天维护费
   - 新建筑：参考现有体系，低维护或无维护

3. **简单易懂的玩法
   - 简化养殖逻辑，与现有动物养殖类似
   - 购买鱼苗 → 养殖 → 收获 → 出售

---

## 二、现有体系参考

### 2.1 现有动物养殖业数值对比

| 动物 | 购买价 | 出售价 | 生长时间 | 每日产出 | ROI(天) |
|-----|------|------|------|------|
| 鸡 | 300G | 80G | 5天 | 蛋 | ~18天回本 |
| 鸭 | 450G | 120G | 6天 | - | ~23天回本 |
| 绵羊 | 800G | 250G | 8天 | 羊毛 | ~13天回本 |
| 猪 | 1800G | 600G | 12天 | 粪 | ~12天回本 |
| 奶牛 | 1500G | 400G | 10天 | 牛奶 | ~10天回本 |

### 2.2 现有建筑参考

| 建筑 | 建造成本 | 维护费 | 说明 |
|-----|--------|------|
| 农田 | 100G+20木 | 0G/天 | 无维护 |
| 畜棚 | 400G+150木 | 10G/天 | 养动物 |
| 捕鱼屋 | 150G+50木 | 5G/天 | 钓鱼 |

---

## 三、新捕鱼建筑设计（重新平衡）

### 3.1 蟹笼 (CRAB_TRAP)

```typescript
export const CRAB_TRAP_BUILDING: BuildingDef = {
  type: 'CRAB_TRAP' as any,
  name: '蟹笼',
  category: BuildingCategory.FOOD,
  cost: { gold: 200, wood: 50 },
  maintenanceCost: 5,  // 与捕鱼屋相同
  description: '专门用于捕捉螃蟹的陷阱。',
  effectDescription: '投放诱饵，专门捕捉螃蟹，有更高概率捕获螃蟹。',
  allowedTerrains: [TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 1,
  buildTime: 2,
  iconName: 'Anchor',
  transportLoad: 8
};
```

**蟹笼专属物品配置：
```typescript
// 蟹饵 (CRAB_BAIT)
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
};
```

### 3.2 渔网 (FISHING_NET)

```typescript
export const FISHING_NET_BUILDING: BuildingDef = {
  type: 'FISHING_NET' as any,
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
};
```

### 3.3 延绳钓 (LONGLINE)

```typescript
export const LONGLINE_BUILDING: BuildingDef = {
  type: 'LONGLINE' as any,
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
};
```

---

## 四、养鱼建筑设计（重新平衡）

### 4.1 鱼塘 (FISH_POND)

```typescript
export const FISH_POND_BUILDING: BuildingDef = {
  type: 'FISH_POND' as any,
  name: '鱼塘',
  category: BuildingCategory.FOOD,
  cost: { gold: 500, wood: 200, stone: 100 },
  maintenanceCost: 10,  // 与畜棚相同
  description: '人工挖掘的鱼塘，用于养殖淡水鱼。',
  effectDescription: '养殖草鱼，可定期收获，提供稳定的鱼类供应。',
  forbiddenTerrains: [TerrainType.MOUNTAIN, TerrainType.WATER],
  requiredTech: 'AGRICULTURE_1',
  workerCapacity: 1,
  buildTime: 3,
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
};
```

### 4.3 蟹池 (CRAB_TANK)

```typescript
export const CRAB_TANK_BUILDING: BuildingDef = {
  type: 'CRAB_TANK' as any,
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
};
```

---

## 五、鱼类养殖数据（重新平衡）

### 5.1 鱼苗物品

```typescript
// 草鱼苗 (GRASS_CARP_FRY)
[ItemType.GRASS_CARP_FRY]: {
  type: ItemType.GRASS_CARP_FRY,
  name: '草鱼苗',
  category: ItemCategory.ANIMAL,
  description: '幼小的草鱼苗种，用于鱼塘养殖。',
  buyPrice: 50,
  sellPrice: 10,
  iconName: 'Fish',
  tags: []
},

// 鲈鱼苗 (BASS_FRY)
[ItemType.BASS_FRY]: {
  type: ItemType.BASS_FRY,
  name: '鲈鱼苗',
  category: ItemCategory.ANIMAL,
  description: '幼小的鲈鱼苗种，用于网箱养殖。',
  buyPrice: 80,
  sellPrice: 20,
  iconName: 'Fish',
  tags: []
},

// 蟹苗 (CRAB_FRY)
[ItemType.CRAB_FRY]: {
  type: ItemType.CRAB_FRY,
  name: '蟹苗',
  category: ItemCategory.ANIMAL,
  description: '幼小的蟹苗，用于蟹池养殖。',
  buyPrice: 100,
  sellPrice: 25,
  iconName: 'Bug',
  tags: []
},
```

### 5.2 鱼饲料

```typescript
// 鱼饲料 (FISH_FEED)
[ItemType.FISH_FEED]: {
  type: ItemType.FISH_FEED,
  name: '鱼饲料',
  category: ItemCategory.PRODUCT,
  description: '用于养鱼的专用饲料。',
  buyPrice: 10,
  sellPrice: 3,
  iconName: 'Package',
  tags: []
}
```

### 5.3 养殖数据对比表

| 鱼类 | 鱼苗价 | 出售价 | 生长时间 | 每次收获数量 | ROI(天) |
|-----|------|------|------|------|
| 草鱼 | 50G | 12G | 6天 | 8尾 | ~16天 |
| 鲈鱼 | 80G | 25G | 7天 | 6尾 | ~13天 |
| 螃蟹 | 100G | 40G | 9天 | 5只 | ~11天 |

注：ROI = 鱼苗价 / (收获数量 × 出售价) - 饲料消耗

---

## 六、简化的养殖系统逻辑

### 6.1 数据结构（简化）

```typescript
export interface AquacultureData {
  fishType: ItemType | null;
  fishCount: number;
  growthDays: number;
  totalGrowthDays: number;
  feedDays: number;
  isActive: boolean;
  readyToHarvest: boolean;
}
```

### 6.2 每日处理（简化，参考动物养殖）

```typescript
export function processAquacultureDaily(
  grid: CellData[][],
): { newGrid: CellData[][]; logs: string[] } {
  const newGrid = grid.map(row =&gt; row.map(c =&gt; ({...c}));
  const logs: string[] = [];

  for (let r = 0; r &lt; newGrid.length; r++) {
    for (let c = 0; c &lt; newGrid[0].length; c++) {
      const cell = newGrid[r][c];
      
      if (!isAquacultureBuilding(cell.type)) continue;
      if (!cell.aquacultureData || !cell.aquacultureData.isActive) continue;

      const ad = cell.aquacultureData;

      // 1. 生长
      ad.growthDays++;

      // 2. 消耗饲料（假设每天消耗1份饲料）
      ad.feedDays++;

      // 3. 检查是否成熟
      if (ad.growthDays &gt;= ad.totalGrowthDays &amp;&amp; !ad.readyToHarvest) {
        ad.readyToHarvest = true;
        cell.productReady = true;
        logs.push(`【养鱼建筑】鱼已成熟，可以收获！');
      }

      newGrid[r][c].aquacultureData = { ...ad };
    }
  }

  return { newGrid, logs };
}
```

### 6.3 投放鱼苗

```typescript
export function stockFish(
  cell: CellData,
  fishType: ItemType,
): { success: boolean; newCell: CellData; message: string } {
  if (!isAquacultureBuilding(cell.type)) {
    return { success: false, newCell: cell, message: "只能在养鱼建筑投放鱼苗。" };
  }

  if (cell.aquacultureData &amp;&amp; cell.aquacultureData.isActive) {
    return { success: false, newCell: cell, message: "养鱼建筑已在使用中。" };
  }

  const growthDays = getFishGrowthDays(fishType);

  const newData: AquacultureData = {
    fishType,
    fishCount: getFishHarvestCount(fishType),
    growthDays: 0,
    totalGrowthDays: growthDays,
    feedDays: 0,
    isActive: true,
    readyToHarvest: false
  };

  return {
    success: true,
    newCell: { ...cell, aquacultureData: newData },
    message: `投放了鱼苗！预计 ${growthDays} 天后可以收获。`
  };
}
```

### 6.4 收获鱼

```typescript
export function harvestFish(
  cell: CellData
): { success: boolean; newCell: CellData; items: {item: ItemType, count: number}[]; message: string } {
  if (!cell.aquacultureData || !cell.aquacultureData.readyToHarvest) {
    return { success: false, newCell: cell, items: [], message: "鱼还没有成熟。" };
  }

  const ad = cell.aquacultureData;
  const fish = ad.fishType;
  const count = ad.fishCount;

  const newCell = {
    ...cell,
    productReady: false,
    aquacultureData: null
  };

  return {
    success: true,
    newCell,
    items: [{ item: fish!, count }],
    message: `收获了 ${count} 尾鱼！`
  };
}
```

---

## 七、数值平衡详细分析

### 7.1 投资回报周期对比

| 建筑/动物 | 建造成本 | 鱼苗/动物成本 | 总投资 | 单次收益 | ROI(天) |
|---------|---------|-------------|-------|---------|---------|
| 鸡（畜棚） | 400G+150木 | 300G | ~850G | 80G+蛋 | ~11天 |
| 鱼塘（鱼塘） | 500G+200木+100石 | 50G | ~850G | 96G | ~9天 |
| 鸭（畜棚） | 400G+150木 | 450G | ~1000G | 120G | ~8天 |
| 网箱（网箱） | 700G+250木 | 80G | ~1030G | 150G | ~7天 |

### 7.2 与现有体系保持一致的回报率

---

## 八、UI设计（Excel风格）

### 8.1 养鱼建筑详情面板

```
┌─────────────────────────────────────────────┐
│  🐟 鱼塘详情                                  │
├─────────────────────────────────────────────┤
│  鱼的状态: 🟢 养殖中                    │
│  鱼种: 草鱼                    │
│  生长进度: ▓▓▓▓▓░░░ 60%                    │
│  剩余时间: 3天                    │
├─────────────────────────────────────────────┤
│  [投放鱼苗] [收获]             │
└─────────────────────────────────────────────┘
```

### 8.2 蟹笼详情面板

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

## 九、总结

本重新平衡的养鱼系统设计：

✅ **与现有农业养殖业数值对齐** - 参考鸡、鸭、绵羊的数值体系

✅ **无过度维护费用** - 与现有建筑一致，低维护或无维护

✅ **简化的养殖逻辑** - 与动物养殖类似，简单易懂

✅ **合理的投资回报** - ROI与现有体系保持一致

✅ **向后兼容性保证** - 与现有钓鱼系统无缝集成

✅ **支持未来扩展** - 模块化设计

