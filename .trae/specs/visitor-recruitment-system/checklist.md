# 游客招募系统实现检查清单

## 使用说明

- [ ] 未开始
- [~] 进行中
- [x] 已完成

---

## Phase 1: 核心数据结构与类型定义

### Task 1: 定义游客消耗物品类型

#### 物品类型分析
- [ ] 餐厅消耗物品已列出（面包、肉类、蔬菜等）
- [ ] 小吃摊消耗物品已列出
- [ ] 酒馆消耗物品已列出
- [ ] 各建筑消耗数量已定义

#### ItemType扩展
- [ ] MEAL类型已添加（或确定使用现有类型替代）
- [ ] SOUP类型已添加（或确定使用现有类型替代）
- [ ] FISH类型已添加（或确定使用现有类型替代）
- [ ] BEER类型已添加（或确定使用现有类型替代）
- [ ] 其他缺失类型已添加

#### 消耗配置
- [ ] 餐厅消耗配置已定义
- [ ] 小吃摊消耗配置已定义
- [ ] 酒馆消耗配置已定义
- [ ] 消耗计算公式已定义

#### 验证
- [ ] TypeScript编译无错误
- [ ] 所有消耗物品类型存在于ItemType
- [ ] 配置与建筑功能匹配

---

### Task 2: 设计建筑存储区数据结构

#### 接口定义
- [ ] BuildingStorage接口已创建
- [ ] storageId字段已定义
- [ ] buildingId字段已定义
- [ ] items字段已定义
- [ ] capacity字段已定义
- [ ] lastRestock字段已定义

#### StoredItem接口
- [ ] itemType字段已定义
- [ ] quantity字段已定义
- [ ] maxQuantity字段已定义

#### 补货策略
- [ ] RestockStrategy类型已定义
- [ ] THRESHOLD策略已定义
- [ ] SCHEDULED策略已定义
- [ ] MANUAL策略已定义

#### CellData扩展
- [ ] CellData包含storage字段
- [ ] 类型关联正确
- [ ] 默认值已设置

#### 验证
- [ ] 所有接口导出正确
- [ ] 与现有类型无冲突
- [ ] 支持序列化/反序列化

---

### Task 3: 扩展游客招募相关类型

#### RecruitCandidate扩展
- [ ] requiredGold字段已添加
- [ ] dailyRecruitLimit字段已添加
- [ ] maxConcurrentRecruits字段已添加

#### RecruitmentResult类型
- [ ] success字段已定义
- [ ] message字段已定义
- [ ] worker字段已定义
- [ ] cost字段已定义

#### RecruitmentConfig
- [ ] maxDailyRecruits已定义
- [ ] maxConcurrentRecruits已定义
- [ ] baseRecruitmentCost已定义
- [ ] rarityMultipliers已定义

#### 错误类型
- [ ] RecruitmentError类型已定义
- [ ] INSUFFICIENT_GOLD错误已定义
- [ ] INSUFFICIENT_SATISFACTION错误已定义
- [ ] DAILY_LIMIT_REACHED错误已定义
- [ ] CONCURRENT_LIMIT_REACHED错误已定义

#### 验证
- [ ] 所有类型导出正确
- [ ] 与现有类型无冲突
- [ ] 文档注释完整

---

## Phase 2: 核心逻辑系统实现

### Task 4: 实现招募逻辑系统

#### 文件创建
- [ ] recruitmentSystem.ts已创建
- [ ] 必要依赖已导入
- [ ] 类型导入正确

#### 条件检查函数
- [ ] checkRecruitmentEligibility()已实现
- [ ] 满意度检查正确
- [ ] 停留天数检查正确
- [ ] 随机概率检查正确

#### 玩家条件检查
- [ ] checkPlayerRequirements()已实现
- [ ] 金币检查正确
- [ ] 每日限制检查正确
- [ ] 同时招募限制检查正确

#### 成本计算
- [ ] calculateRecruitmentCost()已实现
- [ ] 基础成本计算正确
- [ ] 稀有度倍率应用正确
- [ ] 特质成本计算正确
- [ ] 等级成本计算正确

