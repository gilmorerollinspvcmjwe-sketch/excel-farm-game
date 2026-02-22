# 游客招募系统实现任务列表

## 任务依赖关系图

```
Phase 1: 核心数据结构与类型定义
├── Task 1: 定义游客消耗物品类型
├── Task 2: 设计建筑存储区数据结构
└── Task 3: 扩展游客招募相关类型

Phase 2: 核心逻辑系统实现
├── Task 4: 实现招募逻辑系统
├── Task 5: 实现库存管理系统
└── Task 6: 实现建筑物流系统

Phase 3: 系统集成与Hook封装
├── Task 7: 创建useVisitorManagement Hook
└── Task 8: 集成到游戏主循环

Phase 4: UI界面开发
├── Task 9: 开发招募面板组件
├── Task 10: 开发游客详情弹窗
└── Task 11: 开发库存管理界面

Phase 5: 测试与文档
├── Task 12: 编写单元测试
├── Task 13: 编写集成测试
└── Task 14: 编写技术文档
```

---

## Phase 1: 核心数据结构与类型定义

### Task 1: 定义游客消耗物品类型
**优先级**: P0  
**依赖**: None  
**预计工时**: 2小时

**描述**:  
明确游客建筑（餐厅、小吃摊、酒馆）消耗的物品类型，确保与ItemType枚举一致。

**具体步骤**:
1. 分析各游客建筑的消耗需求
   - 餐厅: 需要哪些食材（面包、肉类、蔬菜等）
   - 小吃摊: 需要哪些物品
   - 酒馆: 需要哪些饮品
2. 检查ItemType枚举，添加缺失的物品类型
3. 在consumerBuildings.ts中定义每个建筑的消耗配置
4. 定义消耗数量计算公式

**验收标准**:
- [ ] 所有游客建筑消耗物品类型已定义
- [ ] ItemType枚举包含所有需要的物品
- [ ] 消耗配置与建筑功能匹配
- [ ] TypeScript编译无错误

**输出文件**:
- `type/enums.ts` (修改)
- `data/consumerBuildings.ts` (修改)

---

### Task 2: 设计建筑存储区数据结构
**优先级**: P0  
**依赖**: Task 1  
**预计工时**: 2小时

**描述**:  
设计每个游客建筑的独立存储区域数据结构，支持多种物品的存储管理。

**具体步骤**:
1. 定义BuildingStorage接口
   - storageId: 存储区ID
   - buildingId: 关联建筑ID
   - items: 存储的物品列表
   - capacity: 存储容量
   - lastRestock: 上次补货时间
2. 定义StoredItem接口
   - itemType: 物品类型
   - quantity: 数量
   - maxQuantity: 最大存储量
3. 定义补货策略类型
4. 在CellData中添加storage字段

**验收标准**:
- [ ] BuildingStorage接口定义完整
- [ ] StoredItem接口定义完整
- [ ] 与CellData正确关联
- [ ] 支持扩展其他存储策略

**输出文件**:
- `type/visitor.ts` (修改)
- `type/buildings.ts` (修改)

---

### Task 3: 扩展游客招募相关类型
**优先级**: P0  
**依赖**: None  
**预计工时**: 1.5小时

**描述**:  
扩展类型定义，支持完整的招募流程和限制条件。

**具体步骤**:
1. 扩展RecruitCandidate接口
   - 添加requiredGold: 所需金币
   - 添加dailyRecruitLimit: 每日招募限制
2. 定义RecruitmentResult类型
   - success: 是否成功
   - message: 结果消息
   - worker: 转换后的员工
3. 定义RecruitmentConfig配置
   - maxDailyRecruits: 每日最大招募数
   - maxConcurrentRecruits: 同时最大招募数
4. 定义招募错误类型

**验收标准**:
- [ ] 所有招募相关类型定义完整
- [ ] 类型导出正确
- [ ] 与现有类型无冲突

**输出文件**:
- `type/visitor.ts` (修改)
- `type/systems.ts` (修改)

---

## Phase 2: 核心逻辑系统实现

