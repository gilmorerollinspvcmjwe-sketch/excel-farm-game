# 核心算法说明

## 招募成本计算

### 公式

```
cost = baseCost * rarityMultiplier + traitCost + levelCost
```

### 参数说明

| 参数 | 说明 | 值 |
|------|------|-----|
| `baseCost` | 基础招募成本 | 100 金币 |
| `rarityMultiplier` | 稀有度倍率 | R=1, SR=1.5, SSR=2.5, UR=5 |
| `traitCost` | 特质成本 | traits.length * 50 |
| `levelCost` | 等级成本 | (level - 1) * 30 |

### 伪代码

```
function calculateRecruitmentCost(visitor):
    // 基础成本
    cost = 100
    
    // 应用稀有度倍率
    rarityMultiplier = {
        'R': 1,
        'SR': 1.5,
        'SSR': 2.5,
        'UR': 5
    }[visitor.rarity]
    cost = cost * rarityMultiplier
    
    // 特质成本
    traitCost = visitor.traits.length * 50
    cost = cost + traitCost
    
    // 等级成本
    level = visitor.rpg.level || 1
    levelCost = (level - 1) * 30
    cost = cost + levelCost
    
    return floor(cost)
```

### 示例说明

**示例 1: 普通游客 (R)**
- 特质: 1个
- 等级: 1
- 计算: 100 * 1 + 1 * 50 + (1-1) * 30 = 150

**示例 2: 史诗游客 (SSR)**
- 特质: 2个
- 等级: 5
- 计算: 100 * 2.5 + 2 * 50 + (5-1) * 30 = 250 + 100 + 120 = 470

**示例 3: 传说游客 (UR)**
- 特质: 3个
- 等级: 10
- 计算: 100 * 5 + 3 * 50 + (10-1) * 30 = 500 + 150 + 270 = 920

---

## 服务质量计算

### 公式

```
quality = avg(min(1, available / required)) * 100
```

### 参数说明

| 参数 | 说明 |
|------|------|
| `required` | 需求物品数量映射 |
| `available` | 可用物品数量映射 |
| `quality` | 服务质量百分比 (0-100) |

### 伪代码

```
function calculateServiceQuality(required, available):
    itemTypes = keys(required)
    
    if itemTypes.length == 0:
        return 100  // 没有需求时，服务质量为100%
    
    totalRatio = 0
    
    for itemType in itemTypes:
        req = required[itemType] || 0
        avail = available[itemType] || 0
        
        if req <= 0:
            continue
        
        // 计算满足率，最高为1
        ratio = min(1, avail / req)
        totalRatio = totalRatio + ratio
    
    // 计算平均满足率
    averageRatio = totalRatio / itemTypes.length
    
    return round(averageRatio * 100)
```

### 示例说明

**示例 1: 完全满足**
- 需求: { BREAD: 20, MEAT: 10 }
- 可用: { BREAD: 30, MEAT: 15 }
- 计算: ((30/20) + (15/10)) / 2 * 100 = (1 + 1) / 2 * 100 = 100%

**示例 2: 部分满足**
- 需求: { BREAD: 20, MEAT: 10 }
- 可用: { BREAD: 15, MEAT: 10 }
- 计算: ((15/20) + (10/10)) / 2 * 100 = (0.75 + 1) / 2 * 100 = 87.5%

**示例 3: 严重不足**
- 需求: { BREAD: 20, MEAT: 10, WATER: 30 }
- 可用: { BREAD: 5, MEAT: 3, WATER: 10 }
- 计算: ((5/20) + (3/10) + (10/30)) / 3 * 100 = (0.25 + 0.3 + 0.33) / 3 * 100 = 29.3%

---

## 收入惩罚/加成计算

### 服务质量对应收入倍率

| 服务质量 | 收入倍率 | 说明 |
|----------|----------|------|
| >= 90% | 1.1 | 优秀服务，加成10% |
| 80-90% | 1.05 | 良好服务，加成5% |
| 60-80% | 1.0 | 合格服务，正常收入 |
| 50-60% | 0.8 | 较差服务，惩罚20% |
| 30-50% | 0.5 | 很差服务，惩罚50% |
| < 30% | 0.2 | 极差服务，惩罚80% |

### 伪代码

```
function applyServiceQualityPenalty(baseRevenue, quality):
    if quality >= 90:
        multiplier = 1.1
    else if quality >= 80:
        multiplier = 1.05
    else if quality >= 60:
        multiplier = 1.0
    else if quality >= 50:
        multiplier = 0.8
    else if quality >= 30:
        multiplier = 0.5
    else:
        multiplier = 0.2
    
    return floor(baseRevenue * multiplier)
```

### 示例说明

**示例 1: 优秀服务**
- 基础收入: 1000
- 服务质量: 95%
- 计算: 1000 * 1.1 = 1100

**示例 2: 合格服务**
- 基础收入: 1000
- 服务质量: 75%
- 计算: 1000 * 1.0 = 1000

**示例 3: 很差服务**
- 基础收入: 1000
- 服务质量: 45%
- 计算: 1000 * 0.5 = 500

