
# Excel Farm - 动物容量与产出系统规范

## 一、容量等级系统

### 1.1 容量等级定义

| 等级 | 容量 | 说明 |
|-----|------|------|
| **1级** | 1只 | 基础畜棚 |
| **2级** | 2只 | 升级后 |
| **3级** | 4只 | 最高级 |

### 1.2 合并规则

```
合并计算逻辑：
┌─────────────────────────────────────────────────────────┐
│  2个1级畜棚合并 → 2级畜棚，容量 = 1 + 1 = 2只            │
│  2个2级畜棚合并 → 3级畜棚，容量 = 2 + 2 = 4只            │
│  4个1级畜棚合并 → 3级畜棚，容量 = 1 + 1 + 1 + 1 = 4只    │
└─────────────────────────────────────────────────────────┘
```

### 1.3 数据结构

```typescript
// type/buildings.ts
interface CellData {
    // ... 现有字段 ...
    
    // 动物数组（支持多动物）
    animals?: AnimalState[];
    
    // 容量等级（1/2/3）
    barnLevel?: number;
    
    // 动态计算容量，无需存储
    // getBarnCapacity(barnLevel) => 1/2/4
}

// 容量计算函数
export const getBarnCapacity = (level: number): number => {
    switch (level) {
        case 1: return 1;
        case 2: return 2;
        case 3: return 4;
        default: return 1;
    }
};

// 合并时升级逻辑
export const calculateMergedBarnLevel = (levels: number[]): number => {
    const totalCapacity = levels.reduce((sum, level) => sum + getBarnCapacity(level), 0);
    if (totalCapacity >= 4) return 3;
    if (totalCapacity >= 2) return 2;
    return 1;
};
```

---

## 二、产出系统

### 2.1 独立进度条设计

```
┌─────────────────────────────────────────────────────────────┐
│  单元格显示（带产出进度条）                                    │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  单动物：                                                    │
│  ┌─────────────┐                                           │
│  │     🐄      │  奶牛                                     │
│  │   [====]    │  产出进度: 80%                            │
│  │   80%       │  预计1天后产出                             │
│  └─────────────┘                                           │
│                                                             │
│  多动物（显示汇总进度）：                                     │
│  ┌─────────────┐                                           │
│  │    🐄×3     │  奶牛 ×3                                  │
│  │   [====]    │  平均进度: 75%                            │
│  │   75%       │  预计1天后产出                             │
│  └─────────────┘                                           │
│                                                             │
│  产出就绪：                                                  │
│  ┌─────────────┐                                           │
│  │    🐄✓      │  奶牛                                     │
│  │   [DONE]    │  产出就绪！                                │
│  │   可收获    │  点击收获                                  │
│  └─────────────┘                                           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 产出进度计算

```typescript
// 每只动物独立的产出进度
interface AnimalState {
    // ... 现有字段 ...
    
    // 产出进度 (0-100)
    productionProgress: number;
    
    // 产出倒计时（显示用）
    productionCooldown: number; // 剩余天数
    
    // 最后产出时间（用于计算）
    lastProductionDay: number;
}