#### 招募处理
- [ ] processRecruitment()已实现
- [ ] 条件验证完整
- [ ] 成本扣除正确
- [ ] 状态转换正确
- [ ] 错误处理完善

#### 游客转换
- [ ] convertVisitorToWorker()已实现
- [ ] WorkerData转换正确
- [ ] ID重新生成正确
- [ ] 初始日记正确

#### 限制检查
- [ ] checkDailyRecruitLimit()已实现
- [ ] checkConcurrentRecruitLimit()已实现
- [ ] 限制计数正确

#### 验证
- [ ] 所有函数单元测试通过
- [ ] 边界条件测试通过
- [ ] 错误处理测试通过

---

### Task 5: 实现库存管理系统

#### 文件创建
- [ ] inventorySystem.ts已创建
- [ ] 必要依赖已导入
- [ ] 类型导入正确

#### 消耗计算
- [ ] calculateDailyConsumption()已实现
- [ ] getBuildingConsumption()已实现
- [ ] 消耗数量计算正确
- [ ] 建筑等级影响正确

#### 库存检查
- [ ] checkPlayerInventory()已实现
- [ ] calculateInventoryShortage()已实现
- [ ] 库存数量检查正确
- [ ] 缺口计算正确

#### 库存扣减
- [ ] deductFromPlayerInventory()已实现
- [ ] deductFromBuildingStorage()已实现
- [ ] 扣减逻辑正确
- [ ] 负数保护正确

#### 服务质量计算
- [ ] calculateServiceQuality()已实现
- [ ] 比例计算正确
- [ ] 0-100%范围正确
- [ ] 多物品平均正确

#### 惩罚应用
- [ ] applyServiceQualityPenalty()已实现
- [ ] 收入惩罚计算正确
- [ ] 服务质量影响正确

#### 验证
- [ ] 所有函数单元测试通过
- [ ] 库存不足场景测试通过
- [ ] 服务质量计算测试通过

---

### Task 6: 实现建筑物流系统

#### 文件创建
- [ ] logisticsSystem.ts已创建
- [ ] 必要依赖已导入
- [ ] 类型导入正确

#### 存储区初始化
- [ ] initializeBuildingStorage()已实现
- [ ] calculateStorageCapacity()已实现
- [ ] 容量计算正确
- [ ] 建筑等级影响正确
- [ ] 默认值设置正确

#### 自动补货
- [ ] checkRestockNeeded()已实现
- [ ] performRestock()已实现
- [ ] calculateRestockAmount()已实现
- [ ] 阈值检查正确
- [ ] 补货数量计算正确

#### 消耗管理
- [ ] consumeItems()已实现
- [ ] updateStorageStatus()已实现
- [ ] 消耗扣减正确
- [ ] 状态更新正确

#### 补货策略
- [ ] thresholdRestock()已实现
- [ ] scheduledRestock()已实现
- [ ] 阈值触发正确
- [ ] 定时触发正确

#### 验证
- [ ] 所有函数单元测试通过
- [ ] 补货逻辑测试通过
- [ ] 消耗管理测试通过

---

## Phase 3: 系统集成与Hook封装

### Task 7: 创建useVisitorManagement Hook

#### 文件创建
- [ ] useVisitorManagement.ts已创建
- [ ] 必要依赖已导入
- [ ] 类型导入正确

#### 招募函数
- [ ] recruitVisitor()已实现
- [ ] getRecruitableVisitors()已实现
- [ ] checkRecruitmentRequirements()已实现
- [ ] 函数导出正确

#### 库存函数
- [ ] getBuildingInventory()已实现
- [ ] manualRestock()已实现
- [ ] getInventoryStatus()已实现
- [ ] 函数导出正确

#### 统计函数
- [ ] getVisitorStats()已实现
- [ ] getEconomyReport()已实现
- [ ] 数据统计正确
- [ ] 函数导出正确

#### 集成
- [ ] 与useGameState集成正确
- [ ] 状态更新正确
- [ ] 返回数据类型正确
- [ ] 错误处理完善