---

## 自动补货算法

### 阈值检查逻辑

```
function checkRestockNeeded(storage):
    if not storage.autoRestock:
        return false
    
    for item in storage.items:
        // 计算阈值数量
        thresholdAmount = item.maxQuantity * (storage.restockThreshold / 100)
        
        // 如果任一物品低于阈值，需要补货
        if item.quantity < thresholdAmount:
            return true
    
    return false
```

### 补货数量计算

```
function calculateRestockAmount(current, max, consumption):
    // 目标：补到最大容量的90%
    targetAmount = floor(max * 0.9)
    needed = targetAmount - current
    return max(0, needed)
```

### 完整补货流程伪代码

```
function performRestock(storage, playerInventory, buildingConsumption):
    transferred = {}
    shortages = {}
    totalCost = 0
    
    for item in storage.items:
        // 计算需要补货的数量
        needed = calculateRestockAmount(
            item.quantity,
            item.maxQuantity,
            item.dailyConsumption
        )
        
        if needed <= 0:
            continue
        
        // 检查玩家库存
        available = playerInventory[item.itemType] || 0
        toTransfer = min(needed, available)
        
        if toTransfer > 0:
            // 执行转移
            item.quantity = item.quantity + toTransfer
            transferred[item.itemType] = toTransfer
        
        // 记录短缺
        if toTransfer < needed:
            shortages[item.itemType] = needed - toTransfer
    
    // 更新已用容量
    updateStorageUsedCapacity(storage)
    
    success = length(keys(transferred)) > 0
    
    if success:
        storage.lastRestock = currentDay
    
    return {
        success: success,
        transferred: transferred,
        shortages: shortages,
        totalCost: totalCost
    }
```

### 示例说明

**示例 1: 正常补货**
- 面包: 当前20/100，阈值30%，目标90%
- 需要: 90 - 20 = 70
- 玩家库存: 面包 100
- 结果: 转移70个面包

**示例 2: 部分补货（库存不足）**
- 面包: 当前20/100，阈值30%，目标90%
- 需要: 90 - 20 = 70
- 玩家库存: 面包 50
- 结果: 转移50个面包，短缺20个

**示例 3: 无需补货**
- 面包: 当前50/100，阈值30%
- 阈值数量: 100 * 0.3 = 30
- 当前50 > 30，无需补货

---

## 消耗计算

### 每日消耗公式

```
levelFactor = 1 + (level - 1) * levelMultiplier
amount = baseAmount * visitorCount * levelFactor
```

### 参数说明

| 参数 | 说明 |
|------|------|
| `baseAmount` | 基础消耗量（每游客） |
| `visitorCount` | 游客数量 |
| `level` | 建筑等级 |
| `levelMultiplier` | 等级倍率（配置中定义） |

### 各建筑等级倍率

| 建筑类型 | 等级倍率 |
|----------|----------|
| HOTEL_1 | 0.15 |
| HOTEL_2 | 0.20 |
| HOTEL_3 | 0.25 |
| RESTAURANT | 0.20 |
| SNACK_STAND | 0.15 |
| TAVERN | 0.20 |
| EQUIPMENT_SHOP | 0.25 |
| SOUVENIR_SHOP | 0.20 |

### 伪代码

```
function calculateDailyConsumption(buildingType, visitorCount, level):
    config = BUILDING_CONSUMPTION[buildingType]
    
    if not config:
        return {}
    
    // 游客数量不足时不消耗
    if visitorCount < config.minVisitorsForConsumption:
        return {}
    
    result = {}
    
    // 等级倍率
    levelFactor = 1 + (level - 1) * config.levelMultiplier
    
    for item in config.dailyConsumption:
        // 基础消耗 = baseAmount * 游客数 * 等级倍率
        amount = item.baseAmount * visitorCount * levelFactor
        
        // 向上取整并确保最小为0
        result[item.itemType] = max(0, ceil(amount))
    
    return result
```

### 示例说明

**示例 1: 餐厅 2级 10游客**
- 等级倍率: 0.20
- 等级因子: 1 + (2-1) * 0.20 = 1.2
- 面包消耗: 2 * 10 * 1.2 = 24
- 肉类消耗: 1.5 * 10 * 1.2 = 18

**示例 2: 豪华旅馆 3级 5游客**
- 等级倍率: 0.25
- 等级因子: 1 + (3-1) * 0.25 = 1.5
- 柴火消耗: 8 * 5 * 1.5 = 60
- 水消耗: 10 * 5 * 1.5 = 75

---

## 招募成功率计算

### 公式

```
rate = baseRate + satisfactionBonus + rarityModifier + stayDaysBonus
```

### 参数说明

| 参数 | 说明 | 值 |
|------|------|-----|
| `baseRate` | 基础成功率 | 0.3 (30%) |
| `satisfactionBonus` | 满意度加成 | (satisfaction - 80) * 0.02 |
| `rarityModifier` | 稀有度修正 | R=+0.1, SR=0, SSR=-0.1, UR=-0.2 |
| `stayDaysBonus` | 停留天数加成 | (stayDays - 2) * 0.05 |

