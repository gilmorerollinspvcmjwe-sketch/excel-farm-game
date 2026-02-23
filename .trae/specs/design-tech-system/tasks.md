# 科技系统开发任务

## 阶段1: 核心类型与数据定义

- [x] **Task 1.1**: 扩展科技类型定义
  - [x] 修改 `type/systems.ts` 中的 `TechNode` 接口
  - [x] 添加 `TechCategory` 枚举类型
  - [x] 添加 `TechEffect` 联合类型
  - [x] 添加 `TechCost` 接口

- [x] **Task 1.2**: 定义完整科技树数据
  - [x] 在 `data/techData.ts` 创建新的科技数据文件
  - [x] 实现基础农业分支（6个科技）
  - [x] 实现工业生产分支（4个科技）
  - [x] 实现基础建设分支（5个科技）
  - [x] 实现商业贸易分支（5个科技）
  - [x] 实现社会文化分支（5个科技）
  - [x] 实现探索冒险分支（5个科技）
  - [x] 确保与现有4个科技节点兼容

## 阶段2: 科技效果系统

- [x] **Task 2.1**: 实现科技效果处理器
  - [x] 创建 `systems/techEffects.ts` 文件
  - [x] 实现 `UNLOCK_BUILDING` 效果处理
  - [x] 实现 `GLOBAL_BONUS` 效果处理
  - [x] 实现 `CATEGORY_BONUS` 效果处理
  - [x] 实现 `UNLOCK_RECIPE` 效果处理
  - [x] 实现 `UNLOCK_MECHANIC` 效果处理
  - [x] 实现 `PASSIVE_INCOME` 效果处理

- [x] **Task 2.2**: 集成被动加成到游戏系统
  - [x] 修改 `type/state.ts` 添加 `techBonuses`、`unlockedMechanics`、`passiveIncome` 字段
  - [x] 提供 `getGlobalBonus`、`getCategoryBonus` 等辅助函数
  - [x] 提供 `isMechanicUnlocked` 检查函数
  - [x] 提供 `processPassiveIncome` 每日处理函数

## 阶段3: 科技解锁逻辑增强

- [x] **Task 3.1**: 扩展科技解锁系统
  - [x] 修改 `systems/techSystem.ts`
  - [x] 添加研究点数成本检查
  - [x] 添加特殊材料成本检查
  - [x] 实现互斥科技检查逻辑
  - [x] 实现科技效果应用逻辑
  - [x] 添加科技解锁事件日志

- [x] **Task 3.2**: 添加研究点数资源
  - [x] 研究点数已作为可选成本类型添加到 `TechCost`
  - [x] 研究点数检查逻辑已实现在 `canUnlockTech`
  - [x] 研究点数扣除逻辑已实现在 `unlockTech`

## 阶段4: 科技树UI

- [ ] **Task 4.1**: 创建科技树组件
  - [ ] 创建 `components/ui/TechTree.tsx`
  - [ ] 实现科技节点可视化组件
  - [ ] 实现科技连线渲染
  - [ ] 实现不同状态的样式（已解锁/可解锁/锁定）

- [ ] **Task 4.2**: 创建科技详情面板
  - [ ] 创建 `components/ui/TechDetailPanel.tsx`
  - [ ] 显示科技名称、描述、成本
  - [ ] 显示科技效果列表
  - [ ] 显示前置科技要求
  - [ ] 实现解锁确认对话框

- [ ] **Task 4.3**: 创建科技树容器
  - [ ] 创建 `components/screens/TechTreeView.tsx`
  - [ ] 集成科技树和详情面板
  - [ ] 实现科技分类筛选
  - [ ] 实现科技树缩放和拖拽
  - [ ] 添加到主游戏界面导航

## 阶段5: 集成与测试

- [ ] **Task 5.1**: 系统集成
  - [ ] 修改 `App.tsx` 添加科技树视图路由
  - [ ] 修改 `components/ui/Ribbon.tsx` 添加科技按钮
  - [ ] 确保科技效果在游戏循环中正确应用
  - [ ] 确保科技解锁状态正确保存和加载

- [ ] **Task 5.2**: 测试验证
  - [ ] 测试所有科技节点可正常解锁
  - [ ] 测试科技效果正确应用
  - [ ] 测试互斥科技逻辑
  - [ ] 测试科技UI交互
  - [ ] 测试存档/读档功能

## 阶段6: 平衡调整

- [ ] **Task 6.1**: 科技成本平衡
  - [ ] 调整各科技的成本数值
  - [ ] 确保科技解锁节奏合理
  - [ ] 测试不同游戏风格下的科技选择

- [ ] **Task 6.2**: 科技效果平衡
  - [ ] 调整被动加成数值
  - [ ] 确保没有过强或过弱的科技
  - [ ] 测试科技组合效果

# Task Dependencies

- Task 1.1 → Task 1.2 (需要先定义类型)
- Task 1.2 → Task 2.1 (需要科技数据)
- Task 2.1 → Task 2.2 (需要效果处理器)
- Task 2.2 → Task 3.1 (需要集成到系统)
- Task 3.1 → Task 4.1 (需要解锁逻辑)
- Task 4.1 → Task 4.2 (需要科技树组件)
- Task 4.2 → Task 4.3 (需要详情面板)
- Task 4.3 → Task 5.1 (需要完整UI)
- Task 5.1 → Task 5.2 (需要集成完成)
- Task 5.2 → Task 6.1 (需要功能正常)
