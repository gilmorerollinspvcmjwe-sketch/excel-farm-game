
# 渔业系统Bug修复计划 V3

## 问题清单

### 🔴 高优先级问题

1. **SidebarInspector 拥挤度计算不完整**
   - 文件：`components/ui/sidebar/SidebarInspector.tsx` 第172行
   - 问题：`getFishingCrowding` 只检查 `FISHING_HUT`，不包含新捕鱼建筑
   - 修复：使用 `isFishingBuilding` 函数检查所有捕鱼建筑

2. **养鱼建筑与捕鱼建筑之间没有拥挤度计算**
   - 文件：`systems/fishingSystem.ts`
   - 问题：`countNeighbors` 只检查捕鱼建筑，不包含养鱼建筑
   - 修复：添加养鱼建筑到拥挤度计算，或创建独立的拥挤度系统

3. **养鱼建筑没有天气/温度影响**
   - 文件：`systems/aquacultureSystem.ts`
   - 问题：与捕鱼建筑不同，养鱼建筑没有冰冻、干涸、雨天加速等机制
   - 修复：添加类似的天气影响机制

### 🟡 中优先级问题

4. **蟹饵配置问题**
   - 文件：`data/items_aquaculture.ts`
   - 问题：`catchRates` 使用了动态键 `[ItemType.CRAB]`，可能无法正确解析
   - 修复：使用字符串字面量

5. **养鱼建筑收获消息不准确**
   - 文件：`systems/aquacultureSystem.ts` 第155行
   - 问题：消息说"收获了 X 尾鱼"，但螃蟹应该说"只"而不是"尾"
   - 修复：根据鱼的类型显示正确的量词

6. **新捕鱼建筑没有默认捕获率**
   - 文件：`systems/fishingSystem.ts` 第64行
   - 问题：`rollCatch` 在没有诱饵时返回 `GRASS_CARP`，但新建筑应有各自倾向
   - 修复：根据建筑类型返回不同的默认捕获

### 🟢 低优先级问题

7. **养鱼建筑饲料消耗逻辑问题**
   - 文件：`systems/aquacultureSystem.ts` 第68行
   - 问题：直接修改传入的 `resources.inventory`，可能导致副作用
   - 修复：改为返回需要扣除的饲料数量，由调用方处理

8. **缺少养鱼建筑的合并建筑支持**
   - 问题：养鱼建筑没有考虑合并建筑的情况
   - 修复：合并后增加产量或容量

---

## 详细修复步骤

### 修复1：SidebarInspector 拥挤度计算

**文件**：`components/ui/sidebar/SidebarInspector.tsx`

**添加导入**：
```typescript
import * as FishingSystem from '../../../systems/fishingSystem';
```

**修改第172行**：
```typescript
if (grid[ny] && grid[ny][nx] && FishingSystem.isFishingBuilding(grid[ny][nx].type)) {
    count++;
}
```

---

### 修复2：养鱼建筑拥挤度计算

**文件**：`systems/fishingSystem.ts`

**修改 `countNeighbors` 函数**：
```typescript
// 添加养鱼建筑到拥挤度计算
const countNeighbors = (x: number, y: number): number => {
    let count = 0;
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const ny = y + dy;
            const nx = x + dx;
            if (newGrid[ny] && newGrid[ny][nx]) {
                const neighborType = newGrid[ny][nx].type;
                // 检查捕鱼建筑
                if (isFishingBuilding(neighborType)) {
                    count++;
                }
                // 检查养鱼建筑（也会竞争水域资源）
                if (['FISH_POND', 'FISH_CAGE', 'CRAB_TANK'].includes(neighborType)) {
                    count += 0.5; // 养鱼建筑拥挤度影响较小
                }
            }
        }
    }
    return count;
};
```

---

### 修复3：养鱼建筑天气/温度影响

**文件**：`systems/aquacultureSystem.ts`

**修改 `processAquacultureDaily` 函数签名**：
```typescript
export function processAquacultureDaily(
  grid: CellData[][],
  resources?: ResourceState,
  weather?: WeatherType,
  season?: SeasonType,
  tempModifier?: number
): { newGrid: CellData[][]; logs: string[]; feedConsumed: number }
```

**添加天气影响逻辑**：
```typescript
import { calculateTemperature } from './environmentSystem';
import { TERRAINS } from '../data/gameData';

// 在函数内部添加
const baseAmbient = calculateTemperature(season || SeasonType.SPRING, weather || WeatherType.SUNNY, tempModifier);

for (let r = 0; r < newGrid.length; r++) {
    for (let c = 0; c < newGrid[0].length; c++) {
        const cell = newGrid[r][c];
        
        if (!isAquacultureBuilding(cell.type)) continue;
        if (!cell.aquacultureData || !cell.aquacultureData.isActive) continue;

        // 计算局部温度
        const terrainMod = TERRAINS[cell.terrain]?.baseTemperature || 0;
        const localTemp = baseAmbient + terrainMod;

        // 温度检查
        if (localTemp < 0) {
            logs.push(`【养鱼建筑】${cell.type} 水面结冰，生长暂停。`);
            continue;
        }
        if (weather === WeatherType.HEAT_WAVE || localTemp > 35) {
            // 热浪时饲料消耗增加
            const extraFeedNeeded = 1;
            // ... 处理额外饲料消耗
        }

        // 雨天加速
        let growthMultiplier = 1;
        if (weather === WeatherType.RAIN) {
            growthMultiplier = 1.2; // 雨天生长快20%
        }

        // 应用生长
        ad.growthDays += growthMultiplier;
        
        // ... 其余逻辑
    }
}
```

**修改 `growthSystem.ts` 调用**：
```typescript
const aquacultureResult = AquacultureSystem.processAquacultureDaily(
    newGrid, 
    newRes,
    currentWeather,
    currentSeason,
    environment?.weatherTempModifier
);
```

