# 文化政策系统任务列表

## 阶段1: 数据类型定义

- [ ] **Task 1.1**: 定义文化值状态类型
  - [ ] 在 `type/culture.ts` 中创建 `CultureState` 接口
  - [ ] 在 `type/culture.ts` 中创建 `CultureBuilding` 类型

- [ ] **Task 1.2**: 定义政策类型
  - [ ] 创建 `type/policy.ts`
  - [ ] 定义 `Policy`, `PolicyEffect`, `PolicyCategory` 接口
  - [ ] 定义 `ZonePolicy`, `ActivePolicy` 接口

- [ ] **Task 1.3**: 扩展游戏状态类型
  - [ ] 在 `type/state.ts` 中添加 `cultureState` 字段
  - [ ] 添加 `unlockedPolicies` 字段
  - [ ] 添加 `activePolicies` 字段

## 阶段2: 政策数据配置

- [ ] **Task 2.1**: 创建政策配置数据
  - [ ] 在 `data/policies.ts` 中定义所有政策
  - [ ] 包含5个分类（农业、工业、商业、居住、环境）
  - [ ] 每个分类3个政策

- [ ] **Task 2.2**: 创建文化建筑数据
  - [ ] 在 `data/buildings.ts` 中添加博物馆、剧院、文化广场
  - [ ] 设置文化值产出属性

- [ ] **Task 2.3**: 更新科技数据
  - [ ] 在 `data/techData.ts` 中添加"政策系统"科技节点
  - [ ] 解锁条件设置为"高等教育科技"

## 阶段3: 文化系统逻辑

- [ ] **Task 3.1**: 实现文化值计算
  - [ ] 创建 `systems/cultureSystem.ts`
  - [ ] 实现 `calculateDailyCultureIncome(state)` 函数

- [ ] **Task 3.2**: 实现政策效果计算
  - [ ] 创建 `systems/policySystem.ts`
  - [ ] 实现 `getZoneBonus(zoneId, stat, state)` 函数

- [ ] **Task 3.3**: 实现政策解锁/激活
  - [ ] 实现 `unlockPolicy(policyId, state)` 函数
  - [ ] 实现 `activatePolicy(policyId, zoneId, state)` 函数
  - [ ] 实现 `deactivatePolicy(policyId, zoneId, state)` 函数

## 阶段4: 游戏循环集成

- [ ] **Task 4.1**: 集成文化值每日产出
  - [ ] 在 `hooks/useGameLoop.ts` 中添加文化值处理
  - [ ] 每日根据建筑产出增加文化值

- [ ] **Task 4.2**: 集成政策效果计算
  - [ ] 在区域数值计算时应用政策加成
  - [ ] 确保效果正确叠加

## 阶段5: UI组件开发

- [ ] **Task 5.0**: 创建文化页面入口
  - [ ] 在顶部导航栏添加"文化"按钮
  - [ ] 按钮显示当前文化值数量
  - [ ] 点击跳转到政策管理页面

- [ ] **Task 5.1**: 创建政策管理面板
  - [ ] 创建 `components/screens/PolicyView.tsx`
  - [ ] 显示文化值和产出

- [ ] **Task 5.2**: 创建政策列表组件
  - [ ] 显示可用政策列表
  - [ ] 显示已解锁政策列表

- [ ] **Task 5.3**: 创建政策激活组件
  - [ ] 实现政策解锁按钮
  - [ ] 实现政策激活/停用按钮

## Task Dependencies

- Task 1.1 → Task 1.2 → Task 1.3
- Task 2.1 → Task 2.2 → Task 2.3
- Task 1.x → Task 2.x (类型定义完成后配置数据)
- Task 2.x → Task 3.x (数据完成后实现逻辑)
- Task 3.x → Task 4.x (逻辑完成后集成)
- Task 4.x → Task 5.x (集成完成后UI)
