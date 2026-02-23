# 游客系统Bug修复计划（基于代码分析）

## 分析发现的关键Bug

基于对代码的全面分析，发现以下需要修复的问题：

### Bug 1: 招募薪资计算错误 [P0]
**位置**: `systems/visitor/recruitmentSystem.ts` 第 147-163 行
**问题**: `RARITY_CONFIG` 中没有 `minSalary` 和 `maxSalary` 字段，导致 `NaN`
```typescript
// 错误代码
const rarityConfig = RARITY_CONFIG[visitor.rarity];
const raritySalaryBonus = (rarityConfig.minSalary + rarityConfig.maxSalary) / 2; // NaN
```

### Bug 2: 库存系统使用硬编码默认值 [P0]
**位置**: `systems/visitor/inventorySystem.ts` 第 442-443 行
**问题**: 建筑等级和游客数使用硬编码默认值，导致消耗计算失效
```typescript
const buildingLevel = 1; // 硬编码
const visitorCount = 0;  // 硬编码
```

### Bug 3: 游客AI行为状态更新问题 [P0]
**位置**: `systems/visitor/visitorAI.ts` 第 56-66 行
**问题**: `executeBehaviorTree` 修改了对象但返回值未被使用，状态更新不完整

### Bug 4: 游客经济结算重复累加 [P0]
**位置**: `systems/visitor/visitorEconomy.ts`
**问题**: 游客 `moneySpent` 被重复累加，收入计算不准确

### Bug 5: 建筑存储区未初始化 [P1]
**位置**: 消费建筑建造时
**问题**: 建筑存储区 `buildingStorages` 在建筑建造时未自动创建

### Bug 6: 游客系统未正确集成到主循环 [P1]
**位置**: `hooks/useGameLoop.ts`
**问题**: 游客系统每日循环调用可能存在时序问题

---

## 修复方案

### 修复1: 招募薪资计算

**文件**: `systems/visitor/recruitmentSystem.ts`

```typescript
// 修复 calculateStartingSalary 函数
export function calculateStartingSalary(visitor: VisitorData): number {
    // 基础薪资
    let baseSalary = 10;
    
    // 根据稀有度调整 - 修复：使用正确的配置字段
    const raritySalaryMap: Record<string, number> = {
        'R': 6,
        'SR': 9,
        'SSR': 12,
        'UR': 18
    };
    baseSalary += raritySalaryMap[visitor.rarity] || 6;
    
    // 根据等级调整
    const level = visitor.rpg?.level || 1;
    baseSalary += (level - 1) * 2;
    
    // 特质加成
    baseSalary += (visitor.traits?.length || 0);
    
    return Math.floor(baseSalary);
}
```

### 修复2: 库存系统动态获取数据

**文件**: `systems/visitor/inventorySystem.ts`

```typescript
// 修改 processDailyConsumption 函数
export function processDailyConsumption(
    state: GameState,
    buildingId: string
): ConsumptionResult {
    // ... 查找建筑存储区 ...
    
    // 从state.grid获取建筑数据
    let buildingLevel = 1;
    let visitorCount = 0;
    
    for (const row of state.grid) {
        for (const cell of row) {
            if (cell.id === buildingId) {
                buildingLevel = cell.level || 1;
                // 统计建筑中的游客数
                visitorCount = state.visitors?.filter(
                    v => v.currentLocation === buildingId
                ).length || 0;
                break;
            }
        }
    }
    
    const requirements = calculateDailyConsumption(
        buildingType, 
        visitorCount,  // 使用实际游客数
        buildingLevel  // 使用实际等级
    );
    
    // ... 其余逻辑
}
```

### 修复3: 游客AI行为状态更新

**文件**: `systems/visitor/visitorAI.ts`

```typescript
// 修复 processVisitorAI 函数
export function processVisitorAI(state: GameState): GameState {
    let visitors = [...(state.visitors || [])];
    const logs: string[] = [];
    const leavingVisitors: string[] = [];

    visitors = visitors.map(visitor => {
        // 更新停留天数
        const updatedVisitor = { ...visitor, stayDays: visitor.stayDays + 1 };

        // 检查是否离开
        if (shouldLeave(updatedVisitor)) {
            logs.push(`${visitor.name} 结束了旅程，离开了农场`);
            leavingVisitors.push(visitor.id);
            return { ...updatedVisitor, currentActivity: 'LEAVING' as VisitorActivity };
        }

        // 执行行为树 - 修复：使用返回值
        const behaviorTree = buildBehaviorTree();
        const behaviorResult = executeBehaviorTree(behaviorTree, updatedVisitor, state);
        
        // 如果行为树执行成功，使用更新后的状态
        if (behaviorResult && behaviorResult.visitor) {
            Object.assign(updatedVisitor, behaviorResult.visitor);
        }

        // 更新满意度 - 修复：确保应用到正确的对象
        const satisfactionChange = calculateSatisfactionChange(updatedVisitor, state);
        updatedVisitor.satisfaction = Math.max(0, Math.min(100,
            updatedVisitor.satisfaction + satisfactionChange
        ));

        return updatedVisitor;
    }).filter(v => v.currentActivity !== 'LEAVING');

    // ... 返回更新后的状态
}
```

