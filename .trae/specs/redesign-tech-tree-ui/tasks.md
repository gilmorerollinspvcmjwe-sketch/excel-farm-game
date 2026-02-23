# 科技树UI重构任务

## 阶段1: 建筑系统集成

- [x] **Task 1.1**: 建筑系统集成
  - [x] 修改 `data/buildings.ts`，为需要科技的建筑添加 `requiredTech` 字段
  - [x] 修改 `systems/buildingSystem.ts` 的 `canBuildOnCell` 函数
  - [x] 在建造菜单中显示科技要求提示
  - [x] 测试：解锁科技后建筑可建造，未解锁时显示锁定

## 阶段2: UI基础组件

- [x] **Task 2.1**: 创建科技树侧边栏组件
  - [x] 创建 `components/screens/tech/TechTreeSidebar.tsx`
  - [x] 实现6大科技类别作为一级节点
  - [x] 实现展开/折叠功能
  - [x] 显示每个类别的解锁进度（已解锁 X/Y）
  - [x] 实现不同状态的样式（已解锁/可解锁/锁定）

- [x] **Task 2.2**: 创建科技列表项组件
  - [x] 创建 `components/screens/tech/TechListItem.tsx`
  - [x] 显示科技名称、状态指示器、效果摘要
  - [x] 实现选中状态样式
  - [x] 实现悬停效果

- [x] **Task 2.3**: 创建科技详情面板组件
  - [x] 创建 `components/screens/tech/TechDetailPanel.tsx`
  - [x] 实现头部（名称、图标、状态标签）
  - [x] 实现描述区和效果预览区
  - [x] 实现成本区（金币、木材、研究点数等）
  - [x] 实现前置要求区（带跳转链接）
  - [x] 实现操作区（解锁按钮/锁定提示）

## 阶段3: 主视图组装

- [x] **Task 3.1**: 创建科技树主视图
  - [x] 创建 `components/screens/TechTreeView.tsx`
  - [x] 整合侧边栏和详情面板
  - [x] 实现三栏布局（左侧分类、中间列表、右侧详情）
  - [x] 参考 `FacilityManager` 的布局结构

- [x] **Task 3.2**: 实现科技数据连接
  - [x] 从 `data/techData.ts` 获取科技数据
  - [x] 从 `GameState` 获取已解锁科技列表
  - [x] 计算每个科技的状态（已解锁/可解锁/锁定）
  - [x] 实现科技选择状态管理

- [x] **Task 3.3**: 实现解锁功能
  - [x] 调用 `systems/techSystem.ts` 的 `unlockTech` 函数
  - [x] 显示解锁确认对话框（显示成本和效果）
  - [x] 处理解锁成功/失败反馈
  - [x] 解锁成功后立即应用效果到游戏系统

## 阶段4: 导航集成（修改：顶部入口）

- [x] **Task 4.1**: 修改顶部栏 Ribbon
  - [x] 修改 `components/ui/Ribbon.tsx`
  - [x] 添加"科技"按钮（使用 Lightbulb 图标）
  - [x] 点击后打开科技树视图
  - [x] 显示可解锁科技数量徽章

- [x] **Task 4.2**: 移除底部 SheetTabs 的科技标签
  - [x] 修改 `components/ui/SheetTabs.tsx`
  - [x] 从 `SheetView` 类型中移除 `TECH`
  - [x] 移除"科技"标签按钮
  - [x] 保持原有标签不变

- [x] **Task 4.3**: 添加路由
  - [x] 修改 `App.tsx`
  - [x] 添加 `TechTreeView` 到视图路由
  - [x] 确保可以通过顶部按钮正常访问

## 阶段5: 渐进式展示

- [x] **Task 5.1**: 实现科技可见性控制
  - [x] 已解锁科技：完全可见，显示所有信息
  - [x] 可解锁科技：显示名称、成本、效果预览
  - [x] 锁定科技：显示名称，显示锁定原因

- [x] **Task 5.2**: 实现悬停预览
  - [x] 鼠标悬停可解锁科技时显示效果预览
  - [x] 使用 Tooltip 或 Popover 组件
  - [x] 显示解锁后的具体收益

- [x] **Task 5.3**: 实现实时状态更新
  - [x] 科技状态实时更新（当满足条件时自动变为可解锁）
  - [x] 可解锁科技显示通知提示

## 阶段6: 样式优化与测试

- [x] **Task 6.1**: 统一视觉风格
  - [x] 参考 `WorkerList` 的样式
  - [x] 参考 `FacilityManager` 的配色
  - [x] 使用一致的间距和圆角
  - [x] 确保与整体UI风格一致

- [x] **Task 6.2**: 功能测试
  - [x] 测试所有科技节点可正常解锁
  - [x] 测试科技解锁建筑功能
  - [x] 测试互斥科技逻辑
  - [x] 测试导航切换
  - [x] 测试存档/读档

- [x] **Task 6.3**: 性能优化
  - [x] 优化大数据量渲染
  - [x] 使用 useMemo 缓存计算
  - [x] 避免不必要的重渲染

# Task Dependencies

- Task 2.1 → Task 2.2 → Task 2.3（UI组件依赖）
- Task 2.3 → Task 3.1（需要基础组件）
- Task 3.1 → Task 3.2 → Task 3.3（主视图组装）
- Task 3.3 → Task 4.1（需要功能完整）
- Task 4.1 → Task 4.2（需要添加顶部按钮后才能移除底部标签）
- Task 4.2 → Task 4.3（导航集成）
- Task 4.3 → Task 5.x（需要基础功能）
- Task 5.x → Task 6.x（渐进式展示完成后优化）