#### 验证
- [ ] Hook单元测试通过
- [ ] 集成测试通过

---

### Task 8: 集成到游戏主循环

#### visitor/index.ts修改
- [ ] 新系统导入正确
- [ ] processVisitorDailyCycle更新正确
- [ ] 调用顺序正确

#### useGameLoop.ts修改
- [ ] 库存检查调用正确
- [ ] 自动补货调用正确
- [ ] 调用时机正确

#### App.tsx修改
- [ ] handleRecruitVisitor实现正确
- [ ] 函数传递正确
- [ ] 错误处理完善

#### GameState扩展
- [ ] buildingStorages字段已添加
- [ ] 类型定义正确
- [ ] 初始值设置正确

#### 验证
- [ ] 每日循环正常执行
- [ ] 招募流程完整可用
- [ ] 库存扣减正确执行
- [ ] 自动补货正常触发

---

## Phase 4: UI界面开发

### Task 9: 开发招募面板组件

#### 文件创建
- [ ] RecruitmentPanel.tsx已创建
- [ ] RecruitmentPanel.module.css已创建
- [ ] 必要依赖已导入

#### 布局设计
- [ ] 可招募游客列表已实现
- [ ] 游客信息卡片已实现
- [ ] 招募成本显示已实现
- [ ] 招募按钮已实现

#### 交互逻辑
- [ ] 点击游客显示详情已实现
- [ ] 点击招募触发确认已实现
- [ ] 招募结果显示已实现

#### 状态提示
- [ ] 库存不足提示已实现
- [ ] 资金不足提示已实现
- [ ] 招募成功提示已实现
- [ ] 招募失败提示已实现

#### 响应式
- [ ] 响应式布局正常
- [ ] 移动端适配正常
- [ ] 不同屏幕尺寸正常

#### 样式
- [ ] 符合Excel风格
- [ ] 颜色编码正确
- [ ] 动画效果流畅

#### 验证
- [ ] 组件单元测试通过
- [ ] 交互测试通过
- [ ] 响应式测试通过

---

### Task 10: 开发游客详情弹窗

#### 文件创建
- [ ] VisitorDetailModal.tsx已创建
- [ ] VisitorDetailModal.module.css已创建
- [ ] 必要依赖已导入

#### 布局设计
- [ ] 头部（头像、姓名、稀有度）已实现
- [ ] 基础信息已实现
- [ ] RPG属性已实现
- [ ] 特质列表已实现
- [ ] 简历信息已实现
- [ ] 招募成本详情已实现

#### 交互
- [ ] 打开动画已实现
- [ ] 关闭动画已实现
- [ ] 招募按钮已实现
- [ ] 返回按钮已实现

#### 集成
- [ ] VisitorCard点击事件已添加
- [ ] 弹窗打开正常
- [ ] 数据传递正确

#### 样式
- [ ] 符合Excel风格
- [ ] 响应式布局正常
- [ ] 动画效果流畅

#### 验证
- [ ] 组件单元测试通过
- [ ] 交互测试通过

---

### Task 11: 开发库存管理界面

#### SidebarConsumerBuilding修改
- [ ] 库存面板已添加
- [ ] 存储物品列表已实现
- [ ] 数量/容量显示已实现
- [ ] 库存进度条已实现
- [ ] 低库存警告已实现

#### 补货功能
- [ ] 补货按钮已实现
- [ ] 补货数量选择已实现
- [ ] 一键补货已实现
- [ ] 补货反馈正确

#### 消耗统计
- [ ] 今日消耗显示已实现
- [ ] 预计可用天数已实现
- [ ] 统计数据正确

#### 样式
- [ ] 与建筑信息协调
- [ ] 符合Excel风格
- [ ] 警告提示明显

#### 验证
- [ ] 组件单元测试通过
- [ ] 功能测试通过

---

## Phase 5: 测试与文档

### Task 12: 编写单元测试

#### recruitmentSystem测试
- [ ] recruitmentSystem.test.ts已创建
- [ ] 招募条件检查测试通过
- [ ] 成本计算测试通过
- [ ] 状态转换测试通过
- [ ] 限制检查测试通过