### 修复4: 游客经济结算

**文件**: `systems/visitor/visitorEconomy.ts`

```typescript
// 修复 calculateVisitorSpending 函数
export function calculateVisitorSpending(state: GameState): { 
    revenue: number; 
    spendingLogs: string[] 
} {
    let totalRevenue = 0;
    const logs: string[] = [];
    
    const visitors = state.visitors || [];
    
    visitors.forEach(visitor => {
        if (visitor.currentLocation) {
            // 计算当日消费（不修改游客状态）
            const spending = calculateSingleVisitorSpending(visitor, state);
            const adjustedSpending = Math.floor(spending * REVENUE_MULTIPLIER);
            totalRevenue += adjustedSpending;
            
            // 修复：不修改 visitor.moneySpent，让经济系统单独追踪
            if (adjustedSpending > 0) {
                logs.push(`${visitor.name} 消费 ${adjustedSpending}G`);
            }
        }
    });
    
    return { revenue: totalRevenue, spendingLogs: logs };
}
```

### 修复5: 建筑存储区初始化

**文件**: `systems/buildingSystem.ts` 或 `hooks/useBuildingManager.ts`

在建筑建造完成时自动创建存储区：

```typescript
// 在建造完成处理中添加
import { createBuildingStorage } from '../systems/visitor/logisticsSystem';

// 处理建造完成
function handleBuildComplete(cell: CellData, state: GameState) {
    // ... 现有逻辑
    
    // 如果是消费建筑，创建存储区
    const consumerTypes = ['HOTEL_1', 'HOTEL_2', 'HOTEL_3', 'RESTAURANT', 
                          'SNACK_STAND', 'TAVERN', 'EQUIPMENT_SHOP', 'SOUVENIR_SHOP'];
    if (consumerTypes.includes(cell.type)) {
        createBuildingStorage(state, cell.id, cell.type as any, cell.level || 1);
    }
    
    // ...
}
```

### 修复6: 主循环集成优化

**文件**: `hooks/useGameLoop.ts`

```typescript
// 确保游客系统在正确的时机调用
const runSimulation = async (environmentState: EnvironmentState) => {
    // ... 前面的步骤
    
    // 11. VISITOR SYSTEM DAILY CYCLE - 确保在物流计算之后
    nextState = processVisitorDailyCycle(nextState);
    
    // 12. Seasonal Report & Stats
    // ...
}
```

---

## 文件修改清单

| 文件 | 修改类型 | 修改内容 |
|------|---------|---------|
| `systems/visitor/recruitmentSystem.ts` | 修复 | `calculateStartingSalary` 函数 |
| `systems/visitor/inventorySystem.ts` | 修复 | `processDailyConsumption` 动态获取数据 |
| `systems/visitor/visitorAI.ts` | 修复 | `processVisitorAI` 状态更新逻辑 |
| `systems/visitor/visitorEconomy.ts` | 修复 | `calculateVisitorSpending` 避免重复累加 |
| `systems/visitor/logisticsSystem.ts` | 新增 | 导出 `createBuildingStorage` 函数 |
| `systems/buildingSystem.ts` | 修改 | 建造完成时创建存储区 |
| `hooks/useGameLoop.ts` | 优化 | 确保游客系统调用时序 |

---

## 验证清单

- [ ] 招募薪资计算正确，无 NaN
- [ ] 库存消耗基于实际游客数和建筑等级
- [ ] 游客AI行为正确更新状态
- [ ] 经济结算无重复累加
- [ ] 消费建筑自动创建存储区
- [ ] 游客系统在主循环中正确执行
- [ ] TypeScript 编译无错误
- [ ] 游戏运行无异常

---

## 实施顺序

1. **修复1** - 招募薪资计算（影响招募功能）
2. **修复4** - 经济结算（影响收入计算）
3. **修复2** - 库存系统（影响消耗计算）
4. **修复3** - 游客AI（影响游客行为）
5. **修复5** - 存储区初始化（影响新建筑）
6. **修复6** - 主循环集成（确保执行顺序）