### Task 4: 实现招募逻辑系统
**优先级**: P0  
**依赖**: Task 3  
**预计工时**: 4小时

**描述**:  
实现完整的游客招募逻辑，包括条件检查、成本计算、状态转换。

**具体步骤**:
1. 创建 `systems/visitor/recruitmentSystem.ts`
2. 实现条件检查函数
   - checkRecruitmentEligibility(): 检查游客是否可招募
   - checkPlayerRequirements(): 检查玩家是否满足条件
3. 实现成本计算函数
   - calculateRecruitmentCost(): 计算招募成本
   - calculateStartingSalary(): 计算起始薪资
4. 实现招募处理函数
   - processRecruitment(): 处理招募流程
   - convertVisitorToWorker(): 游客转员工
5. 实现招募限制检查
   - checkDailyRecruitLimit(): 检查每日限制
   - checkConcurrentRecruitLimit(): 检查同时招募限制

**核心算法**:
```typescript
// 招募成本计算
function calculateRecruitmentCost(visitor: VisitorData): number {
  const baseCost = 100;
  const rarityMultiplier = {
    'R': 1, 'SR': 1.5, 'SSR': 2.5, 'UR': 5
  };
  const traitCost = visitor.traits.length * 50;
  const levelCost = (visitor.rpg.level - 1) * 30;
  
  return baseCost * rarityMultiplier[visitor.rarity] + traitCost + levelCost;
}
```

**验收标准**:
- [ ] 所有招募条件正确检查
- [ ] 成本计算准确
- [ ] 状态转换正确
- [ ] 限制条件生效
- [ ] 错误处理完善

**输出文件**:
- `systems/visitor/recruitmentSystem.ts` (新建)

---

### Task 5: 实现库存管理系统
**优先级**: P0  
**依赖**: Task 1, Task 2  
**预计工时**: 5小时

**描述**:  
实现游客消耗物品的库存检查与扣减机制，确保消耗真实来源于玩家仓库。

**具体步骤**:
1. 创建 `systems/visitor/inventorySystem.ts`
2. 实现消耗计算函数
   - calculateDailyConsumption(): 计算每日消耗
   - getBuildingConsumption(): 获取建筑消耗配置
3. 实现库存检查函数
   - checkPlayerInventory(): 检查玩家仓库库存
   - calculateInventoryShortage(): 计算库存缺口
4. 实现库存扣减函数
   - deductFromPlayerInventory(): 从玩家仓库扣减
   - deductFromBuildingStorage(): 从建筑存储区扣减
5. 实现服务质量计算
   - calculateServiceQuality(): 根据库存充足度计算
   - applyServiceQualityPenalty(): 应用服务质量惩罚

**核心算法**:
```typescript
// 服务质量计算
function calculateServiceQuality(
  required: Record<ItemType, number>,
  available: Record<ItemType, number>
): number {
  let totalRatio = 0;
  let itemCount = 0;
  
  for (const [item, requiredQty] of Object.entries(required)) {
    const availableQty = available[item] || 0;
    const ratio = Math.min(1, availableQty / requiredQty);
    totalRatio += ratio;
    itemCount++;
  }
  
  return (totalRatio / itemCount) * 100; // 0-100%
}
```

**验收标准**:
- [ ] 消耗计算准确
- [ ] 库存检查正确
- [ ] 扣减逻辑正确
- [ ] 服务质量计算正确
- [ ] 库存不足时正确处理
- [ ] 日志记录完整

**输出文件**:
- `systems/visitor/inventorySystem.ts` (新建)

---

### Task 6: 实现建筑物流系统
**优先级**: P0  
**依赖**: Task 2, Task 5  
**预计工时**: 5小时

**描述**:  
实现游客建筑的独立存储区域和自动补货逻辑。

**具体步骤**:
1. 创建 `systems/visitor/logisticsSystem.ts`
2. 实现存储区初始化
   - initializeBuildingStorage(): 初始化建筑存储区
   - calculateStorageCapacity(): 计算存储容量
