# 游戏问题全面文档化 - 索引与汇总

## 文档列表

本文档库包含以下问题文档：

1. [核心系统问题](core-systems-issues.md) - 种植、养殖、渔业、工人、建筑、任务、收获、交互系统
2. [数据配置问题](data-config-issues.md) - 物品、任务、建筑、数值平衡、类型定义、配方配置
3. [系统集成问题](integration-issues.md) - 深拷贝、竞态条件、数据流、状态同步、模块依赖、存档兼容性
4. [性能问题](performance-issues.md) - 渲染性能、计算性能、内存使用、网络/存储性能
5. [UI/UX问题](ui-ux-issues.md) - 提示信息、界面显示、交互问题

---

## 问题统计汇总

### 按严重程度统计

| 严重程度 | 数量 | 占比 |
|----------|------|------|
| 阻塞性 (Critical) | 3 | 3% |
| 严重 (High) | 13 | 14% |
| 中等 (Medium) | 52 | 55% |
| 轻微 (Low) | 26 | 28% |
| **总计** | **94** | **100%** |

### 按模块统计

| 模块 | 问题数量 | 严重+阻塞 |
|------|----------|-----------|
| 核心系统 | 29 | 5 |
| 数据配置 | 19 | 0 |
| 系统集成 | 14 | 3 |
| 性能 | 11 | 0 |
| UI/UX | 8 | 0 |
| **总计** | **81** | **8** |

### 按修复状态统计

| 状态 | 数量 |
|------|------|
| 已修复 | 6 |
| 修复中 | 0 |
| 未修复 | 88 |

---

## 阻塞性问题清单 (P0)

必须立即修复，否则会导致游戏无法正常运行或数据损坏。

| ID | 问题描述 | 文件位置 | 修复方案 |
|----|----------|----------|----------|
| WORK-001 | 工人自动化无限循环 | workerAutomation.ts | 添加循环退出条件 |
| WORK-002 | 工人分配容量竞态条件 | workerManager.ts | 使用原子操作 |
| COPY-001 | 网格状态浅拷贝 | fishingSystem.ts, aquacultureSystem.ts | ✅ 已修复 (V7) |

---

## 严重问题清单 (P1)

建议尽快修复，影响游戏稳定性或玩家体验。

| ID | 问题描述 | 文件位置 | 修复方案 |
|----|----------|----------|----------|
| FISH-002 | 水产养殖饲料扣除 | aquacultureSystem.ts | ✅ 已修复 (V7) |
| HARV-001 | 收获时产出槽位未清空 | harvestActions.ts | ✅ 已修复 (V6) |
| FLOW-001 | 库存和存储使用量不同步 | utils.ts | 封装库存操作 |
| RACE-001 | 工人分配容量竞态条件 | workerManager.ts | 原子操作 |
| QUEST-002 | 任务进度检查事件类型不匹配 | questSystem.ts | 添加类型定义 |
| INTER-001 | 缺少MEDICINE物品类型 | interactionActions.ts | 添加枚举值 |
| COPY-002 | 状态更新不一致 | fishingSystem.ts | 始终创建新对象 |
| BUILD-001 | 建筑拆除后资源未返还 | growthSystem.ts | 添加资源返还 |

---

## 修复路线图

### 第一阶段：紧急修复 (1-2周)
- [ ] 修复工人自动化无限循环
- [ ] 修复工人分配容量竞态条件
- [ ] 修复库存和存储使用量不同步

### 第二阶段：稳定性修复 (2-4周)
- [ ] 修复所有数据一致性问题
- [ ] 修复类型定义缺失
- [ ] 修复边界条件问题

### 第三阶段：体验优化 (4-6周)
- [ ] 修复UI/UX问题
- [ ] 优化性能瓶颈
- [ ] 改进提示信息

### 第四阶段：架构改进 (长期)
- [ ] 重构深拷贝逻辑
- [ ] 引入状态管理库
- [ ] 添加单元测试

---

## 文件引用速查

### 关键系统文件
- `systems/questSystem.ts` - 任务系统
- `systems/environmentSystem.ts` - 环境系统
- `systems/simulation/growthSystem.ts` - 生长模拟
- `systems/workers/workerAutomation.ts` - 工人自动化
- `systems/workers/workerManager.ts` - 工人管理
- `systems/workers/workerSimulation.ts` - 工人模拟
- `systems/fishingSystem.ts` - 捕鱼系统
- `systems/aquacultureSystem.ts` - 水产系统
- `systems/actions/harvestActions.ts` - 收获系统
- `systems/actions/interactionActions.ts` - 交互系统
- `systems/actions/utils.ts` - 工具函数

### 数据配置文件
- `data/quests.ts` - 任务定义
- `data/tutorialScripts.ts` - 教程脚本
- `data/gameData.ts` - 建筑定义
- `data/items.ts` - 物品聚合
- `data/items_seeds.ts` - 种子定义
- `data/items_animals.ts` - 动物定义
- `data/items_aquaculture.ts` - 水产定义
- `data/recipes.ts` - 配方配置

### Hooks和组件
- `hooks/useGameLoop.ts` - 游戏主循环
- `hooks/useGameInit.ts` - 游戏初始化
- `hooks/useWorkerManager.ts` - 工人管理Hook
- `components/ui/Cell.tsx` - 单元格组件
- `components/ui/TutorialOverlay.tsx` - 教程UI
- `components/ui/QuestLog.tsx` - 任务日志UI
- `components/ui/sidebar/SidebarInspector.tsx` - 侧边栏检查器

### 类型定义
- `type/state.ts` - 游戏状态类型
- `type/enums.ts` - 枚举定义
- `type/buildings.ts` - 建筑类型
- `type/aquaculture.ts` - 水产类型

---

## 贡献指南

### 添加新问题
1. 确定问题所属模块
2. 在对应文档中添加问题条目
3. 分配唯一ID
4. 更新本索引的统计信息

### 标记问题修复
1. 更新问题状态为"已修复"
2. 添加修复版本号
3. 更新本索引的统计信息

### 问题ID命名规则
- 格式: `{MODULE}-{NUMBER}`
- 示例: `FISH-001`, `WORK-002`
- 模块缩写:
  - FARM: 种植系统
  - ANIM: 养殖系统
  - FISH: 渔业系统
  - WORK: 工人系统
  - BUILD: 建筑系统
  - QUEST: 任务系统
  - HARV: 收获系统
  - INTER: 交互系统
  - ITEM: 物品配置
  - COPY: 深拷贝问题
  - RACE: 竞态条件
  - FLOW: 数据流问题
  - SYNC: 状态同步
  - RENDER: 渲染性能
  - COMPUTE: 计算性能
  - MEMORY: 内存使用
  - FEED: 提示信息
  - DISPLAY: 界面显示

---

## 更新日志

### 2024-XX-XX
- 创建问题文档库
- 记录81个已知问题
- 完成全面系统性检查

---

*本文档库由AI辅助生成，用于系统化跟踪游戏项目中的所有已知问题。*