#### inventorySystem测试
- [ ] inventorySystem.test.ts已创建
- [ ] 消耗计算测试通过
- [ ] 库存扣减测试通过
- [ ] 服务质量计算测试通过

#### logisticsSystem测试
- [ ] logisticsSystem.test.ts已创建
- [ ] 存储区管理测试通过
- [ ] 自动补货测试通过
- [ ] 消耗管理测试通过

#### 覆盖率
- [ ] 代码覆盖率>80%
- [ ] 核心函数100%覆盖
- [ ] 边界条件覆盖完整

---

### Task 13: 编写集成测试

#### 测试文件
- [ ] visitor-integration.test.ts已创建
- [ ] 测试环境配置正确

#### 招募流程测试
- [ ] 游客生成→满足条件→招募→转员工 测试通过
- [ ] 招募失败场景测试通过
- [ ] 边界条件测试通过

#### 库存流程测试
- [ ] 建筑运营→消耗库存→服务质量变化→收入变化 测试通过
- [ ] 库存不足场景测试通过
- [ ] 补货流程测试通过

#### 物流流程测试
- [ ] 库存不足→自动补货→消耗→再补货 测试通过
- [ ] 手动补货测试通过

#### 边界条件
- [ ] 库存为0场景测试通过
- [ ] 金币不足场景测试通过
- [ ] 招募上限场景测试通过

#### 性能测试
- [ ] 大量游客场景性能正常
- [ ] 大量建筑场景性能正常

---

### Task 14: 编写技术文档

#### 架构设计文档
- [ ] architecture.md已创建
- [ ] 系统架构图已绘制
- [ ] 模块关系说明清晰
- [ ] 数据流说明完整

#### 数据结构设计
- [ ] data-structures.md已创建
- [ ] 所有类型定义说明清晰
- [ ] 数据结构图已绘制
- [ ] 关系说明完整

#### 接口定义文档
- [ ] api-reference.md已创建
- [ ] 所有API接口已列出
- [ ] 参数说明清晰
- [ ] 返回值说明清晰
- [ ] 示例代码完整

#### 核心算法说明
- [ ] algorithms.md已创建
- [ ] 招募成本计算算法说明清晰
- [ ] 服务质量计算算法说明清晰
- [ ] 自动补货算法说明清晰
- [ ] 伪代码/流程图完整

#### 测试用例文档
- [ ] test-cases.md已创建
- [ ] 测试场景说明清晰
- [ ] 预期结果明确
- [ ] 实际结果记录完整

---

## 最终验收

### 功能完整性
- [ ] 所有P0任务已完成
- [ ] 所有P1任务已完成
- [ ] P2任务按计划完成

### 代码质量
- [ ] TypeScript编译无错误
- [ ] ESLint检查无错误
- [ ] 代码风格一致
- [ ] 注释完整

### 测试覆盖
- [ ] 所有单元测试通过
- [ ] 所有集成测试通过
- [ ] 代码覆盖率>80%

### 用户体验
- [ ] UI符合Excel风格
- [ ] 操作流畅无卡顿
- [ ] 错误提示清晰
- [ ] 帮助文档完整

### 系统集成
- [ ] 与经济系统集成正确
- [ ] 与建筑系统集成正确
- [ ] 与资源系统集成正确
- [ ] 与日志系统集成正确

### 兼容性
- [ ] 旧存档可正常加载
- [ ] 新功能可正常使用
- [ ] 与其他系统无冲突

---

## 进度汇总

| Phase | 检查项 | 已完成 | 进度 |
|-------|--------|--------|------|
| Phase 1 | 15 | 0 | 0% |
| Phase 2 | 20 | 0 | 0% |
| Phase 3 | 12 | 0 | 0% |
| Phase 4 | 18 | 0 | 0% |
| Phase 5 | 15 | 0 | 0% |
| 最终验收 | 6 | 0 | 0% |
| **总计** | **86** | **0** | **0%** |

---

**文档版本**: v1.0  
**最后更新**: 2026-02-22  
**作者**: AI Assistant