3. 实现自动补货逻辑
   - checkRestockNeeded(): 检查是否需要补货
   - performRestock(): 执行补货操作
   - calculateRestockAmount(): 计算补货数量
4. 实现消耗管理
   - consumeItems(): 消耗存储区物品
   - updateStorageStatus(): 更新存储区状态
5. 实现补货策略
   - thresholdRestock(): 阈值触发补货
   - scheduledRestock(): 定时补货

**核心算法**:
```typescript
// 自动补货逻辑
function performRestock(
  buildingId: string,
  playerInventory: Inventory,
  buildingStorage: BuildingStorage
): RestockResult {
  const neededItems = calculateNeededItems(buildingStorage);
  const restockableItems = {};
  
  for (const [item, needed] of Object.entries(neededItems)) {
    const available = playerInventory.getItemQuantity(item);
    const transferable = Math.min(needed, available);
    
    if (transferable > 0) {
      playerInventory.removeItem(item, transferable);
      buildingStorage.addItem(item, transferable);
      restockableItems[item] = transferable;
    }
  }
  
  return {
    success: Object.keys(restockableItems).length > 0,
    transferred: restockableItems,
    shortages: calculateShortages(neededItems, restockableItems)
  };
}
```

**验收标准**:
- [ ] 存储区初始化正确
- [ ] 自动补货逻辑正确
- [ ] 消耗管理正确
- [ ] 补货策略生效
- [ ] 建筑等级影响容量
- [ ] 日志记录完整

**输出文件**:
- `systems/visitor/logisticsSystem.ts` (新建)

---

## Phase 3: 系统集成与Hook封装

### Task 7: 创建useVisitorManagement Hook
**优先级**: P1  
**依赖**: Task 4, Task 5, Task 6  
**预计工时**: 4小时

**描述**:  
创建统一的游客管理Hook，封装所有游客相关操作。

**具体步骤**:
1. 创建 `hooks/useVisitorManagement.ts`
2. 实现招募相关函数
   - recruitVisitor(): 招募游客
   - getRecruitableVisitors(): 获取可招募游客
   - checkRecruitmentRequirements(): 检查招募条件
3. 实现库存管理函数
   - getBuildingInventory(): 获取建筑库存
   - manualRestock(): 手动补货
   - getInventoryStatus(): 获取库存状态
4. 实现统计查询函数
   - getVisitorStats(): 获取游客统计
   - getEconomyReport(): 获取经济报表
5. 集成到useGameState

**验收标准**:
- [ ] Hook创建成功
- [ ] 所有操作函数封装完整
- [ ] 与游戏状态正确集成
- [ ] 返回数据类型正确
- [ ] 错误处理完善

**输出文件**:
- `hooks/useVisitorManagement.ts` (新建)

---

### Task 8: 集成到游戏主循环
**优先级**: P1  
**依赖**: Task 7  
**预计工时**: 3小时

**描述**:  
将游客招募、库存、物流系统集成到游戏主循环。

**具体步骤**:
1. 修改 `systems/visitor/index.ts`
   - 导入新系统
   - 更新processVisitorDailyCycle流程
2. 修改 `hooks/useGameLoop.ts`
   - 在每日循环中调用库存检查
   - 在每日循环中调用自动补货
3. 修改 `App.tsx`
   - 实现handleRecruitVisitor函数
   - 传递给VisitorManagement组件
4. 更新GameState类型
   - 添加buildingStorages字段

**验收标准**:
- [ ] 每日循环正确调用新系统
- [ ] 招募流程完整可用
- [ ] 库存扣减正确执行
- [ ] 自动补货正常触发
- [ ] 游戏运行稳定

**输出文件**:
- `systems/visitor/index.ts` (修改)
- `hooks/useGameLoop.ts` (修改)
- `App.tsx` (修改)
- `type/state.ts` (修改)

---

## Phase 4: UI界面开发

### Task 9: 开发招募面板组件
**优先级**: P1  
**依赖**: Task 7  
**预计工时**: 5小时

**描述**:  
创建直观的游客招募面板，展示可招募游客和相关信息。