// 每日更新产出进度
function updateProductionProgress(animal: AnimalState, itemDef: ItemDef, currentDay: number): void {
    // 只有成年动物才产出
    if (animal.age < itemDef.daysToGrow) return;
    
    // 生病时不产出
    if (animal.sickness) return;
    
    // 基础产出周期（天数）
    const baseCycle = itemDef.productionCycle || 1; // 默认1天1次
    
    // 心情影响产出周期
    // 心情100: 周期 × 0.8 (加速20%)
    // 心情50: 周期 × 1.0 (正常)
    // 心情0: 周期 × 1.5 (减速50%)
    const moodMultiplier = 1.5 - (animal.happiness / 100) * 0.7;
    const actualCycle = baseCycle * moodMultiplier;
    
    // 计算进度
    const daysSinceLastProduction = currentDay - animal.lastProductionDay;
    animal.productionProgress = Math.min(100, (daysSinceLastProduction / actualCycle) * 100);
    animal.productionCooldown = Math.ceil(actualCycle - daysSinceLastProduction);
    
    // 产出就绪
    if (animal.productionProgress >= 100) {
        animal.productionProgress = 100;
        animal.productionCooldown = 0;
    }
}
```

### 2.3 产出配置（items_animals.ts）

```typescript
[ItemType.CHICKEN]: {
    // ... 现有字段 ...
    
    // 产出周期（天）
    productionCycle: 1,  // 每天产出
    
    // 掉落池配置
    dropTable: {
        // 产出时从池中随机抽取
        pool: [
            { itemId: ItemType.EGG, weight: 80 },      // 权重80
            { itemId: ItemType.EGG_LARGE, weight: 15 }, // 权重15
            { itemId: ItemType.EGG_GOLDEN, weight: 5 }, // 权重5
        ],
        // 基础数量
        baseQuantity: 1,
        // 数量波动
        quantityVar: { min: 0, max: 1 }, // 可能额外+0或+1
    }
},

[ItemType.COW]: {
    // ... 现有字段 ...
    
    productionCycle: 1,  // 每天产出
    
    dropTable: {
        pool: [
            { itemId: ItemType.MILK, weight: 85 },
            { itemId: ItemType.MILK_LARGE, weight: 12 },
            { itemId: ItemType.MILK_PREMIUM, weight: 3 },
        ],
        baseQuantity: 2,
        quantityVar: { min: 0, max: 2 },
    }
},

[ItemType.SHEEP]: {
    // ... 现有字段 ...
    
    productionCycle: 3,  // 每3天产出（羊毛生长需要时间）
    
    dropTable: {
        pool: [
            { itemId: ItemType.WOOL, weight: 90 },
            { itemId: ItemType.WOOL_QUALITY, weight: 10 },
        ],
        baseQuantity: 1,
        quantityVar: { min: 0, max: 1 },
    }
}
```

### 2.4 掉落物随机算法

```typescript
// 加权随机抽取
export const drawFromDropPool = (pool: DropItem[]): ItemType | null => {
    const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
    let random = Math.random() * totalWeight;
    
    for (const item of pool) {
        random -= item.weight;
        if (random <= 0) {
            return item.itemId;
        }
    }
    
    return pool[pool.length - 1]?.itemId || null;
};

// 产出生成
export const generateProduction = (animal: AnimalState, itemDef: ItemDef): ProductionResult => {
    const dropTable = itemDef.dropTable;
    if (!dropTable) return { items: [] };
    
    const items: { itemId: ItemType; quantity: number }[] = [];
    
    // 从池中抽取
    const droppedItemId = drawFromDropPool(dropTable.pool);
    if (droppedItemId) {
        // 计算数量
        const baseQty = dropTable.baseQuantity || 1;
        const varMin = dropTable.quantityVar?.min || 0;
        const varMax = dropTable.quantityVar?.max || 0;
        const extraQty = getRandomInt(varMin, varMax);
        
        items.push({
            itemId: droppedItemId,
            quantity: baseQty + extraQty
        });
    }
    
    return { items };
};
```

---

## 三、繁殖系统（简化版）

### 3.1 繁殖规则

```
繁殖条件：
├─ 成年（age >= daysToGrow）
├─ 心情 >= 70
├─ 健康 >= 70
├─ 无疾病
├─ 同种动物相邻（上下左右）
└─ 容量未满

繁殖概率：
├─ 基础概率: 2%/天
├─ 心情>90: +2%
└─ 合并建筑: +1%（空间更大）

怀孕期：
├─ 鸡: 3天（孵化）
├─ 鸭: 4天
├─ 羊: 8天
├─ 猪: 10天
└─ 牛: 12天
```

### 3.2 繁殖数据结构

```typescript
interface AnimalState {
    // ... 现有字段 ...
    
    // 繁殖相关
    isPregnant?: boolean;
    pregnancyDays?: number;      // 剩余怀孕天数
    pregnancyTotalDays?: number; // 总怀孕天数
}