---

### 修复4：蟹饵配置

**文件**：`data/items_aquaculture.ts`

**修改蟹饵配置**：
```typescript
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
            'CRAB': 0.5,
            'GRASS_CARP': 0.2,
            'JUNK': 0.3
        }
    }
},
```

---

### 修复5：养鱼建筑收获消息

**文件**：`systems/aquacultureSystem.ts`

**修改 `harvestFish` 函数**：
```typescript
export function harvestFish(
  cell: CellData
): { success: boolean; newCell: CellData; items: {item: ItemType, count: number}[]; message: string } {
  if (!cell.aquacultureData?.readyToHarvest) {
    return { success: false, newCell: cell, items: [], message: "鱼还没有成熟。" };
  }

  const ad = cell.aquacultureData;
  const fish = ad.fishType;
  const count = ad.fishCount;
  
  // 获取鱼的名称和量词
  const fishName = ITEMS[fish!]?.name || '鱼';
  const unit = fish === ItemType.CRAB ? '只' : '尾';

  const newCell: CellData = {
    ...cell,
    productReady: false,
    aquacultureData: initializeAquaculture(),
    outputSlots: []
  };

  return {
    success: true,
    newCell,
    items: [{ item: fish!, count }],
    message: `收获了 ${count} ${unit}${fishName}！`
  };
}
```

---

### 修复6：新捕鱼建筑默认捕获率

**文件**：`systems/fishingSystem.ts`

**修改 `rollCatch` 函数**：
```typescript
const rollCatch = (baitType: ItemType, cellType?: CellType): ItemType | null => {
    const itemDef = ITEMS[baitType];
    const stats = itemDef?.baitConfig;
    
    if (!stats) {
        // 根据建筑类型返回默认捕获
        switch(cellType) {
            case CellType.CRAB_TRAP:
                return Math.random() < 0.4 ? ItemType.CRAB : ItemType.GRASS_CARP;
            case CellType.FISHING_NET:
                return ItemType.GRASS_CARP; // 渔网默认捕获草鱼
            case CellType.LONGLINE:
                return Math.random() < 0.6 ? ItemType.BASS : ItemType.CRAB;
            default:
                return ItemType.GRASS_CARP;
        }
    }

    const rand = Math.random();
    let cumulative = 0;
    
    for (const [itemId, rate] of Object.entries(stats.catchRates)) {
        cumulative += rate;
        if (rand < cumulative) {
            if (itemId === 'JUNK') return null;
            return itemId as ItemType;
        }
    }
    return ItemType.GRASS_CARP;
};
```

**修改调用处**：
```typescript
const caught = rollCatch(fd.activeBait!, cell.type);
```

---

### 修复7：饲料消耗逻辑

**文件**：`systems/aquacultureSystem.ts`

**修改返回类型**：
```typescript
export function processAquacultureDaily(
  grid: CellData[][],
  resources?: ResourceState,
  weather?: WeatherType,
  season?: SeasonType,
  tempModifier?: number
): { 
  newGrid: CellData[][]; 
  logs: string[]; 
  feedConsumed: number;
  feedToDeduct: number; // 新增：需要扣除的饲料数量
}
```

**修改逻辑**：
```typescript
let feedToDeduct = 0;

// ... 在检查饲料时
if (hasFeed >= feedNeeded) {
    feedToDeduct += feedNeeded;
    ad.feedDays++;
} else {
    logs.push(`【养鱼建筑】${cell.type} 缺少饲料，生长暂停。`);
    continue;
}

// ... 返回时
return { newGrid, logs, feedConsumed, feedToDeduct };
```

**在 growthSystem.ts 中处理扣除**：
```typescript
if (aquacultureResult.feedToDeduct > 0) {
    newRes.inventory[ItemType.FISH_FEED] = (newRes.inventory[ItemType.FISH_FEED] || 0) - aquacultureResult.feedToDeduct;
}
```

---

### 修复8：养鱼建筑合并支持

**文件**：`systems/aquacultureSystem.ts`

**修改 `stockFish` 函数**：
```typescript
export function stockFish(
  cell: CellData,
  fishType: ItemType
): { success: boolean; newCell: CellData; message: string } {
  // ... 现有检查

  const config = getFishGrowthConfig(fishType);
  if (!config) {
    return { success: false, newCell: cell, message: "无效的鱼苗类型。" };
  }

  // 计算合并建筑加成
  const mergeSize = (cell.mergeData?.width || 1) * (cell.mergeData?.height || 1);
  const harvestCount = config.harvestCount * mergeSize;

  const newData: AquacultureData = {
    fishType: config.adultItem,
    fishCount: harvestCount, // 使用合并后的产量
    growthDays: 0,
    totalGrowthDays: config.growthDays,
    feedDays: 0,
    isActive: true,
    readyToHarvest: false
  };

  const fryName = ITEMS[fishType]?.name || fishType;
  return {
    success: true,
    newCell: { ...cell, aquacultureData: newData },
    message: `投放了${fryName}！预计 ${config.growthDays} 天后可以收获 ${harvestCount} 尾。`
  };
}
```

---

## 实施顺序

1. 修复1：SidebarInspector 拥挤度计算
2. 修复4：蟹饵配置（简单修复）
3. 修复5：收获消息（简单修复）
4. 修复6：默认捕获率
5. 修复2：养鱼建筑拥挤度
6. 修复3：天气影响（较复杂）
7. 修复7：饲料消耗逻辑
8. 修复8：合并建筑支持

---

## 验证步骤

每修复一个问题后：
1. 运行 TypeScript 编译检查
2. 在浏览器中测试对应功能
3. 确认无新错误引入

