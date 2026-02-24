# 科技系统优化任务列表

## 阶段1: 数据结构扩展

- [x] **Task 1.1**: 扩展科技数据类型定义
  - [x] 在 `type/systems.ts` 中添加 `TechEra` 类型
  - [x] 扩展 `TechNode` 接口，添加 `era`, `position`, `researchCost`, `researchDuration` 字段
  - [x] 添加 `ResearchProgress` 接口定义
  - [x] 添加 `ResearchPointsState` 接口定义

- [x] **Task 1.2**: 扩展游戏状态类型
  - [x] 在 `type/state.ts` 的 `GameState` 中添加 `currentResearch` 字段
  - [x] 添加 `researchPoints` 字段
  - [x] 确保向后兼容旧存档

- [x] **Task 1.3**: 更新科技数据配置
  - [x] 在 `data/techData.ts` 中为所有科技添加时代分类
  - [x] 为所有科技添加网格位置坐标
  - [x] 为所有科技添加研究成本和时长
  - [x] 按时代重新组织科技数据

## 阶段2: 研究系统逻辑

- [x] **Task 2.1**: 实现研究进度系统
  - [x] 创建 `systems/researchSystem.ts`
  - [x] 实现 `startResearch(techId, state)` 函数
  - [x] 实现 `cancelResearch(state)` 函数
  - [x] 实现 `processDailyResearch(state)` 函数
  - [x] 实现 `completeResearch(state)` 函数

- [x] **Task 2.2**: 实现研究点数系统
  - [x] 在 `systems/researchSystem.ts` 中实现 `calculateDailyResearchPoints(state)` 函数
  - [x] 实现 `spendResearchPoints(amount, state)` 函数
  - [x] 实现 `addResearchPoints(amount, state)` 函数
  - [x] 集成到每日循环处理

- [x] **Task 2.3**: 集成到游戏主循环
  - [x] 在 `hooks/useGameLoop.ts` 中添加研究进度处理
  - [x] 在每日结算时更新研究进度
  - [x] 研究完成时触发效果应用

## 阶段3: 科技树可视化组件

- [x] **Task 3.1**: 创建科技树网格组件
  - [x] 创建 `components/screens/tech/TechTreeGrid.tsx`
  - [x] 实现网格布局（横向时代、纵向分类）
  - [x] 实现科技节点卡片组件
  - [x] 实现节点间连线（SVG）
  - [x] 实现拖拽和缩放功能

- [x] **Task 3.2**: 创建科技节点组件
  - [x] 创建 `components/screens/tech/TechNodeCard.tsx`
  - [x] 实现四种状态样式（已解锁、研究中、可研究、锁定）
  - [x] 实现悬停效果和点击交互
  - [x] 实现研究进度条显示

- [x] **Task 3.3**: 创建科技连线组件
  - [x] 创建 `components/screens/tech/TechConnection.tsx`
  - [x] 使用SVG绘制箭头连线
  - [x] 根据科技状态显示不同连线颜色
  - [x] 实现连线动画效果

## 阶段4: UI布局重构

- [x] **Task 4.1**: 重构科技树主视图
  - [x] 修改 `components/screens/TechTreeView.tsx`
  - [x] 实现三栏布局（左导航、中网格、右详情）
  - [x] 参考 `FacilityManager.tsx` 的布局结构
  - [x] 确保响应式设计

- [x] **Task 4.2**: 重构左侧导航栏
  - [x] 修改 `components/screens/tech/TechTreeSidebar.tsx`
  - [x] 参考 `WorkerList.tsx` 的样式
  - [x] 实现分类折叠/展开
  - [x] 显示每个分类的研究进度

- [x] **Task 4.3**: 重构右侧详情面板
  - [x] 修改 `components/screens/tech/TechDetailPanel.tsx`
  - [x] 参考 `FacilityManager.tsx` 的 Inspector 样式
  - [x] 实现效果预览区域
  - [x] 实现研究进度显示
  - [x] 实现研究操作按钮

## 阶段5: 效果反馈系统

- [x] **Task 5.1**: 创建效果预览组件
  - [x] 集成到 `TechDetailPanel.tsx` 中
  - [x] 显示解锁建筑列表
  - [x] 显示解锁机制说明
  - [x] 显示数值加成对比

- [ ] **Task 5.2**: 创建研究完成弹窗
  - [ ] 创建 `components/screens/tech/ResearchCompleteModal.tsx`
  - [ ] 显示研究完成的科技信息
  - [ ] 显示解锁内容列表
  - [ ] 提供跳转到相关功能的按钮

- [ ] **Task 5.3**: 创建科技推荐组件
  - [ ] 创建 `components/screens/tech/TechRecommendation.tsx`
  - [ ] 实现推荐算法
  - [ ] 显示推荐理由
  - [ ] 提供一键研究功能

## 阶段6: 样式统一与测试

- [x] **Task 6.1**: 统一视觉风格
  - [x] 与 `WorkerList.tsx` 样式对齐
  - [x] 与 `FacilityManager.tsx` 配色对齐
  - [x] 统一间距、圆角、字体
  - [x] 统一状态标签颜色编码

- [x] **Task 6.2**: 功能测试
  - [x] 测试研究流程（开始→进度→完成）
  - [x] 测试研究点数计算
  - [x] 测试科技效果应用
  - [ ] 测试存档/读档兼容性
  - [ ] 测试UI响应式布局

- [ ] **Task 6.3**: 性能优化
  - [ ] 优化科技树渲染性能
  - [ ] 使用 useMemo 缓存计算
  - [ ] 实现虚拟滚动（如果节点过多）
  - [ ] 优化SVG连线渲染

# Task Dependencies

- Task 1.1 → Task 1.3（数据类型定义后才能更新配置）
- Task 1.3 → Task 3.1（科技数据就绪后才能创建网格）
- Task 2.1 → Task 2.3（研究逻辑完成后才能集成主循环）
- Task 3.1 → Task 3.2 → Task 3.3（组件依赖）
- Task 3.x → Task 4.1（需要基础组件）
- Task 4.1 → Task 4.2 → Task 4.3（布局重构依赖）
- Task 4.3 → Task 5.1（详情面板完成后添加效果预览）
- Task 5.x → Task 6.x（功能完成后测试）