**具体步骤**:
1. 创建 `components/visitor/RecruitmentPanel.tsx`
2. 设计面板布局
   - 可招募游客列表
   - 游客基本信息卡片
   - 招募成本显示
   - 招募按钮
3. 实现交互逻辑
   - 点击游客显示详情
   - 点击招募触发确认
   - 显示招募结果
4. 添加状态提示
   - 库存不足提示
   - 资金不足提示
   - 招募成功/失败提示
5. 响应式设计

**验收标准**:
- [ ] 面板UI符合Excel风格
- [ ] 可招募游客正确显示
- [ ] 招募交互完整
- [ ] 状态提示清晰
- [ ] 响应式布局正常

**输出文件**:
- `components/visitor/RecruitmentPanel.tsx` (新建)
- `components/visitor/RecruitmentPanel.module.css` (新建)

---

### Task 10: 开发游客详情弹窗
**优先级**: P1  
**依赖**: Task 9  
**预计工时**: 4小时

**描述**:  
创建游客详情弹窗，展示完整属性和招募信息。

**具体步骤**:
1. 创建 `components/visitor/VisitorDetailModal.tsx`
2. 设计弹窗布局
   - 头部：头像、姓名、稀有度
   - 基础信息：年龄、性别、性格
   - RPG属性：等级、技能
   - 特质列表
   - 简历信息
   - 招募成本详情
3. 实现交互
   - 打开/关闭动画
   - 招募按钮
   - 返回按钮
4. 添加到VisitorCard点击事件

**验收标准**:
- [ ] 弹窗UI符合Excel风格
- [ ] 信息展示完整
- [ ] 交互流畅
- [ ] 动画效果正常
- [ ] 响应式布局正常

**输出文件**:
- `components/visitor/VisitorDetailModal.tsx` (新建)
- `components/visitor/VisitorDetailModal.module.css` (新建)

---

### Task 11: 开发库存管理界面
**优先级**: P2  
**依赖**: Task 7  
**预计工时**: 4小时

**描述**:  
在建筑侧边栏添加库存管理界面，显示存储状态和补货功能。

**具体步骤**:
1. 修改 `components/ui/sidebar/SidebarConsumerBuilding.tsx`
2. 添加库存面板
   - 存储物品列表
   - 数量/容量显示
   - 库存进度条
   - 低库存警告
3. 添加补货功能
   - 补货按钮
   - 补货数量选择
   - 一键补货
4. 添加消耗统计
   - 今日消耗
   - 预计可用天数

**验收标准**:
- [ ] 库存面板UI清晰
- [ ] 存储状态正确显示
- [ ] 补货功能正常
- [ ] 警告提示明显
- [ ] 与建筑信息协调

**输出文件**:
- `components/ui/sidebar/SidebarConsumerBuilding.tsx` (修改)

---

## Phase 5: 测试与文档

### Task 12: 编写单元测试
**优先级**: P1  
**依赖**: Task 4, Task 5, Task 6  
**预计工时**: 5小时

**描述**:  
为核心逻辑系统编写单元测试，确保功能正确。

**具体步骤**:
1. 创建 `systems/visitor/__tests__/recruitmentSystem.test.ts`
   - 测试招募条件检查
   - 测试成本计算
   - 测试状态转换
2. 创建 `systems/visitor/__tests__/inventorySystem.test.ts`
   - 测试消耗计算
   - 测试库存扣减
   - 测试服务质量计算
3. 创建 `systems/visitor/__tests__/logisticsSystem.test.ts`
   - 测试存储区管理
   - 测试自动补货
   - 测试消耗管理

**测试用例示例**:
```typescript
describe('recruitmentSystem', () => {
  describe('calculateRecruitmentCost', () => {
    it('should calculate correct cost for R rarity visitor', () => {
      const visitor = createMockVisitor({ rarity: 'R', level: 1, traits: [] });
      expect(calculateRecruitmentCost(visitor)).toBe(100);
    });
    
    it('should calculate correct cost for UR rarity visitor with traits', () => {
      const visitor = createMockVisitor({ 
        rarity: 'UR', 
        level: 5, 
        traits: ['TRAIT_1', 'TRAIT_2'] 
      });
      expect(calculateRecruitmentCost(visitor)).toBe(500 + 100 + 120);
    });
  });
});
```

