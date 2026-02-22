
# Excel Farm 畜牧业 Bug 修复计划

## 概述
修复畜牧业系统中发现的 6 个关键 Bug（排除标签系统，因其从数据库读取），提升游戏稳定性和玩家体验。

## 待修复 Bug 清单

### Bug 2: 动物死亡后字段清理不一致 [P0]
**问题**: 自然死亡和屠宰死亡的字段清理逻辑不一致
- 自然死亡（寿终正寝）缺少 `manureCount` 和 `processingData` 清理
- 屠宰死亡清理更全面

**修复方案**:
- 在 `growthSystem.ts` 自然死亡逻辑中补充缺失的字段清理
- 统一使用相同的清理函数

**涉及文件**: `systems/simulation/growthSystem.ts`

---

### Bug 3: fedToday 状态重置逻辑问题 [P1]
**问题**: `fedToday` 重置时机在每日 tick 结束时，如果系统被多次调用可能导致逻辑混乱

**修复方案**:
- 确保 `fedToday` 重置逻辑只在每日 tick 结束时执行一次
- 添加保护机制防止重复处理

**涉及文件**: `systems/simulation/growthSystem.ts`

---

### Bug 6: 手动喂食饲料消耗硬编码 [P1]
**问题**: `interactionActions.ts:45` 中手动喂食只消耗 1 单位饲料，与 `feedConsumption` 配置不一致

**修复方案**:
- 修改 `handleFeed` 函数，使用 `itemDef.feedConsumption` 作为消耗量
- 确保手动喂食和自动喂食逻辑一致

**涉及文件**: `systems/actions/interactionActions.ts`

---

### Bug 8: troughCapacity 初始化缺失 [P2]
**问题**: 新建畜棚时未初始化 `troughCapacity`，依赖默认值

**修复方案**:
- 在建造畜棚时初始化 `troughCapacity` 为 20（或基于等级的值）
- 在 `gameData.ts` 的 BUILDINGS.BARN 定义中添加默认容量

**涉及文件**: `data/gameData.ts`, `systems/actions/constructionActions.ts`

---

### Bug 9: 动物命名功能未实现 [P2]
**问题**: `animalState.name` 字段存在但从未被设置或使用

**修复方案**:
- 在放置动物时生成随机名字或允许玩家命名
- 在 `SidebarInspector.tsx` 中显示和编辑动物名字
- 添加简单的命名 UI

**涉及文件**: `systems/actions/farmingActions.ts`, `components/ui/sidebar/SidebarInspector.tsx`

---

### Bug 10: 疾病系统预留但未实现 [P3]
**问题**: `sickness` 字段存在但没有任何逻辑使用

**修复方案**:
- 添加基础疾病机制：动物有概率生病，影响产出和健康
- 添加医疗治疗逻辑
- 与现有医疗站建筑联动

**涉及文件**: `systems/simulation/growthSystem.ts`, `type/buildings.ts`（如有需要）

---

## 实施顺序

1. **Bug 2** - 死亡清理一致性（稳定性）
2. **Bug 6** - 喂食消耗一致性（游戏平衡）
3. **Bug 3** - fedToday 逻辑（稳定性）
4. **Bug 8** - troughCapacity 初始化（代码质量）
5. **Bug 9** - 动物命名（用户体验）
6. **Bug 10** - 疾病系统（功能扩展）

## 测试计划

每个 Bug 修复后需要验证：
1. 编译无错误
2. 功能按预期工作
3. 不破坏现有存档兼容性
4. 边界情况处理正确

## 风险与注意事项

1. **向后兼容性**: 修改数据结构时要确保旧存档能正常加载
2. **数值平衡**: 修复喂食消耗后，需要重新平衡经济系统
3. **UI 一致性**: 新增的命名功能要符合 Excel 风格

## 排除项

**Bug 4** - 动物标签系统：该功能从数据库读取配置，无需修复 data 文件。