### 伪代码

```
function calculateRecruitmentSuccessRate(visitor):
    baseRate = 0.3
    
    // 满意度加成
    excessSatisfaction = max(0, visitor.satisfaction - 80)
    satisfactionBonus = excessSatisfaction * 0.02
    
    // 稀有度修正
    rarityModifiers = {
        'R': 0.1,
        'SR': 0,
        'SSR': -0.1,
        'UR': -0.2
    }
    rarityModifier = rarityModifiers[visitor.rarity] || 0
    
    // 停留天数加成
    extraDays = visitor.stayDays - 2
    stayDaysBonus = extraDays * 0.05
    
    // 计算总成功率
    rate = baseRate + satisfactionBonus + rarityModifier + stayDaysBonus
    
    // 限制在0-1之间
    return max(0, min(1, rate))
```

### 示例说明

**示例 1: 普通游客**
- 满意度: 90
- 稀有度: R
- 停留天数: 3
- 计算: 0.3 + (90-80)*0.02 + 0.1 + (3-2)*0.05 = 0.3 + 0.2 + 0.1 + 0.05 = 0.65 (65%)

**示例 2: 传说游客**
- 满意度: 95
- 稀有度: UR
- 停留天数: 5
- 计算: 0.3 + (95-80)*0.02 + (-0.2) + (5-2)*0.05 = 0.3 + 0.3 - 0.2 + 0.15 = 0.55 (55%)

**示例 3: 满意度不足**
- 满意度: 75
- 稀有度: SR
- 停留天数: 2
- 计算: 0.3 + 0 + 0 + 0 = 0.3 (30%)

---

## 起始薪资计算

### 公式

```
salary = baseSalary + rarityBonus + levelBonus + traitBonus
```

### 参数说明

| 参数 | 说明 | 值 |
|------|------|-----|
| `baseSalary` | 基础薪资 | 10 |
| `rarityBonus` | 稀有度薪资加成 | (minSalary + maxSalary) / 2 |
| `levelBonus` | 等级加成 | (level - 1) * 2 |
| `traitBonus` | 特质加成 | traits.length |

### 各稀有度薪资范围

| 稀有度 | minSalary | maxSalary | 平均加成 |
|--------|-----------|-----------|----------|
| R | 4 | 8 | 6 |
| SR | 6 | 12 | 9 |
| SSR | 8 | 16 | 12 |
| UR | 12 | 24 | 18 |

### 伪代码

```
function calculateStartingSalary(visitor):
    baseSalary = 10
    
    // 稀有度薪资加成
    rarityConfig = RARITY_CONFIG[visitor.rarity]
    if rarityConfig:
        rarityBonus = (rarityConfig.minSalary + rarityConfig.maxSalary) / 2
        baseSalary = baseSalary + rarityBonus
    
    // 等级加成
    level = visitor.rpg?.level || 1
    levelBonus = (level - 1) * 2
    baseSalary = baseSalary + levelBonus
    
    // 特质加成
    traitBonus = visitor.traits?.length || 0
    baseSalary = baseSalary + traitBonus
    
    return floor(baseSalary)
```

### 示例说明

**示例 1: 普通游客 1级**
- 特质: 0个
- 计算: 10 + 6 + 0 + 0 = 16

**示例 2: 史诗游客 5级**
- 特质: 2个
- 计算: 10 + 12 + (5-1)*2 + 2 = 10 + 12 + 8 + 2 = 32

**示例 3: 传说游客 10级**
- 特质: 3个
- 计算: 10 + 18 + (10-1)*2 + 3 = 10 + 18 + 18 + 3 = 49

---

## 存储容量计算

### 公式

```
capacity = baseCapacity * (1 + (level - 1) * growthRate)
```

### 参数说明

| 参数 | 说明 | 值 |
|------|------|-----|
| `baseCapacity` | 基础容量 | 按分类不同 |
| `level` | 建筑等级 | 1-5 |
| `growthRate` | 每级增长率 | 0.2 (20%) |

### 各分类基础容量

| 分类 | baseCapacity |
|------|--------------|
| ACCOMMODATION (住宿) | 500 |
| FOOD (餐饮) | 300 |
| SHOPPING (购物) | 400 |

### 伪代码

```
function calculateStorageCapacity(buildingType, level):
    category = getBuildingCategory(buildingType)
    
    baseCapacity = {
        'ACCOMMODATION': 500,
        'FOOD': 300,
        'SHOPPING': 400
    }[category]
    
    // 每升一级增加20%容量
    multiplier = 1 + (level - 1) * 0.2
    
    return floor(baseCapacity * multiplier)
```

### 示例说明

**示例 1: 餐厅 1级**
- 分类: FOOD
- 计算: 300 * (1 + 0) = 300

**示例 2: 餐厅 3级**
- 分类: FOOD
- 计算: 300 * (1 + 2 * 0.2) = 300 * 1.4 = 420

**示例 3: 豪华旅馆 5级**
- 分类: ACCOMMODATION
- 计算: 500 * (1 + 4 * 0.2) = 500 * 1.8 = 900