**验收标准**:
- [ ] 所有核心函数有测试覆盖
- [ ] 测试通过率100%
- [ ] 代码覆盖率>80%
- [ ] 边界条件测试完整

**输出文件**:
- `systems/visitor/__tests__/recruitmentSystem.test.ts` (新建)
- `systems/visitor/__tests__/inventorySystem.test.ts` (新建)
- `systems/visitor/__tests__/logisticsSystem.test.ts` (新建)

---

### Task 13: 编写集成测试
**优先级**: P1  
**依赖**: Task 12  
**预计工时**: 4小时

**描述**:  
编写端到端集成测试，验证完整流程。

**具体步骤**:
1. 创建 `__tests__/visitor-integration.test.ts`
2. 测试完整招募流程
   - 游客生成→满足条件→招募→转员工
3. 测试库存消耗流程
   - 建筑运营→消耗库存→服务质量变化→收入变化
4. 测试物流流程
   - 库存不足→自动补货→消耗→再补货
5. 测试边界条件
   - 库存为0
   - 金币不足
   - 招募上限

**验收标准**:
- [ ] 招募流程测试通过
- [ ] 库存流程测试通过
- [ ] 物流流程测试通过
- [ ] 边界条件测试通过
- [ ] 性能测试通过

**输出文件**:
- `__tests__/visitor-integration.test.ts` (新建)

---

### Task 14: 编写技术文档
**优先级**: P2  
**依赖**: Task 12, Task 13  
**预计工时**: 4小时

**描述**:  
编写完整的技术文档，包括数据结构设计、接口定义、核心算法说明。

**具体步骤**:
1. 编写数据结构设计文档
   - 类型定义说明
   - 数据结构图
   - 关系说明
2. 编写接口定义文档
   - API接口列表
   - 参数说明
   - 返回值说明
3. 编写核心算法说明
   - 招募成本计算
   - 服务质量计算
   - 自动补货算法
4. 编写测试用例文档
   - 测试场景说明
   - 预期结果
   - 实际结果

**文档结构**:
```
docs/visitor-system/
├── architecture.md      # 架构设计
├── data-structures.md   # 数据结构设计
├── api-reference.md     # 接口定义
├── algorithms.md        # 核心算法
└── test-cases.md        # 测试用例
```

**验收标准**:
- [ ] 所有文档完整
- [ ] 数据结构说明清晰
- [ ] 接口定义准确
- [ ] 算法说明易懂
- [ ] 测试用例覆盖全面

**输出文件**:
- `docs/visitor-system/architecture.md` (新建)
- `docs/visitor-system/data-structures.md` (新建)
- `docs/visitor-system/api-reference.md` (新建)
- `docs/visitor-system/algorithms.md` (新建)
- `docs/visitor-system/test-cases.md` (新建)

---

## 进度追踪

| Phase | 任务数 | 已完成 | 进度 |
|-------|--------|--------|------|
| Phase 1: 数据层 | 3 | 0 | 0% |
| Phase 2: 逻辑层 | 3 | 0 | 0% |
| Phase 3: 封装层 | 2 | 0 | 0% |
| Phase 4: UI层 | 3 | 0 | 0% |
| Phase 5: 测试文档 | 3 | 0 | 0% |
| **总计** | **14** | **0** | **0%** |

**预计总工时**: 47.5小时

---

## 风险与注意事项

1. **存档兼容性**: 新添加的存储区数据需要处理旧存档迁移
2. **性能影响**: 自动补货逻辑需要考虑性能，避免频繁检查
3. **平衡性**: 招募成本和物品消耗需要仔细调整，避免破坏游戏平衡
4. **用户体验**: 库存不足时的提示需要明显但不过度干扰

---

**文档版本**: v1.0  
**最后更新**: 2026-02-22  
**作者**: AI Assistant