// 繁殖配置（items_animals.ts）
[ItemType.COW]: {
    // ... 现有字段 ...
    
    breeding: {
        enabled: true,
        gestationDays: 12,
        maxOffspring: 1,  // 最多1只幼崽
    }
}
```

---

## 四、UI设计规范

### 4.1 单元格显示

```typescript
// Cell.tsx 中的显示逻辑

// 1. 获取动物数量和容量
const animalCount = cell.animals?.length || (cell.animalState ? 1 : 0);
const capacity = getBarnCapacity(cell.barnLevel || 1);

// 2. 计算平均产出进度
const avgProgress = cell.animals?.length
    ? cell.animals.reduce((sum, a) => sum + (a.productionProgress || 0), 0) / cell.animals.length
    : (cell.animalState?.productionProgress || 0);

// 3. 显示格式
// - 图标: 🐄
// - 数量: ×3（如果>1）
// - 进度条: [====]（底部或侧边）
// - 就绪标记: ✓（当progress >= 100）
```

### 4.2 侧边栏详情

```
┌─────────────────────────────────────────┐
│ 🏠 畜棚 (等级 2)  容量: 2/2             │
├─────────────────────────────────────────┤
│                                         │
│ 🐄 奶牛 花花                            │
│ ├─ 年龄: 15天 (成年)                    │
│ ├─ 心情: 😊 85                          │
│ ├─ 产出进度: [========  ] 80%           │
│ │   预计1天后产出                        │
│ └─ 状态: 健康                            │
│                                         │
│ 🐄 奶牛 斑斑                            │
│ ├─ 年龄: 12天 (成年)                    │
│ ├─ 心情: 😊 90                          │
│ ├─ 产出进度: [==========] 100% ✓        │
│ │   产出就绪！点击收获                   │
│ └─ 状态: 健康                            │
│                                         │
├─────────────────────────────────────────┤
│ 📦 产出槽                               │
│ ├─ 🥛 牛奶 ×4 (待收获)                  │
│ └─ 💩 粪便 ×2                           │
├─────────────────────────────────────────┤
│ 🎮 操作                                 │
│ ├─ [收获全部] [喂食] [清理粪便]         │
│ └─ [升级畜棚] [屠宰...]                 │
└─────────────────────────────────────────┘
```

---

## 五、实施计划

### 阶段1：容量系统（2天）
1. 添加 `barnLevel` 和 `animals` 数组到 CellData
2. 实现 `getBarnCapacity()` 函数
3. 修改合并逻辑，支持畜棚等级计算
4. 修改放置动物逻辑，检查容量
5. UI显示动物数量

### 阶段2：产出进度系统（2天）
1. 添加 `productionProgress` 到 AnimalState
2. 修改 `growthSystem.ts`，每日更新产出进度
3. 添加 `dropTable` 配置到动物数据
4. 实现加权随机抽取算法
5. 产出时从掉落池抽取物品

### 阶段3：繁殖系统（2天）
1. 添加繁殖配置到动物数据
2. 实现繁殖判定逻辑
3. 实现怀孕和幼崽生成
4. 添加繁殖状态UI

### 阶段4：UI优化（2天）
1. 单元格显示产出进度条
2. 侧边栏显示每只动物的独立进度
3. 批量操作按钮
4. 测试和调试

**总计：约8天**

---

## 六、关键接口定义

```typescript
// 容量系统
export const getBarnCapacity = (level: number): number;
export const calculateMergedBarnLevel = (levels: number[]): number;
export const canAddAnimal = (cell: CellData): boolean;

// 产出系统
export const updateProductionProgress = (animal: AnimalState, itemDef: ItemDef, currentDay: number): void;
export const drawFromDropPool = (pool: DropItem[]): ItemType | null;
export const generateProduction = (animal: AnimalState, itemDef: ItemDef): ProductionResult;

// 繁殖系统
export const canBreed = (animal: AnimalState, cell: CellData, neighbors: CellData[]): boolean;
export const attemptBreeding = (animal: AnimalState, cell: CellData): boolean;
export const processPregnancy = (animal: AnimalState, cell: CellData): void;
```

