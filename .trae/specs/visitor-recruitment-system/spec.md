# 游客招募系统完整实现 Spec

## Why

当前游客系统存在招募流程不完整、库存管理缺失、物流系统未连接等核心问题，导致游客功能无法与游戏现有系统（经济、建筑、资源）无缝集成。需要构建一个完整的游客招募与管理系统，确保游客消耗真实影响游戏经济循环。

## What Changes

### 1. 游客招募逻辑实现
- **招募条件检查**: 满意度≥80、停留天数≥2、随机概率
- **招募成本计算**: 基于游客稀有度、等级、特质的动态薪资
- **招募流程**: 申请→确认→扣除成本→转换员工
- **招募限制**: 同时可招募人数上限、每日招募次数限制

### 2. UI界面开发
- **招募面板**: 展示可招募游客列表
- **游客详情**: 完整属性展示（RPG、特质、简历）
- **确认弹窗**: 招募成本确认、风险提示
- **状态提示**: 库存不足、资金不足等错误提示

### 3. 库存管理系统
- **消耗物品定义**: 明确游客建筑消耗的物品类型
- **库存检查**: 每日结算前检查玩家仓库库存
- **库存扣减**: 从玩家仓库扣除相应数量物品
- **不足处理**: 服务质量下降、收入减少、错误提示

### 4. 游客建筑物流系统
- **存储区域**: 每个游客建筑独立的存储空间
- **自动分配**: 从仓库到建筑存储区的自动补货
- **消耗管理**: 建筑存储区物品的消耗与预警
- **补货策略**: 阈值触发、定时补货、手动补货

### 5. 系统集成
- **经济系统集成**: 游客收入汇入、成本扣除
- **建筑系统集成**: 建筑等级影响存储容量
- **资源系统集成**: 真实消耗农场产出
- **日志系统集成**: 完整操作记录

## Impact

- **Affected systems**: 经济系统、建筑系统、资源系统、日志系统
- **Affected files**: 
  - systems/visitor/recruitmentSystem.ts (new)
  - systems/visitor/inventorySystem.ts (new)
  - systems/visitor/logisticsSystem.ts (new)
  - components/visitor/RecruitmentPanel.tsx (new)
  - hooks/useVisitorManagement.ts (new)

## ADDED Requirements

### Requirement: 招募条件验证
The system SHALL validate all recruitment conditions before allowing recruitment.

#### Scenario: 条件检查
- **WHEN** 玩家点击招募按钮
- **THEN** 系统检查游客满意度≥80
- **AND** 检查停留天数≥2
- **AND** 检查随机概率通过
- **AND** 检查玩家金币≥招募成本
- **AND** 检查未达到招募上限

### Requirement: 库存检查与扣减
The system SHALL check and deduct inventory from player warehouse.

#### Scenario: 正常消耗
- **WHEN** 游客建筑每日结算
- **THEN** 系统计算所需物品数量
- **AND** 检查玩家仓库库存
- **AND** 从仓库扣除相应数量
- **AND** 记录消耗日志

#### Scenario: 库存不足
- **WHEN** 玩家仓库库存不足
- **THEN** 系统降低服务质量
- **AND** 减少当日收入
- **AND** 显示库存不足警告
- **AND** 记录异常日志

### Requirement: 建筑存储区管理
The system SHALL manage independent storage for each consumer building.

#### Scenario: 自动补货
- **WHEN** 建筑存储区低于阈值
- **THEN** 系统从玩家仓库转移物品
- **AND** 更新建筑存储区数量
- **AND** 记录补货日志

#### Scenario: 日常消耗
- **WHEN** 游客消费时
- **THEN** 从建筑存储区扣除物品
- **AND** 更新存储区状态
- **AND** 触发补货检查

## MODIFIED Requirements

### Requirement: VisitorEconomy 结算逻辑
**Current**: 只计算收入，不处理消耗
**Modified**: 结算时先检查并扣除库存，再计算净收入

#### Scenario: 完整结算流程
- **WHEN** 每日经济结算
- **THEN** 先计算物品消耗需求
- **AND** 检查并扣除玩家仓库库存
- **AND** 根据库存充足度计算服务质量
- **AND** 计算实际收入（基础收入×服务质量）
- **AND** 更新经济数据

## REMOVED Requirements

None - 本实现为新增功能，不移除现有功能
